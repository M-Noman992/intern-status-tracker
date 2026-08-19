# tests/test_dashboard.py
from fastapi.testclient import TestClient
from app.main import app
from datetime import date

client = TestClient(app)
today = str(date.today())

def test_dashboard_missing_candidate():
    # Ek fresh candidate banayen jo status na de
    cand_resp = client.post("/api/candidates/", json={
        "full_name": "Missing User", "email": "missing@test.com", "training_track": "AI/ML", "is_active": True
    })
    cand_id = cand_resp.json()["id"]

    # Dashboard API ko hit karein
    response = client.get(f"/api/dashboard/summary?date={today}")
    assert response.status_code == 200
    data = response.json()
    
    # 6. Test: Identifying candidates who missed a selected date
    # Check karein ke kiya is naye candidate ki ID 'missing list' mein aayi ya nahi
    missing_ids = [c["id"] for c in data["missing_candidates_list"]]
    assert cand_id in missing_ids