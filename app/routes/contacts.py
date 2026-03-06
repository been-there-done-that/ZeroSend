from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DBSession
from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, Any, List

from app.database import get_db
from app.models import User, Contact
from app.auth import get_current_user

router = APIRouter()

class ContactCreate(BaseModel):
    email: EmailStr
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    custom_data: Optional[Dict[str, Any]] = None

class ContactUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    unsubscribed: Optional[bool] = None
    custom_data: Optional[Dict[str, Any]] = None

@router.get("")
def get_contacts(skip: int = 0, limit: int = 50, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    contacts = db.query(Contact).filter(Contact.user_id == user.id).offset(skip).limit(limit).all()
    return contacts

@router.post("")
def create_contact(req: ContactCreate, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    if db.query(Contact).filter(Contact.user_id == user.id, Contact.email == req.email).first():
        raise HTTPException(status_code=409, detail="Contact already exists")
    
    contact = Contact(
        user_id=user.id,
        email=req.email,
        first_name=req.first_name,
        last_name=req.last_name,
        custom_data=req.custom_data
    )
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return contact

@router.patch("/{contact_id}")
def update_contact(contact_id: str, req: ContactUpdate, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    contact = db.query(Contact).filter(Contact.user_id == user.id, Contact.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
        
    if req.first_name is not None: contact.first_name = req.first_name
    if req.last_name is not None: contact.last_name = req.last_name
    if req.unsubscribed is not None: contact.unsubscribed = req.unsubscribed
    if req.custom_data is not None:
        contact.custom_data = req.custom_data
        
    db.commit()
    db.refresh(contact)
    return contact
@router.delete("/{contact_id}")
def delete_contact(contact_id: str, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    contact = db.query(Contact).filter(Contact.user_id == user.id, Contact.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
        
    db.delete(contact)
    db.commit()
    return {"status": "ok"}
