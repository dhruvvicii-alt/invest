"""
The Investment Terminal — Backend
Handles single-user state persistence + Finnhub API proxy + portfolio screenshot OCR.
"""
from fastapi import FastAPI, APIRouter, HTTPException, Query, UploadFile, File
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import httpx
import base64
import json
import uuid
import re
from pathlib import Path
from pydantic import BaseModel, ConfigDict
from typing import Optional, Any, Dict
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

FINNHUB_DEFAULT_KEY = os.environ.get('FINNHUB_API_KEY', '')
FINNHUB_BASE = "https://finnhub.io/api/v1"

# Single user (Dhruv). Use a fixed key.
USER_ID = "dhruv"

app = FastAPI(title="Investment Terminal API")
api_router = APIRouter(prefix="/api")


class StateUpsert(BaseModel):
    model_config = ConfigDict(extra="allow")
    state: Dict[str, Any]


@api_router.get("/")
async def root():
    return {"message": "Investment Terminal API", "version": "1.0.0"}


@api_router.get("/state")
async def get_state():
    """Fetch the single-user app state. Returns empty dict if none exists yet."""
    doc = await db.app_state.find_one({"user_id": USER_ID}, {"_id": 0, "user_id": 0})
    if not doc:
        return {"state": {}}
    return {"state": doc.get("state", {})}


@api_router.post("/state")
async def upsert_state(payload: StateUpsert):
    """Upsert the single-user app state. Frontend pushes the entire state blob."""
    now = datetime.now(timezone.utc).isoformat()
    await db.app_state.update_one(
        {"user_id": USER_ID},
        {"$set": {"state": payload.state, "updated_at": now}},
        upsert=True,
    )
    return {"ok": True, "updated_at": now}


# ============ Finnhub Proxy ============

async def _finnhub_get(endpoint: str, params: dict, user_key: Optional[str] = None):
    token = user_key or FINNHUB_DEFAULT_KEY
    if not token:
        raise HTTPException(status_code=400, detail="No Finnhub API key configured")
    params = {**params, "token": token}
    async with httpx.AsyncClient(timeout=10.0) as hc:
        try:
            r = await hc.get(f"{FINNHUB_BASE}{endpoint}", params=params)
        except httpx.RequestError as e:
            raise HTTPException(status_code=502, detail=f"Finnhub network error: {e}")
        if r.status_code == 429:
            raise HTTPException(status_code=429, detail="Finnhub rate limit reached. Wait a minute and retry.")
        if r.status_code == 401 or r.status_code == 403:
            raise HTTPException(status_code=401, detail="Invalid or restricted Finnhub API key.")
        if r.status_code >= 400:
            raise HTTPException(status_code=r.status_code, detail=f"Finnhub error: {r.text[:200]}")
        return r.json()


@api_router.get("/finnhub/profile")
async def finnhub_profile(symbol: str, key: Optional[str] = Query(None)):
    return await _finnhub_get("/stock/profile2", {"symbol": symbol.upper()}, key)


@api_router.get("/finnhub/quote")
async def finnhub_quote(symbol: str, key: Optional[str] = Query(None)):
    return await _finnhub_get("/quote", {"symbol": symbol.upper()}, key)


@api_router.get("/finnhub/metric")
async def finnhub_metric(symbol: str, key: Optional[str] = Query(None)):
    return await _finnhub_get("/stock/metric", {"symbol": symbol.upper(), "metric": "all"}, key)


@api_router.get("/finnhub/news")
async def finnhub_news(symbol: str, frm: str = Query(..., alias="from"),
                      to: str = Query(...), key: Optional[str] = Query(None)):
    return await _finnhub_get("/company-news", {"symbol": symbol.upper(), "from": frm, "to": to}, key)


@api_router.get("/finnhub/news-sentiment")
async def finnhub_news_sentiment(symbol: str, key: Optional[str] = Query(None)):
    return await _finnhub_get("/news-sentiment", {"symbol": symbol.upper()}, key)


@api_router.get("/finnhub/insider-sentiment")
async def finnhub_insider(symbol: str, frm: str = Query(..., alias="from"),
                          to: str = Query(...), key: Optional[str] = Query(None)):
    return await _finnhub_get("/stock/insider-sentiment", {"symbol": symbol.upper(), "from": frm, "to": to}, key)


@api_router.get("/finnhub/recommendation")
async def finnhub_recommendation(symbol: str, key: Optional[str] = Query(None)):
    return await _finnhub_get("/stock/recommendation", {"symbol": symbol.upper()}, key)


@api_router.get("/finnhub/peers")
async def finnhub_peers(symbol: str, key: Optional[str] = Query(None)):
    return await _finnhub_get("/stock/peers", {"symbol": symbol.upper()}, key)


@api_router.get("/finnhub/search")
async def finnhub_search(q: str, key: Optional[str] = Query(None)):
    return await _finnhub_get("/search", {"q": q}, key)


