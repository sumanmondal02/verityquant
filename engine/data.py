"""Prices (cached on disk), symbol search and news. All network access lives here."""
import os
import re
import time
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import quote

import pandas as pd
import requests
import yfinance as yf
from defusedxml import ElementTree as ET

CACHE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data_cache")
TTL_SECONDS = 6 * 3600
os.makedirs(CACHE_DIR, exist_ok=True)


def _cache_path(ticker):
    return os.path.join(CACHE_DIR, re.sub(r"[^A-Za-z0-9_.-]", "_", ticker) + ".parquet")


def load_prices(ticker):
    """Daily adjusted prices since 2005, cached for 6 hours."""
    path = _cache_path(ticker)
    if os.path.exists(path) and time.time() - os.path.getmtime(path) < TTL_SECONDS:
        try:
            return pd.read_parquet(path)
        except Exception:
            pass
    df = yf.download(ticker, start="2005-01-01", auto_adjust=True, progress=False)
    if df is None or df.empty:
        raise ValueError(f"No price data found for '{ticker}'. Check the symbol (NSE shares end in .NS).")
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)
    if "Close" not in df.columns:
        raise ValueError(f"No price data found for '{ticker}'.")
    df.index = pd.DatetimeIndex(df.index).tz_localize(None)
    df = df[[c for c in ("Open", "High", "Low", "Close", "Volume") if c in df.columns]]
    df = df.dropna(subset=["Close"])
    df.to_parquet(path)
    return df


INDIAN_INDEX_PREFIXES = ("^NSE", "^BSE", "^CNX", "^NIFTY")
INDEX_ALIASES = {"^NSEI": {"nifty", "nifty 50"}, "^NSEBANK": {"bank nifty", "nifty bank"}, "^BSESN": {"sensex"}}
GENERIC_FIRST_WORDS = {"tata", "state", "hindustan", "bajaj", "bharti", "asian", "national", "indian", "bank",
                       "mahindra", "india", "sun", "power", "the", "group", "united", "new", "first"}
INDIA_CONTEXT = ("india", "indian", "nifty", "sensex", "nse", "bse", "rbi", "sebi", "rupee", "dalal street")


def is_indian(symbol):
    return symbol.endswith((".NS", ".BO")) or symbol.upper().startswith(INDIAN_INDEX_PREFIXES)


_CURRENCY = {}


def get_currency(symbol):
    if symbol in _CURRENCY:
        return _CURRENCY[symbol]
    cur = None
    try:
        cur = yf.Ticker(symbol).fast_info["currency"]
    except Exception:
        pass
    cur = cur or ("INR" if is_indian(symbol) else None)
    _CURRENCY[symbol] = cur
    return cur


def search_symbols(q, limit=8):
    """Companies, ETFs and indices from any exchange. Indian listings are tagged so the UI can label the rest."""
    out = []
    try:
        res = yf.Search(q, max_results=limit * 2, news_count=0)
        for item in getattr(res, "quotes", []) or []:
            sym = item.get("symbol", "")
            qt = item.get("quoteType") or ""
            if not sym or (qt and qt not in ("EQUITY", "ETF", "INDEX")):
                continue
            out.append({"symbol": sym,
                        "name": item.get("shortname") or item.get("longname") or sym,
                        "exchange": item.get("exchDisp") or item.get("exchange") or "",
                        "region": "IN" if is_indian(sym) else "GLOBAL"})
    except Exception:
        pass
    return out[:limit]


def _aliases(ticker, name):
    base = re.sub(r"\.(NS|BO)$", "", ticker.lstrip("^"), flags=re.I)
    out = set(INDEX_ALIASES.get(ticker.upper(), set()))
    if name and name.strip().lower() != ticker.lower():
        clean = re.sub(r"\b(ltd|limited|inc|corp|corporation|plc|co)\b\.?", "", name, flags=re.I).strip(" ,.")
        if len(clean) >= 3:
            out.add(clean.lower())
            first = clean.split()[0].lower()
            if len(first) >= 4 and first not in GENERIC_FIRST_WORDS:
                out.add(first)
    if len(base) >= 3 and base.upper() not in {"NSEI", "NSEBANK", "BSESN"} and not ticker.startswith("^"):
        out.add(base.lower())
    return out


