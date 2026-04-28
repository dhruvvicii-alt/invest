"""
Backend tests for The Investment Terminal
Covers:
 - State sync endpoints (GET/POST /api/state)
 - Finnhub proxy endpoints (profile, quote, metric, news, news-sentiment,
   insider-sentiment, recommendation, peers, search)
 - Invalid key forwarding -> 401
"""
import os
import time
from datetime import date, timedelta

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://wealth-lab-1.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"
SYMBOL = "MSFT"


@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---- Health/root ----
def test_root(client):
    r = client.get(f"{API}/")
    assert r.status_code == 200
    data = r.json()
    assert "Investment Terminal" in data.get("message", "")


# ---- State sync ----
def test_state_get_initial(client):
    r = client.get(f"{API}/state")
    assert r.status_code == 200
    body = r.json()
    assert "state" in body and isinstance(body["state"], dict)


def test_state_upsert_then_get(client):
    payload = {"state": {"holdings": [{"ticker": "TEST_AAPL", "qty": 1}], "version": 1}}
    r = client.post(f"{API}/state", json=payload)
    assert r.status_code == 200, r.text
    j = r.json()
    assert j.get("ok") is True
    assert "updated_at" in j

    # Verify persistence
    r2 = client.get(f"{API}/state")
    assert r2.status_code == 200
    state = r2.json()["state"]
    assert state.get("version") == 1
    assert state.get("holdings", [{}])[0].get("ticker") == "TEST_AAPL"


def test_state_overwrite(client):
    payload = {"state": {"holdings": [], "version": 2, "note": "TEST_overwrite"}}
    r = client.post(f"{API}/state", json=payload)
    assert r.status_code == 200
    r2 = client.get(f"{API}/state")
    assert r2.json()["state"]["version"] == 2
    assert r2.json()["state"]["note"] == "TEST_overwrite"


# ---- Finnhub proxy ----
def test_finnhub_profile(client):
    r = client.get(f"{API}/finnhub/profile", params={"symbol": SYMBOL})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data.get("ticker", "").upper() == SYMBOL or data.get("name")


def test_finnhub_quote(client):
    r = client.get(f"{API}/finnhub/quote", params={"symbol": SYMBOL})
    assert r.status_code == 200, r.text
    data = r.json()
    # Required fields
    for f in ("c", "d", "dp"):
        assert f in data, f"Missing field {f}"
    assert isinstance(data["c"], (int, float))


def test_finnhub_metric(client):
    time.sleep(1)  # rate limit safety
    r = client.get(f"{API}/finnhub/metric", params={"symbol": SYMBOL})
    assert r.status_code == 200, r.text
    data = r.json()
    assert "metric" in data or "series" in data


def test_finnhub_news(client):
    today = date.today()
    frm = (today - timedelta(days=7)).isoformat()
    to = today.isoformat()
    time.sleep(1)
    r = client.get(f"{API}/finnhub/news", params={"symbol": SYMBOL, "from": frm, "to": to})
    assert r.status_code == 200, r.text
    data = r.json()
    assert isinstance(data, list)


def test_finnhub_news_sentiment(client):
    time.sleep(1)
    r = client.get(f"{API}/finnhub/news-sentiment", params={"symbol": SYMBOL})
    # free tier may restrict — accept 200 or 403/401 as known
    assert r.status_code in (200, 401, 403), r.text


def test_finnhub_recommendation(client):
    time.sleep(1)
    r = client.get(f"{API}/finnhub/recommendation", params={"symbol": SYMBOL})
    assert r.status_code == 200, r.text
    data = r.json()
    assert isinstance(data, list)


def test_finnhub_peers(client):
    time.sleep(1)
    r = client.get(f"{API}/finnhub/peers", params={"symbol": SYMBOL})
    assert r.status_code == 200, r.text
    data = r.json()
    assert isinstance(data, list)


def test_finnhub_insider_sentiment(client):
    today = date.today()
    frm = (today - timedelta(days=90)).isoformat()
    to = today.isoformat()
    time.sleep(1)
    r = client.get(f"{API}/finnhub/insider-sentiment",
                   params={"symbol": SYMBOL, "from": frm, "to": to})
    assert r.status_code in (200, 401, 403), r.text


def test_finnhub_search(client):
    time.sleep(1)
    r = client.get(f"{API}/finnhub/search", params={"q": "microsoft"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert "result" in data or "count" in data


def test_finnhub_invalid_key_returns_401(client):
    r = client.get(f"{API}/finnhub/quote", params={"symbol": SYMBOL, "key": "INVALID_KEY_xyz"})
    assert r.status_code == 401, f"Expected 401, got {r.status_code}: {r.text}"