@api_router.get("/finnhub/snapshot")
async def finnhub_snapshot(symbol: str, key: Optional[str] = Query(None)):
    """Combined snapshot: profile + quote + metric in one round-trip from the client."""
    sym = symbol.upper()
    import asyncio as _aio
    profile, quote, metric = await _aio.gather(
        _finnhub_get("/stock/profile2", {"symbol": sym}, key),
        _finnhub_get("/quote", {"symbol": sym}, key),
        _finnhub_get("/stock/metric", {"symbol": sym, "metric": "all"}, key),
        return_exceptions=True,
    )
    return {
        "symbol": sym,
        "profile": profile if not isinstance(profile, Exception) else None,
        "quote": quote if not isinstance(quote, Exception) else None,
        "metric": metric if not isinstance(metric, Exception) else None,
    }


# ============ Yahoo Finance Proxy (TSX support, no key required) ============

YAHOO_BASE = "https://query1.finance.yahoo.com"
YAHOO_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "application/json,text/plain,*/*",
    "Accept-Language": "en-US,en;q=0.9",
}

YAHOO_DEFAULT_MODULES = ",".join([
    "price",
    "summaryDetail",
    "financialData",
    "defaultKeyStatistics",
    "assetProfile",
    "earnings",
    "recommendationTrend",
])

# Yahoo crumb cache — single-process memory (refreshes when stale)
_yahoo_crumb_cache: Dict[str, Any] = {"cookies": None, "crumb": None}


async def _yahoo_get_crumb_and_cookies(force: bool = False):
    """Fetch a Yahoo crumb + matching cookies. Cached in-process."""
    if not force and _yahoo_crumb_cache.get("crumb") and _yahoo_crumb_cache.get("cookies"):
        return _yahoo_crumb_cache["cookies"], _yahoo_crumb_cache["crumb"]
    async with httpx.AsyncClient(timeout=10.0, follow_redirects=True) as hc:
        # Step 1: get cookies via the anonymous consent endpoint
        try:
            r1 = await hc.get("https://fc.yahoo.com", headers=YAHOO_HEADERS)
        except httpx.RequestError:
            r1 = None
        cookies = dict(hc.cookies) if hc.cookies else {}
        if not cookies:
            try:
                r1b = await hc.get("https://finance.yahoo.com", headers=YAHOO_HEADERS)
                cookies = dict(hc.cookies)
            except httpx.RequestError:
                pass
        # Step 2: fetch crumb (passing cookies via the same client)
        try:
            r2 = await hc.get(f"{YAHOO_BASE}/v1/test/getcrumb", headers=YAHOO_HEADERS)
            crumb = r2.text.strip()
        except httpx.RequestError as e:
            raise HTTPException(status_code=502, detail=f"Yahoo crumb fetch failed: {e}")
        if not crumb or len(crumb) > 64 or " " in crumb:
            raise HTTPException(status_code=502, detail="Could not obtain Yahoo crumb")
        _yahoo_crumb_cache["cookies"] = dict(hc.cookies)
        _yahoo_crumb_cache["crumb"] = crumb
        return _yahoo_crumb_cache["cookies"], crumb


async def _yahoo_call(url: str, params: dict, retries: int = 1):
    cookies, crumb = await _yahoo_get_crumb_and_cookies()
    params = {**params, "crumb": crumb}
    async with httpx.AsyncClient(timeout=10.0, follow_redirects=True, cookies=cookies) as hc:
        try:
            r = await hc.get(url, headers=YAHOO_HEADERS, params=params)
        except httpx.RequestError as e:
            raise HTTPException(status_code=502, detail=f"Yahoo network error: {e}")
        # Crumb expired? refresh & retry once
        if r.status_code in (401, 403) and retries > 0:
            await _yahoo_get_crumb_and_cookies(force=True)
            return await _yahoo_call(url, {k: v for k, v in params.items() if k != "crumb"}, retries=0)
        if r.status_code == 404:
            raise HTTPException(status_code=404, detail="Symbol not found on Yahoo")
        if r.status_code >= 400:
            raise HTTPException(status_code=r.status_code, detail=f"Yahoo error: {r.text[:200]}")
        try:
            return r.json()
        except Exception:
            raise HTTPException(status_code=502, detail="Invalid Yahoo response")


@api_router.get("/yahoo/quote-summary")
async def yahoo_quote_summary(symbol: str, modules: Optional[str] = Query(None)):
    """Proxies Yahoo Finance quoteSummary. Used for TSX (.TO) tickers + fundamentals."""
    sym = symbol.strip()
    if not sym:
        raise HTTPException(status_code=400, detail="symbol required")
    mods = modules or YAHOO_DEFAULT_MODULES
    url = f"{YAHOO_BASE}/v10/finance/quoteSummary/{sym}"
    data = await _yahoo_call(url, {"modules": mods})
    result = (data.get("quoteSummary") or {}).get("result") or []
    if not result:
        err = (data.get("quoteSummary") or {}).get("error") or {}
        raise HTTPException(status_code=404, detail=err.get("description") or f"No data for {sym}")
    return {"symbol": sym, "result": result[0]}


