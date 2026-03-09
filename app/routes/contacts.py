from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DBSession
from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, Any, List

from app.database import get_db
from app.models import User, Contact, Group, GroupMembership
from app.auth import get_current_user
from sqlalchemy.orm import selectinload
from sqlalchemy import or_

router = APIRouter()

class ContactCreate(BaseModel):
    email: EmailStr
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    custom_data: Optional[Dict[str, Any]] = None
    group_ids: Optional[List[str]] = None

class ContactUpdate(BaseModel):
    email: Optional[EmailStr] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    unsubscribed: Optional[bool] = None
    custom_data: Optional[Dict[str, Any]] = None

class BulkDeleteReq(BaseModel):
    contact_ids: List[str]

class BulkGroupAssignReq(BaseModel):
    contact_ids: List[str]
    group_ids_to_add: Optional[List[str]] = []
    group_ids_to_remove: Optional[List[str]] = []

@router.get("")
def get_contacts(skip: int = 0, limit: int = 50, search: Optional[str] = None, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    query = db.query(Contact).options(selectinload(Contact.groups)).filter(Contact.user_id == user.id)
    
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                Contact.email.ilike(search_term),
                Contact.first_name.ilike(search_term),
                Contact.last_name.ilike(search_term)
            )
        )
        
    contacts = query.offset(skip).limit(limit).all()
    
    # Manually build response to include groups to avoid missing attributes
    result = []
    for c in contacts:
        contact_dict = {
            "id": c.id,
            "email": c.email,
            "first_name": c.first_name,
            "last_name": c.last_name,
            "unsubscribed": c.unsubscribed,
            "custom_data": c.custom_data,
            "created_at": c.created_at,
            "updated_at": c.updated_at,
            "groups": [{"id": g.id, "name": g.name} for g in c.groups]
        }
        result.append(contact_dict)
    
    return result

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
    db.flush()
    
    if req.group_ids:
        # Verify groups belong to user
        groups = db.query(Group).filter(Group.user_id == user.id, Group.id.in_(req.group_ids)).all()
        valid_gids = {g.id for g in groups}
        
        for gid in valid_gids:
            db.add(GroupMembership(contact_id=contact.id, group_id=gid))
            
    db.refresh(contact)
    return contact

@router.patch("/{contact_id}")
def update_contact(contact_id: str, req: ContactUpdate, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    contact = db.query(Contact).filter(Contact.user_id == user.id, Contact.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=400, detail="Contact not found")
        
    if req.email is not None: contact.email = req.email
    if req.first_name is not None: contact.first_name = req.first_name
    if req.last_name is not None: contact.last_name = req.last_name
    if req.unsubscribed is not None: contact.unsubscribed = req.unsubscribed
    if req.custom_data is not None:
        contact.custom_data = req.custom_data
        
    return contact
@router.delete("/{contact_id}")
def delete_contact(contact_id: str, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    contact = db.query(Contact).filter(Contact.user_id == user.id, Contact.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=400, detail="Contact not found")
        
    # Manual cascade: delete memberships first
    db.query(GroupMembership).filter(GroupMembership.contact_id == contact_id).delete(synchronize_session=False)
    
    db.delete(contact)
    return {"status": "ok"}

@router.delete("")
def bulk_delete_contacts(req: BulkDeleteReq, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    # Manual cascade: delete memberships for all targeted contacts
    db.query(GroupMembership).filter(
        GroupMembership.contact_id.in_(req.contact_ids)
    ).delete(synchronize_session=False)
    
    # Process deletions
    db.query(Contact).filter(
        Contact.user_id == user.id,
        Contact.id.in_(req.contact_ids)
    ).delete(synchronize_session=False)
    
    return {"status": "ok", "deleted": len(req.contact_ids)}

@router.post("/bulk-groups")
def bulk_assign_groups(req: BulkGroupAssignReq, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    # Verify contacts belong to user
    contacts = db.query(Contact).filter(Contact.user_id == user.id, Contact.id.in_(req.contact_ids)).all()
    valid_cids = {c.id for c in contacts}
    
    if not valid_cids:
        return {"status": "ok", "modified": 0}
        
    added_count = 0
    removed_count = 0
    
    # Process additions
    if req.group_ids_to_add:
        # Verify groups belong to user
        groups_to_add = db.query(Group).filter(Group.user_id == user.id, Group.id.in_(req.group_ids_to_add)).all()
        valid_add_gids = {g.id for g in groups_to_add}
        
        existing = db.query(GroupMembership).filter(
            GroupMembership.contact_id.in_(valid_cids),
            GroupMembership.group_id.in_(valid_add_gids)
        ).all()
        existing_set = {(m.contact_id, m.group_id) for m in existing}
        
        new_memberships = []
        for cid in valid_cids:
            for gid in valid_add_gids:
                if (cid, gid) not in existing_set:
                    new_memberships.append(GroupMembership(contact_id=cid, group_id=gid))
                    existing_set.add((cid, gid))
        
        if new_memberships:
            db.bulk_save_objects(new_memberships)
            added_count = len(new_memberships)
    # Process removals
    if req.group_ids_to_remove:
        groups_to_remove = db.query(Group).filter(Group.user_id == user.id, Group.id.in_(req.group_ids_to_remove)).all()
        valid_remove_gids = {g.id for g in groups_to_remove}
        
        if valid_remove_gids:
            deleted = db.query(GroupMembership).filter(
                GroupMembership.contact_id.in_(valid_cids),
                GroupMembership.group_id.in_(valid_remove_gids)
            ).delete(synchronize_session=False)
            removed_count += deleted
            
    return {"status": "ok", "added": added_count, "removed": removed_count}
