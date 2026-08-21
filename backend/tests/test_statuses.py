# tests/test_statuses.py
from fastapi.testclient import TestClient
from app.main import app
from datetime import date

client = TestClient(app)
today = str(date.today())

def test_create_duplicate_and_update_status():
    # First, create a new candidate
    cand_resp = client.post("/api/candidates/", json={
        "full_name": "Status User", 
        "email": "status@test.com", 
        "training_track": "Frontend", 
        "is_active": True
    })
    cand_id = cand_resp.json()["id"]

    status_data = {
        "candidate_id": cand_id,
        "status_date": today,
        "work_completed": "Testing FastApi",
        "topics_learned": "Pytest",
        "completion_percentage": 100,
        "next_day_plan": "More testing"
    }

    # Test: Creating a daily status
    response = client.post("/api/statuses/", json=status_data)
    assert response.status_code == 201
    status_id = response.json()["id"]

    # Test: Rejecting a duplicate daily status (Submitting again on the same date)
    dup_response = client.post("/api/statuses/", json=status_data)
    assert dup_response.status_code == 400
    assert "already exists" in dup_response.json()["detail"]

    # Test: Updating a status
    update_response = client.put(f"/api/statuses/{status_id}", json={"completion_percentage": 90})
    assert update_response.status_code == 200
    assert update_response.json()["completion_percentage"] == 90