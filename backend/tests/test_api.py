from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_version_reports_build_id():
    r = client.get("/api/version")
    assert r.status_code == 200
    assert "build_id" in r.json()


def test_announcements_sorted_newest_first():
    items = client.get("/api/announcements").json()
    dates = [a["date"] for a in items]
    assert dates == sorted(dates, reverse=True)


def test_announcements_filter_by_category():
    items = client.get("/api/announcements", params={"category": "events"}).json()
    assert items and all(a["category"] == "events" for a in items)


def test_resources_search():
    items = client.get("/api/resources", params={"q": "handbook"}).json()
    assert len(items) == 1 and items[0]["title"] == "Member handbook"


def test_feedback_accepts_valid_payload():
    r = client.post("/api/feedback", json={"name": "Amina", "email": "amina@example.com", "message": "Great portal!"})
    assert r.status_code == 201


def test_feedback_rejects_bad_email():
    r = client.post("/api/feedback", json={"name": "Amina", "email": "not-an-email", "message": "Hello there"})
    assert r.status_code == 422
