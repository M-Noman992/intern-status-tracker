# tests/test_dashboard.py
from fastapi.testclient import TestClient
from app.main import app
from datetime import date

client = TestClient(app)
today = str(date.today())

def test_dashboard_missing_candidate():
    # Create a new candidate without submitting a daily status
    cand_resp = client.post("/api/candidates/", json={
        "full_name": "Missing User", 
        "email": "missing@test.com", 
        "training_track": "AI/ML", 
        "is_active": True
    })
    cand_id = cand_resp.json()["id"]

    # Call the Dashboard summary API for the current date
    response = client.get(f"/api/dashboard/summary?date={today}")
    assert response.status_code == 200
    data = response.json()
    
    # Test: Identifying candidates who missed a selected date
    # Verify if the newly created candidate's ID appears in the missing candidates list
    missing_ids = [c["id"] for c in data["missing_candidates"]]
    assert cand_id in missing_ids