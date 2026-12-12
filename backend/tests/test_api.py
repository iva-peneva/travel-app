def test_health(client):
    assert client.get("/healthz").json() == {"status": "ok"}
    r = client.get("/readyz")
    assert r.status_code == 200
    assert r.json()["database"] == "ok"


def test_info(client):
    body = client.get("/api/info").json()
    assert "version" in body and "hostname" in body


def test_visit_lifecycle(client):
    # create
    r = client.post(
        "/api/visits",
        json={
            "country_code": "fr",
            "city": "Paris",
            "latitude": 48.85,
            "longitude": 2.35,
            "start_date": "2025-05-03",
            "end_date": "2025-05-08",
            "notes": "  ",
        },
    )
    assert r.status_code == 201, r.text
    visit = r.json()
    assert visit["country_code"] == "FR"
    assert visit["notes"] is None
    vid = visit["id"]

    # list
    assert any(v["id"] == vid for v in client.get("/api/visits").json())

    # update
    r = client.put(
        f"/api/visits/{vid}",
        json={"country_code": "FR", "city": "Lyon", "start_date": "2025-05-04"},
    )
    assert r.status_code == 200, r.text
    assert r.json()["city"] == "Lyon"
    assert r.json()["end_date"] == "2025-05-04"  # defaults to start date

    # delete
    assert client.delete(f"/api/visits/{vid}").status_code == 204
    assert client.get(f"/api/visits/{vid}").status_code == 404


def test_end_before_start_is_rejected(client):
    r = client.post(
        "/api/visits",
        json={"country_code": "BG", "start_date": "2025-05-08", "end_date": "2025-05-01"},
    )
    assert r.status_code == 422


def test_bad_country_code_is_rejected(client):
    r = client.post("/api/visits", json={"country_code": "BGR", "start_date": "2025-05-08"})
    assert r.status_code == 422


def test_city_search(client):
    r = client.get("/api/cities", params={"country": "BG", "q": "var"})
    assert r.status_code == 200
    assert "Varna" in [c["name"] for c in r.json()]

    r = client.get("/api/cities", params={"country": "BR", "q": "sao"})
    assert any(c["name"].startswith("São") for c in r.json())


def test_metrics(client):
    r = client.get("/metrics")
    assert r.status_code == 200
    assert "travel_visits_created_total" in r.text
