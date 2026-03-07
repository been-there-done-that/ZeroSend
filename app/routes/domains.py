from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DBSession
from pydantic import BaseModel
from typing import List, Optional, Any
from datetime import datetime
import random
import string

from app.database import get_db
from app.models import User, Domain
from app.auth import get_current_user

router = APIRouter()

class DomainCreate(BaseModel):
    name: str

class DomainResponse(BaseModel):
    id: str
    name: str
    status: str
    region: str
    created_at: datetime

@router.get("", response_model=List[DomainResponse])
def get_domains(user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    return db.query(Domain).filter(Domain.user_id == user.id).all()

@router.get("/{domain_id}", response_model=DomainResponse)
def get_domain(domain_id: str, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    domain = db.query(Domain).filter(Domain.user_id == user.id, Domain.id == domain_id).first()
    if not domain:
        raise HTTPException(status_code=404, detail="Domain not found")
    return domain

@router.post("", response_model=DomainResponse)
def create_domain(req: DomainCreate, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    if db.query(Domain).filter(Domain.user_id == user.id, Domain.name == req.name).first():
        raise HTTPException(status_code=409, detail="Domain already exists")
    
    domain = Domain(
        user_id=user.id,
        name=req.name,
        status="pending",
        region="us-east-1"
    )
    db.add(domain)
    db.flush()
    db.refresh(domain)
    return domain

@router.get("/{domain_id}/dns")
def get_dns_records(domain_id: str, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    domain = db.query(Domain).filter(Domain.user_id == user.id, Domain.id == domain_id).first()
    if not domain:
        raise HTTPException(status_code=404, detail="Domain not found")
    
    # Mock DNS records as per reference image
    verify_token = "".join(random.choices(string.ascii_lowercase + string.digits, k=32))
    
    records = [
        {
            "status": "PENDING",
            "type": "TXT",
            "name": f"_unsend-verify.{domain.name}",
            "content": f"unsend-verify-{verify_token}",
            "ttl": "auto",
            "priority": "-"
        },
        {
            "status": "PENDING",
            "type": "TXT",
            "name": f"unsend._domainkey.{domain.name}",
            "content": "p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC...",
            "ttl": "auto",
            "priority": "-"
        },
        {
            "status": "PENDING",
            "type": "MX",
            "name": f"us.{domain.name}",
            "content": f"feedback-smtp.{domain.region}.amazonses.com",
            "ttl": "auto",
            "priority": "10"
        },
        {
            "status": "PENDING",
            "type": "TXT",
            "name": f"us.{domain.name}",
            "content": "v=spf1 include:amazonses.com ~all",
            "ttl": "auto",
            "priority": "-"
        },
        {
            "status": "PENDING",
            "type": "TXT",
            "name": f"_dmarc.{domain.name}",
            "content": "v=DMARC1; p=none;",
            "ttl": "auto",
            "priority": "-"
        }
    ]
    return records

@router.post("/{domain_id}/verify")
def verify_domain(domain_id: str, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    domain = db.query(Domain).filter(Domain.user_id == user.id, Domain.id == domain_id).first()
    if not domain:
        raise HTTPException(status_code=404, detail="Domain not found")
    
    # Mock verification success after a delay or just simulate it here
    domain.status = "verified"
    return {"status": "verified"}

@router.delete("/{domain_id}")
def delete_domain(domain_id: str, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    domain = db.query(Domain).filter(Domain.user_id == user.id, Domain.id == domain_id).first()
    if not domain:
        raise HTTPException(status_code=404, detail="Domain not found")
    
    db.delete(domain)
    return {"status": "ok"}