@api_router.get("/yahoo/quote")
async def yahoo_quote(symbol: str):
    """Lightweight quote for TSX tickers (price-only)."""
    sym = symbol.strip()
    url = f"{YAHOO_BASE}/v7/finance/quote"
    data = await _yahoo_call(url, {"symbols": sym})
    results = (data.get("quoteResponse") or {}).get("result") or []
    if not results:
        raise HTTPException(status_code=404, detail=f"No quote for {sym}")
    return results[0]


# ============ Portfolio Screenshot OCR (Claude Sonnet 4.5 vision) ============

@api_router.post("/parse-portfolio")
async def parse_portfolio(file: UploadFile = File(...)):
    """Upload a brokerage screenshot; Claude vision extracts structured holdings."""
    emergent_key = os.environ.get('EMERGENT_LLM_KEY', '')
    if not emergent_key:
        raise HTTPException(status_code=500, detail="EMERGENT_LLM_KEY not configured")

    contents = await file.read()
    if len(contents) > 8 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image too large (max 8MB)")

    b64 = base64.b64encode(contents).decode("utf-8")

    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    except ImportError:
        raise HTTPException(status_code=500, detail="emergentintegrations not installed")

    system = (
        "You extract investment portfolio data from brokerage screenshots (Wealthsimple, Questrade, "
        "Interactive Brokers, etc.). You only return JSON — no prose, no markdown fences."
    )

    chat = LlmChat(
        api_key=emergent_key,
        session_id=str(uuid.uuid4()),
        system_message=system,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    prompt = (
        "Look at this portfolio screenshot. Extract every visible holding into a JSON array. "
        "For each holding return EXACTLY these fields: "
        "{ticker, name, shares, avgCost, currentPrice, currency, exchange, sector}. "
        "Rules: \n"
        "- ticker: uppercase symbol only\n"
        "- name: full company name if visible, else empty string\n"
        "- shares: number (decimals OK; null if unreadable)\n"
        "- avgCost: per-share average cost in the position's currency; null if unreadable\n"
        "- currentPrice: current per-share market price; null if unreadable\n"
        "- currency: 'CAD' for TSX/TSXV/Canadian, 'USD' for NASDAQ/NYSE/AMEX. Default 'CAD' if uncertain on a TSX-style ticker.\n"
        "- exchange: 'TSX', 'TSXV', 'NASDAQ', 'NYSE' or '' if unsure\n"
        "- sector: best-guess sector (e.g., 'Technology', 'Financials', 'Energy'); empty string if unsure\n"
        "If a row is a cash/CASH entry, skip it. "
        "Return ONLY a JSON array — example: "
        '[{"ticker":"MSFT","name":"Microsoft","shares":15,"avgCost":380,"currentPrice":428,"currency":"USD","exchange":"NASDAQ","sector":"Technology"}]'
    )

    user_message = UserMessage(
        text=prompt,
        file_contents=[ImageContent(image_base64=b64)],
    )

    try:
        response = await chat.send_message(user_message)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Vision LLM error: {e}")

    text = (response or "").strip()
    # Strip markdown fences if present
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    # Find first '[' and last ']' to be defensive
    first = text.find("[")
    last = text.rfind("]")
    if first >= 0 and last > first:
        text = text[first:last + 1]

    try:
        holdings = json.loads(text)
        if not isinstance(holdings, list):
            raise ValueError("expected array")
        # Coerce numeric fields
        for h in holdings:
            for f in ("shares", "avgCost", "currentPrice"):
                if f in h and h[f] is not None:
                    try:
                        h[f] = float(h[f])
                    except (TypeError, ValueError):
                        h[f] = None
            h.setdefault("name", "")
            h.setdefault("currency", "CAD")
            h.setdefault("exchange", "")
            h.setdefault("sector", "")
        return {"holdings": holdings}
    except Exception as e:
        return {"holdings": [], "error": f"Could not parse vision LLM response: {e}", "raw": response[:1000]}


# ============ Google Auth (single-user identity, no JWT) ============
# REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH

@api_router.get("/auth/google")
async def auth_google(session_id: str):
    """Exchange Emergent session_id → user identity (name, email, picture).
    Single-user local app: we just need the profile data, no DB session needed."""
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")
    async with httpx.AsyncClient(timeout=10.0) as hc:
        try:
            r = await hc.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id},
            )
        except httpx.RequestError as e:
            raise HTTPException(status_code=502, detail=f"Auth network error: {e}")
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session")
        data = r.json()
        return {
            "name": data.get("name"),
            "email": data.get("email"),
            "picture": data.get("picture"),
        }


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
