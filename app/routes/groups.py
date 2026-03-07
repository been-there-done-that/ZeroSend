from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DBSession, joinedload
from pydantic import BaseModel
from typing import List, Optional
from sqlalchemy import or_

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
    from sqlalchemy import func
    groups_with_counts = db.query(
        Group,
        func.count(GroupMembership.contact_id).label("contact_count")
    ).outerjoin(
        GroupMembership, Group.id == GroupMembership.group_id
    ).filter(
        Group.user_id == user.id
    ).group_by(Group.id).all()
    
    result = []
    for g, count in groups_with_counts:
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
    
    existing = db.query(GroupMembership).filter(
        GroupMembership.contact_id.in_(valid_ids),
        GroupMembership.group_id == group.id
    ).all()
    existing_cids = {m.contact_id for m in existing}
    
    new_memberships = []
    for cid in req.contact_ids:
        if cid in valid_ids and cid not in existing_cids:
            new_memberships.append(GroupMembership(contact_id=cid, group_id=group.id))
            existing_cids.add(cid)
            
    if new_memberships:
        db.bulk_save_objects(new_memberships)
                
    db.commit()
    return {"status": "ok", "added": len(new_memberships)}

@router.get("/{group_id}/contacts")
def get_group_contacts(group_id: str, search: Optional[str] = None, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    group = db.query(Group).filter(Group.user_id == user.id, Group.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
        
    query = db.query(Contact).options(joinedload(Contact.groups)).join(GroupMembership).filter(
        Contact.user_id == user.id,
        GroupMembership.group_id == group.id
    )
    
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                Contact.email.ilike(search_term),
                Contact.first_name.ilike(search_term),
                Contact.last_name.ilike(search_term)
            )
        )
        
    contacts = query.all()
    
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

