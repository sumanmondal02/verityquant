import re
from functools import lru_cache

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from phase1 import load, sma_cross
from phase2 import sharpe, max_dd, monte_carlo, decide

app = FastAPI(title="VerityQuant Engine")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DISCLAIMER = ("Educational tool, not investment advice. A DEPLOY verdict does not "
              "guarantee future profit. Past performance does not ensure future returns.")

class ValidateRequest(BaseModel):
    ticker: str = Field(default="^NSEI", description="e.g. ^NSEI, RELIANCE.NS")
    fast: int = Field(default=20, ge=2, le=100)
    slow: int = Field(default=50, ge=5, le=300)
    split: float = Field(default=0.7, ge=0.5, le=0.9)

@lru_cache(maxsize=32)
def cached_load(ticker: str):
    return load(ticker)   # cached until the server restarts; we add proper caching later

def neighbours(f, s):
    fs = {max(2, int(round(f * m))) for m in (0.8, 1.0, 1.2)}
    ss = {max(3, int(round(s * m))) for m in (0.8, 1.0, 1.2)}
    return [(a, b) for a in fs for b in ss if a < b and (a, b) != (f, s)]

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/validate")
def validate(req: ValidateRequest):
    if req.fast >= req.slow:
        raise HTTPException(400, "fast must be smaller than slow")
    if not re.fullmatch(r"[A-Za-z0-9.^&-]{1,20}", req.ticker):
        raise HTTPException(400, "Invalid ticker format")

    try:
        df = cached_load(req.ticker)
    except Exception as e:
        raise HTTPException(502, f"Could not download data: {e}")
    if len(df) < 800:
        raise HTTPException(400, "Not enough price history for this ticker")

    k = int(len(df) * req.split)
    r = sma_cross(df, req.fast, req.slow)
    is_net, oos_net = r.net.iloc[:k], r.net.iloc[k:]
    is_sh, oos_sh = sharpe(is_net), sharpe(oos_net)
    bh_sh = sharpe(r.mkt.iloc[k:])

    nb = []
    for a, b in neighbours(req.fast, req.slow):
        nb.append(sharpe(sma_cross(df, a, b).net.iloc[:k]))
    sens = (float(np.mean(nb)) / is_sh) if (is_sh > 0 and nb) else 0.0

    p5, med = monte_carlo(oos_net)
    verdict, reasons = decide(is_sh, oos_sh, max_dd(oos_net), sens, p5, bh_sh)

    return {
        "ticker": req.ticker,
        "params": {"fast": req.fast, "slow": req.slow, "split": req.split},
        "data": {"start": str(df.index[0].date()), "end": str(df.index[-1].date()),
                 "days": int(len(df)), "split_date": str(df.index[k].date())},
        "in_sample": {"sharpe": round(is_sh, 2), "max_drawdown": round(max_dd(is_net), 3)},
        "out_of_sample": {"sharpe": round(oos_sh, 2), "max_drawdown": round(max_dd(oos_net), 3),
                          "buy_hold_sharpe": round(bh_sh, 2)},
        "sensitivity": round(sens, 2),
        "monte_carlo": {"p5_return": round(p5, 3), "median_return": round(med, 3)},
        "verdict": verdict,
        "reasons": reasons,
        "disclaimer": DISCLAIMER,
    }