def _parse_dt(value):
    if value in (None, ""):
        return None
    try:
        if isinstance(value, (int, float)) or str(value).isdigit():
            return datetime.fromtimestamp(float(value), tz=timezone.utc)
        text = str(value)
        try:
            dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
        except ValueError:
            dt = parsedate_to_datetime(text)
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except Exception:
        return None


def filter_news(items, ticker, name=None, now=None, limit=6, max_age_days=30):
    """Keep recent headlines. 'direct' = names the company/index. 'context' = Indian-market news (Indian tickers only)."""
    now = now or datetime.now(timezone.utc)
    aliases = _aliases(ticker, name)
    patterns = [re.compile(r"\b" + re.escape(a) + r"\b", re.I) for a in aliases]
    direct, context, seen = [], [], set()
    for it in items:
        title = (it.get("title") or "").strip()
        if not title or title.lower() in seen:
            continue
        seen.add(title.lower())
        dt = _parse_dt(it.get("published"))
        if dt and now - dt > timedelta(days=max_age_days):
            continue
        text = title + " " + (it.get("summary") or "")
        rec = {"title": title, "url": it.get("url"), "source": it.get("source", ""),
               "published": dt.isoformat() if dt else "", "_t": dt or datetime.min.replace(tzinfo=timezone.utc)}
        if any(p.search(text) for p in patterns):
            rec["relevance"] = "direct"; direct.append(rec)
        elif is_indian(ticker) and any(w in text.lower() for w in INDIA_CONTEXT):
            rec["relevance"] = "context"; context.append(rec)
    direct.sort(key=lambda r: r["_t"], reverse=True)
    context.sort(key=lambda r: r["_t"], reverse=True)
    picked = direct[:limit] + context[:max(0, min(2, limit - len(direct)))]
    for r in picked:
        r.pop("_t")
    return picked


def _yf_news(ticker):
    items = []
    try:
        for n in (yf.Ticker(ticker).news or []):
            c = n.get("content") or n
            url = ((c.get("canonicalUrl") or {}).get("url")
                   or (c.get("clickThroughUrl") or {}).get("url") or c.get("link"))
            items.append({"title": c.get("title"), "url": url, "summary": c.get("summary") or "",
                          "source": (c.get("provider") or {}).get("displayName") or c.get("publisher") or "",
                          "published": c.get("pubDate") or c.get("providerPublishTime") or ""})
    except Exception:
        pass
    return [i for i in items if i["title"] and i["url"]]


def parse_google_rss(xml_text, limit=30):
    items = []
    try:
        root = ET.fromstring(xml_text)
        for it in root.iter("item"):
            title = (it.findtext("title") or "").strip()
            link = (it.findtext("link") or "").strip()
            when = (it.findtext("pubDate") or "").strip()
            source = (it.findtext("source") or "").strip()
            if " - " in title and not source:
                title, source = title.rsplit(" - ", 1)
            if title and link:
                items.append({"title": title, "url": link, "source": source, "published": when})
            if len(items) >= limit:
                break
    except Exception:
        pass
    return items


def get_news(ticker, name=None, limit=6):
    items = _yf_news(ticker)
    label = name or ticker.replace(".NS", "").replace(".BO", "").lstrip("^")
    q = quote(f'"{label}" (stock OR shares OR results) when:30d' if not ticker.startswith("^") else f'"{label}" market when:30d')
    try:
        r = requests.get(f"https://news.google.com/rss/search?q={q}&hl=en-IN&gl=IN&ceid=IN:en",
                         timeout=8, headers={"User-Agent": "Mozilla/5.0"})
        if r.ok:
            items += parse_google_rss(r.text)
    except Exception:
        pass
    return filter_news(items, ticker, name, limit=limit)
