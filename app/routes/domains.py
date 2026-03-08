from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DBSession
from pydantic import BaseModel
from typing import List, Optional, Any
from datetime import datetime

from app.database import get_db
from app.models import User, Domain
from app.auth import get_current_user
from app.aws import get_ses_client
from app.config import settings

router = APIRouter()

class DomainCreate(BaseModel):
    name: str

class DomainResponse(BaseModel):
    id: str
    name: str
    status: str
    region: str
    created_at: datetime
    # We purposefully exclude dkim_tokens from response by not defining it here,
    # or if we do it's fine, but frontend doesn't need the raw tokens via this endpoint.

@router.get("", response_model=List[DomainResponse])
def get_domains(user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    return db.query(Domain).filter(Domain.user_id == user.id).all()

@router.get("/{domain_id}", response_model=DomainResponse)
def get_domain(domain_id: str, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    domain = db.query(Domain).filter(Domain.user_id == user.id, Domain.id == domain_id).first()
    if not domain:
        raise HTTPException(status_code=400, detail="Domain not found")
    return domain

@router.post("", response_model=DomainResponse)
def create_domain(req: DomainCreate, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    if db.query(Domain).filter(Domain.user_id == user.id, Domain.name == req.name).first():
        raise HTTPException(status_code=409, detail="Domain already exists")
    
    # Instantiate client specific to the default configured region
    target_region = settings.AWS_REGION
    ses = get_ses_client(target_region)
    
    try:
        # 1. Create Identity
        response = ses.create_email_identity(
            EmailIdentity=req.name
        )
        
        # 2. Extract DKIM tokens
        dkim_attributes = response.get('DkimAttributes', {})
        tokens = dkim_attributes.get('Tokens', [])
        
        # 3. Setup Custom Mail FROM domain (us.domain.com)
        mail_from_domain = f"us.{req.name}"
        ses.put_email_identity_mail_from_attributes(
            EmailIdentity=req.name,
            MailFromDomain=mail_from_domain,
            BehaviorOnMxFailure='USE_DEFAULT_VALUE'
        )
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to provision AWS SES identity: {str(e)}")

    domain = Domain(
        user_id=user.id,
        name=req.name,
        status="pending",
        region=target_region,
        dkim_tokens=tokens
    )
    db.add(domain)
    db.flush()
    db.refresh(domain)
    return domain

@router.get("/{domain_id}/dns")
def get_dns_records(domain_id: str, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    domain = db.query(Domain).filter(Domain.user_id == user.id, Domain.id == domain_id).first()
    if not domain:
        raise HTTPException(status_code=400, detail="Domain not found")
    
    records = []
    
    # 1. DKIM Records
    tokens = domain.dkim_tokens or []
    dkim_suffix = "dkim.amazonses.com" if domain.region == "us-east-1" else f"dkim.{domain.region}.amazonses.com"
    
    for token in tokens:
        records.append({
            "status": "VERIFIED" if domain.status == "verified" else "PENDING",
            "type": "CNAME",
            "name": f"{token}._domainkey.{domain.name}",
            "content": f"{token}.{dkim_suffix}",
            "ttl": "auto",
            "priority": "-"
        })
        
    # 2. Custom Mail FROM - MX
    records.append({
        "status": "VERIFIED" if domain.status == "verified" else "PENDING",
        "type": "MX",
        "name": f"us.{domain.name}",
        "content": f"feedback-smtp.{domain.region}.amazonses.com",
        "ttl": "auto",
        "priority": "10"
    })
    
    # 3. Custom Mail FROM - SPF
    records.append({
        "status": "VERIFIED" if domain.status == "verified" else "PENDING",
        "type": "TXT",
        "name": f"us.{domain.name}",
        "content": '"v=spf1 include:amazonses.com ~all"',
        "ttl": "auto",
        "priority": "-"
    })
    
    # 4. DMARC
    records.append({
        "status": "VERIFIED" if domain.status == "verified" else "PENDING",
        "type": "TXT",
        "name": f"_dmarc.{domain.name}",
        "content": '"v=DMARC1; p=none;"',
        "ttl": "auto",
        "priority": "-"
    })
    
    return records

@router.post("/{domain_id}/verify")
def verify_domain(domain_id: str, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    domain = db.query(Domain).filter(Domain.user_id == user.id, Domain.id == domain_id).first()
    if not domain:
        raise HTTPException(status_code=400, detail="Domain not found")
    
    ses = get_ses_client(domain.region)
    try:
        response = ses.get_email_identity(EmailIdentity=domain.name)
        print(response)
        status = response.get('VerificationStatus')
        
        if status == 'SUCCESS':
            domain.status = "verified"
        elif status == 'FAILED':
            domain.status = "failed"
        elif status == 'PENDING':
            domain.status = "pending"
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to check identity status: {str(e)}")
        
    db.flush()
    return {"status": domain.status}

@router.delete("/{domain_id}")
def delete_domain(domain_id: str, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    domain = db.query(Domain).filter(Domain.user_id == user.id, Domain.id == domain_id).first()
    if not domain:
        raise HTTPException(status_code=400, detail="Domain not found")
    
    ses = get_ses_client(domain.region)
    try:
        ses.delete_email_identity(EmailIdentity=domain.name)
    except Exception as e:
        # Proceed to delete local DB record even if SES delete fails (e.g. was already deleted manually on AWS end)
        print(f"Failed to delete AWS SES identity {domain.name}, proceeding with local deletion. Error: {e}")
        
    db.delete(domain)
    # The get_db generator dependency will catch success and commit.
    return {"status": "ok"}
