# tests/test_candidates.py
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_create_candidate():
    # 1. Test: Creating a candidate
    response = client.post(
        "/api/candidates/",
        json={"full_name": "Test User", "email": "test@example.com", "training_track": "Backend", "is_active": True}
    )
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "test@example.com"
    assert "id" in data

def test_handle_missing_record():
    # 5. Test: Handling a missing record (Candidate jo mojood nahi)
    response = client.get("/api/candidates/99999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Candidate not found"