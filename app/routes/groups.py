from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DBSession
from pydantic import BaseModel
from typing import List

from app.database import get_db
from app.models import User, Group, Contact, GroupMembership
from app.auth import get_current_user

router = APIRouter()

class GroupCreate(BaseModel):
    name: str

class ContactIds(BaseModel):
    contact_ids: List[str]

@router.get("")
def get_groups(user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    groups = db.query(Group).filter(Group.user_id == user.id).all()
    result = []
    for g in groups:
        count = db.query(GroupMembership).filter(GroupMembership.group_id == g.id).count()
        result.append({
            "id": g.id,
            "name": g.name,
            "contact_count": count,
            "created_at": g.created_at
        })
    return result

@router.post("")
def create_group(req: GroupCreate, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    if db.query(Group).filter(Group.user_id == user.id, Group.name == req.name).first():
        raise HTTPException(status_code=409, detail="Group already exists")
        
    group = Group(user_id=user.id, name=req.name)
    db.add(group)
    db.commit()
    db.refresh(group)
    return group

@router.post("/{group_id}/contacts")
def add_contacts_to_group(group_id: str, req: ContactIds, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    group = db.query(Group).filter(Group.user_id == user.id, Group.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
        
    contacts = db.query(Contact).filter(Contact.user_id == user.id, Contact.id.in_(req.contact_ids)).all()
    valid_ids = {c.id for c in contacts}
    
    added = 0
    for cid in req.contact_ids:
        if cid in valid_ids:
            exists = db.query(GroupMembership).filter_by(contact_id=cid, group_id=group.id).first()
            if not exists:
                db.add(GroupMembership(contact_id=cid, group_id=group.id))
                added += 1
                
    db.commit()
    return {"status": "ok", "added": added}

@router.get("/{group_id}/contacts")
def get_group_contacts(group_id: str, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    group = db.query(Group).filter(Group.user_id == user.id, Group.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    return [c for c in group.contacts]

