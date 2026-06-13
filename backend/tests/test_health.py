from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_status_200():
    response = client.get("/health")
    assert response.status_code == 200


def test_health_exact_contract():
    response = client.get("/health")
    data = response.json()
    assert data["status"] == "ok"
    assert data["system"] == "care-command-center"
    assert data["data_mode"] == "synthetic_only"
    assert data["diagnostic"] is False
    assert data["ai_required"] is False
    assert data["implemented_phase"] == "CCC-2C"


def test_health_diagnostic_is_boolean_false():
    response = client.get("/health")
    data = response.json()
    assert data["diagnostic"] is False


def test_health_data_mode_is_synthetic_only():
    response = client.get("/health")
    data = response.json()
    assert data["data_mode"] == "synthetic_only"


def test_health_ai_required_is_false():
    response = client.get("/health")
    data = response.json()
    assert data["ai_required"] is False


def test_health_implemented_phase_is_ccc2c():
    response = client.get("/health")
    data = response.json()
    assert data["implemented_phase"] == "CCC-2C"
