"""Community Portal API (FastAPI).

Runs locally with uvicorn and on AWS Lambda through the Mangum adapter.
"""
import os
from datetime import date

from fastapi import FastAPI
from mangum import Mangum
from pydantic import BaseModel, EmailStr, Field

BUILD_ID = os.getenv("BUILD_ID", "local-dev")

app = FastAPI(title="Community Portal API", version="1.0.0")

ANNOUNCEMENTS = [
    {"id": 1, "title": "Annual general meeting", "category": "events",
     "date": "2026-12-20", "body": "The AGM takes place at the main hall at 10:00. All members are invited."},
    {"id": 2, "title": "Membership renewal opens", "category": "membership",
     "date": "2026-12-01", "body": "Renew before 31 January to keep your member benefits."},
    {"id": 3, "title": "Office closed for the holidays", "category": "notices",
     "date": "2026-12-15", "body": "Offices close on 24 December and reopen on 5 January."},
    {"id": 4, "title": "New training workshop series", "category": "events",
     "date": "2026-11-28", "body": "Free skills workshops start in February. Registration opens soon."},
]

RESOURCES = [
    {"id": 1, "title": "Member handbook", "type": "PDF", "description": "Rules, rights and how the organisation works."},
    {"id": 2, "title": "Event calendar", "type": "Calendar", "description": "All upcoming meetings and workshops."},
    {"id": 3, "title": "Membership form", "type": "Form", "description": "Apply for or renew your membership."},
    {"id": 4, "title": "Annual report 2025", "type": "PDF", "description": "Activities and finances for the last year."},
    {"id": 5, "title": "Volunteer guide", "type": "Guide", "description": "How to get involved and what to expect."},
]

FEEDBACK: list[dict] = []  # in-memory only; resets when the Lambda container is recycled


class FeedbackIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    message: str = Field(min_length=5, max_length=1000)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/version")
def version():
    return {"build_id": BUILD_ID, "service": "community-portal-api"}


@app.get("/api/announcements")
def announcements(category: str | None = None):
    items = ANNOUNCEMENTS
    if category:
        items = [a for a in items if a["category"] == category]
    return sorted(items, key=lambda a: a["date"], reverse=True)


@app.get("/api/resources")
def resources(q: str | None = None):
    if not q:
        return RESOURCES
    q = q.lower()
    return [r for r in RESOURCES if q in r["title"].lower() or q in r["description"].lower()]


@app.post("/api/feedback", status_code=201)
def feedback(payload: FeedbackIn):
    FEEDBACK.append({**payload.model_dump(), "received": date.today().isoformat()})
    return {"status": "received", "count": len(FEEDBACK)}


handler = Mangum(app)
