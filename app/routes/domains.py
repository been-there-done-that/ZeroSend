from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DBSession
from pydantic import BaseModel, EmailStr
import uuid
from typing import List, Optional, Any
from datetime import datetime
import dns.resolver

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
    try:
        # Global DB Check
        existing_domain = db.query(Domain).filter(Domain.name == req.name).first()
        print(existing_domain)
        assert not (existing_domain and existing_domain.user_id == user.id), "You have already added this domain."
        assert not existing_domain, "This domain is already registered by another user. If you are the rightful owner, please contact support."
        
        # Instantiate client specific to the default configured region
        target_region = settings.AWS_REGION
        ses = get_ses_client(target_region)
        
        # 1. Create Identity
        response = ses.create_email_identity(
            EmailIdentity=req.name
        )
        
        print(response)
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

    except AssertionError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except ses.exceptions.AlreadyExistsException:
        raise HTTPException(status_code=400, detail="This domain is already registered in our infrastructure. Please contact support.")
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
    
    # Configure DNS resolver with a short timeout to prevent hanging UI
    resolver = dns.resolver.Resolver()
    resolver.timeout = 2
    resolver.lifetime = 2
    
    def check_dns(name: str, record_type: str, expected_content: str) -> str:
        try:
            answers = resolver.resolve(name, record_type)
            # Loop through answers to check if expected_content is found
            for rdata in answers:
                rdata_str = rdata.to_text().strip('"')
                
                # CNAME check
                if record_type == "CNAME" and rdata_str.rstrip('.') == expected_content.rstrip('.'):
                    return "VERIFIED"
                
                # MX check
                if record_type == "MX":
                    # MX text looks like "10 feedback-smtp.us-east-1.amazonses.com."
                    if expected_content.rstrip('.') in rdata_str.rstrip('.'):
                        return "VERIFIED"
                
                # TXT check
                if record_type == "TXT":
                    if expected_content in rdata_str:
                        return "VERIFIED"
                        
            return "PENDING"
        except (dns.resolver.NXDOMAIN, dns.resolver.NoAnswer, dns.resolver.Timeout, dns.exception.Timeout, Exception):
            return "PENDING"
            
    # 1. DKIM Records
    tokens = domain.dkim_tokens or []
    dkim_suffix = f"dkim.{domain.region}.amazonses.com"
    
    for token in tokens:
        cname_name = f"{token}._domainkey.{domain.name}"
        cname_content = f"{token}.{dkim_suffix}"
        cname_status = check_dns(cname_name, "CNAME", cname_content)
        
        records.append({
            "status": cname_status,
            "type": "CNAME",
            "name": cname_name,
            "content": cname_content,
            "ttl": "auto",
            "priority": "-"
        })
        
    # 2. Custom Mail FROM - MX
    mx_name = f"us.{domain.name}"
    mx_content = f"feedback-smtp.{domain.region}.amazonses.com"
    mx_status = check_dns(mx_name, "MX", mx_content)
    
    records.append({
        "status": mx_status,
        "type": "MX",
        "name": mx_name,
        "content": mx_content,
        "ttl": "auto",
        "priority": "10"
    })
    
    # 3. Custom Mail FROM - SPF
    spf_name = f"us.{domain.name}"
    spf_content = "v=spf1 include:amazonses.com ~all"
    spf_status = check_dns(spf_name, "TXT", spf_content)
    
    records.append({
        "status": spf_status,
        "type": "TXT",
        "name": spf_name,
        "content": f'"{spf_content}"',
        "ttl": "auto",
        "priority": "-"
    })
    
    # 4. DMARC
    dmarc_name = f"_dmarc.{domain.name}"
    dmarc_content = "v=DMARC1; p=none;"
    dmarc_status = check_dns(dmarc_name, "TXT", dmarc_content)
    
    records.append({
        "status": dmarc_status,
        "type": "TXT",
        "name": dmarc_name,
        "content": f'"{dmarc_content}"',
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
        
        # In SES v2, verification status is primarily tracked under DkimAttributes for domain identities
        dkim_attributes = response.get('DkimAttributes', {})
        status = dkim_attributes.get('Status')
        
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
