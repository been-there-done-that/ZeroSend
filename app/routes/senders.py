from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DBSession
from pydantic import BaseModel, EmailStr
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.models import User, Sender, Domain
from app.auth import get_current_user

router = APIRouter()

class SenderCreate(BaseModel):
    name: str
    from_email: EmailStr
    reply_to: Optional[EmailStr] = None

class SenderResponse(BaseModel):
    id: str
    name: str
    from_email: str
    reply_to: Optional[str]
    is_verified: bool
    domain_id: Optional[str]
    created_at: datetime

@router.get("", response_model=List[SenderResponse])
def get_senders(user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    return db.query(Sender).filter(Sender.user_id == user.id).all()

@router.post("", response_model=SenderResponse)
def create_sender(req: SenderCreate, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    # Check if sender already exists
    if db.query(Sender).filter(Sender.user_id == user.id, Sender.from_email == req.from_email).first():
        raise HTTPException(status_code=409, detail="Sender already exists")
    
    # Extract domain from email
    email_domain = req.from_email.split("@")[-1]
    
    # Check if we have a verified domain matching this email
    domain_rec = db.query(Domain).filter(
        Domain.user_id == user.id, 
        Domain.name == email_domain,
        Domain.status == "verified"
    ).first()
    
    sender = Sender(
        user_id=user.id,
        domain_id=domain_rec.id if domain_rec else None,
        name=req.name,
        from_email=req.from_email,
        reply_to=req.reply_to,
        is_verified=True if domain_rec else False
    )
    db.add(sender)
    db.flush()
    db.refresh(sender)
    return sender

@router.delete("/{sender_id}")
def delete_sender(sender_id: str, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    sender = db.query(Sender).filter(Sender.user_id == user.id, Sender.id == sender_id).first()
    if not sender:
        raise HTTPException(status_code=404, detail="Sender not found")
    
    db.delete(sender)
    return {"status": "ok"}
