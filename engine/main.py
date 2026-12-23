from typing import Literal

import numpy as np
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import data
from core import forward_check, validate as run_validate

app = FastAPI(title="VerityQuant Engine")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://localhost:5001"],
                   allow_methods=["*"], allow_headers=["*"])

TICKER_RE = r"^[A-Za-z0-9.^&-]{1,20}$"
RANGES = {"1m": 21, "6m": 126, "1y": 252, "5y": 1260, "max": 10**6}


class ValidateRequest(BaseModel):
    ticker: str = Field(default="^NSEI", pattern=TICKER_RE)
    strategy: Literal["sma_cross", "rsi_reversion", "breakout"] = "sma_cross"
    params: dict[str, float] = {}
    split: float = Field(default=0.7, ge=0.5, le=0.9)
    years: int = Field(default=0, ge=0, le=30)
    cost_bps: float = Field(default=10, ge=0, le=100)
    capital: float = Field(default=100000, ge=1000, le=1e9)


def _prices(ticker):
    try:
        return data.load_prices(ticker)
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        raise HTTPException(502, f"Could not download price data right now: {e}")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/validate")
def validate(req: ValidateRequest):
    df = _prices(req.ticker)
    try:
        result = run_validate(df, req.strategy, req.params, req.split, req.cost_bps, req.capital, req.years)
    except ValueError as e:
        raise HTTPException(400, str(e))
    result["ticker"] = req.ticker
    return result


@app.get("/market")
def market(ticker: str = Query(pattern=TICKER_RE), range: Literal["1m", "6m", "1y", "5y", "max"] = "1y"):
    df = _prices(ticker)
    sub = df.iloc[-RANGES[range]:]
    close = sub["Close"]
    idx = np.unique(np.linspace(0, len(sub) - 1, min(len(sub), 300)).astype(int))
    prev = float(df["Close"].iloc[-2]) if len(df) > 1 else float(close.iloc[-1])
    last = float(df["Close"].iloc[-1])
    return {
        "ticker": ticker,
        "range": range,
        "last": round(last, 2),
        "change": round(last - prev, 2),
        "change_pct": round((last / prev - 1) * 100, 2) if prev else 0.0,
        "high": round(float(close.max()), 2),
        "low": round(float(close.min()), 2),
        "as_of": str(df.index[-1].date()),
        "delayed": True,
        "currency": data.get_currency(ticker),
        "points": [{"d": str(sub.index[i].date()), "c": round(float(close.iloc[i]), 2)} for i in idx],
    }


@app.get("/news")
def news(ticker: str = Query(pattern=TICKER_RE), name: str | None = Query(default=None, max_length=60)):
    return data.get_news(ticker, name)


@app.get("/search")
def search(q: str = Query(min_length=2, max_length=40)):
    return data.search_symbols(q)


class ForwardRequest(BaseModel):
    ticker: str = Field(pattern=TICKER_RE)
    strategy: Literal["sma_cross", "rsi_reversion", "breakout"]
    params: dict[str, float] = {}
    as_of: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    cost_bps: float = Field(default=10, ge=0, le=100)
    capital: float = Field(default=100000, ge=1000, le=1e9)


@app.post("/forward")
def forward(req: ForwardRequest):
    df = _prices(req.ticker)
    try:
        return forward_check(df, req.strategy, req.params, req.as_of, req.cost_bps, req.capital)
    except ValueError as e:
        raise HTTPException(400, str(e))
