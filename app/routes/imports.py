import csv
import json
import io
import openpyxl
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile
from fastapi.responses import Response
from sqlalchemy.orm import Session as DBSession
from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, Any, List

from app.database import get_db
from app.models import User, Contact, GroupMembership
from app.auth import get_current_user

router = APIRouter()

# ── Schemas ──

class BulkContactItem(BaseModel):
    email: EmailStr
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    custom_data: Optional[Dict[str, Any]] = None

class BulkImportRequest(BaseModel):
    contacts: List[BulkContactItem]
    group_ids: Optional[List[str]] = None

class ParseTextRequest(BaseModel):
    text: str

# ── Template ──

@router.get("/template")
def get_import_template():
    csv_content = "email,first_name,last_name\njohn@example.com,John,Doe\njane@example.com,Jane,Smith\n"
    return Response(content=csv_content, media_type="text/csv", headers={
        "Content-Disposition": "attachment; filename=\"contacts_template.csv\""
    })

# ── Parse File (returns raw headers + rows for frontend mapping) ──

@router.post("/parse-file")
async def parse_file(file: UploadFile = File(...), user: User = Depends(get_current_user)):
    ext = file.filename.split(".")[-1].lower() if file.filename else ""
    content = await file.read()
    
    headers: List[str] = []
    rows: List[List[Any]] = []
    
    if ext == "csv":
        try:
            decoded = content.decode('utf-8')
            reader = csv.reader(io.StringIO(decoded))
            all_rows = list(reader)
            if len(all_rows) > 0:
                headers = [h.strip() for h in all_rows[0]]
                rows = all_rows[1:]
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse CSV: {str(e)}")
            
    elif ext == "xlsx":
        try:
            wb = openpyxl.load_workbook(filename=io.BytesIO(content), read_only=True, data_only=True)
            sheet = wb.active
            all_rows = list(sheet.iter_rows(values_only=True))
            if len(all_rows) > 0:
                headers = [str(h).strip() if h else f"Column {i+1}" for i, h in enumerate(all_rows[0])]
                rows = [list(row) for row in all_rows[1:]]
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse XLSX: {str(e)}")
            
    elif ext == "json":
        try:
            data = json.loads(content)
            if not isinstance(data, list) or len(data) == 0:
                raise ValueError("JSON must be a non-empty list of objects")
            # Extract headers from the union of all object keys
            header_set: dict = {}
            for item in data:
                if isinstance(item, dict):
                    for k in item.keys():
                        header_set[k] = True
            headers = list(header_set.keys())
            rows = [[item.get(h, "") for h in headers] for item in data if isinstance(item, dict)]
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse JSON: {str(e)}")
            
    else:
        raise HTTPException(status_code=400, detail="Unsupported file format. Use CSV, XLSX, or JSON.")

    if not headers:
        raise HTTPException(status_code=400, detail="Could not detect any columns in the file.")

    return {
        "headers": headers,
        "rows": rows,
        "total": len(rows)
    }

# ── Parse Text ──

@router.post("/parse-text")
def parse_text(req: ParseTextRequest, user: User = Depends(get_current_user)):
    parsed_contacts = []
    lines = req.text.strip().split("\n")
    for line in lines:
        line = line.strip()
        if not line:
            continue
        
        if "," in line:
            parts = [p.strip() for p in line.split(",")]
        else:
            parts = line.split()
            
        if len(parts) == 1:
            parsed_contacts.append({"email": parts[0]})
        elif len(parts) >= 2:
            parsed_contacts.append({
                "email": parts[0],
                "first_name": parts[1],
                "last_name": parts[2] if len(parts) > 2 else ""
            })
            
    return parsed_contacts

# ── Bulk Import ──

@router.post("/bulk")
def bulk_save_contacts(req: BulkImportRequest, user: User = Depends(get_current_user), db: DBSession = Depends(get_db)):
    added = 0
    updated = 0
    skipped = 0
    
    # Deduplicate contacts within the request (last one wins)
    deduped_contacts: Dict[str, BulkContactItem] = {}
    for item in req.contacts:
        deduped_contacts[item.email.lower()] = item
    
    unique_items = list(deduped_contacts.values())
    emails = [c.email.lower() for c in unique_items]
    existing = db.query(Contact).filter(Contact.user_id == user.id, Contact.email.in_(emails)).all()
    existing_map = {c.email.lower(): c for c in existing}
    
    saved_contacts = []
    
    for item in unique_items:
        try:
            contact = existing_map.get(item.email)
            if contact:
                if item.first_name: contact.first_name = item.first_name
                if item.last_name: contact.last_name = item.last_name
                if item.custom_data:
                    current_custom = contact.custom_data or {}
                    current_custom.update(item.custom_data)
                    contact.custom_data = current_custom
                updated += 1
            else:
                contact = Contact(
                    user_id=user.id,
                    email=item.email,
                    first_name=item.first_name,
                    last_name=item.last_name,
                    custom_data=item.custom_data
                )
                db.add(contact)
                added += 1
                
            saved_contacts.append(contact)
        except Exception:
            skipped += 1
        
    db.flush()
    
    if req.group_ids and saved_contacts:
        saved_contact_ids = [c.id for c in saved_contacts if c.id] # c.id is newly generated or existing
        existing_memberships = db.query(GroupMembership).filter(
            GroupMembership.contact_id.in_(saved_contact_ids),
            GroupMembership.group_id.in_(req.group_ids)
        ).all()
        
        # Build set of (contact_id, group_id)
        existing_set = {(m.contact_id, m.group_id) for m in existing_memberships}
        
        new_memberships = []
        for group_id in req.group_ids:
            for contact in saved_contacts:
                if contact.id and (contact.id, group_id) not in existing_set:
                    new_memberships.append(GroupMembership(contact_id=contact.id, group_id=group_id))
                    existing_set.add((contact.id, group_id))
                    
        if new_memberships:
            db.bulk_save_objects(new_memberships)
                    
    db.commit()
    return {
        "status": "ok",
        "added": added,
        "updated": updated,
        "skipped": skipped,
        "total": len(req.contacts),
        "duplicates": updated
    }
