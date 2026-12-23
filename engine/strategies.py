"""Trading ideas the engine can test. Each returns a 0/1 'should I be holding?' series."""
import numpy as np
import pandas as pd


def sma_cross(df, fast, slow):
    c = df["Close"]
    return (c.rolling(fast).mean() > c.rolling(slow).mean()).astype(int)


def _rsi(close, period):
    d = close.diff()
    up = d.clip(lower=0).ewm(alpha=1 / period, adjust=False, min_periods=period).mean()
    dn = (-d.clip(upper=0)).ewm(alpha=1 / period, adjust=False, min_periods=period).mean()
    rs = up / dn.replace(0, np.nan)
    rsi = 100 - 100 / (1 + rs)
    return rsi.where(~((dn == 0) & up.notna()), 100.0)


def rsi_reversion(df, period, oversold, exit_level):
    r = _rsi(df["Close"], period).to_numpy()
    pos = np.zeros(len(r), dtype=int)
    holding = 0
    for i, v in enumerate(r):
        if np.isnan(v):
            continue
        if holding == 0 and v < oversold:
            holding = 1
        elif holding == 1 and v > exit_level:
            holding = 0
        pos[i] = holding
    return pd.Series(pos, index=df.index)


def breakout(df, entry, exit):
    c = df["Close"]
    upper = c.rolling(entry).max().shift(1).to_numpy()
    lower = c.rolling(exit).min().shift(1).to_numpy()
    cv = c.to_numpy()
    pos = np.zeros(len(cv), dtype=int)
    holding = 0
    for i in range(len(cv)):
        if np.isnan(upper[i]) or np.isnan(lower[i]):
            continue
        if holding == 0 and cv[i] > upper[i]:
            holding = 1
        elif holding == 1 and cv[i] < lower[i]:
            holding = 0
        pos[i] = holding
    return pd.Series(pos, index=df.index)


def _p(key, lo, hi, default):
    return {"key": key, "min": lo, "max": hi, "default": default}


STRATEGIES = {
    "sma_cross": {
        "label": "Trend follower (moving-average crossover)",
        "fn": sma_cross,
        "params": [_p("fast", 2, 100, 20), _p("slow", 5, 300, 50)],
        "valid": lambda p: p["fast"] < p["slow"],
        "rule": "short-term average must be smaller than slow average",
    },
    "rsi_reversion": {
        "label": "Dip buyer (RSI mean reversion)",
        "fn": rsi_reversion,
        "params": [_p("period", 2, 50, 14), _p("oversold", 5, 50, 30), _p("exit_level", 40, 90, 55)],
        "valid": lambda p: p["oversold"] < p["exit_level"],
        "rule": "the buy level must be lower than the sell level",
    },
    "breakout": {
        "label": "Breakout rider (price channel breakout)",
        "fn": breakout,
        "params": [_p("entry", 5, 250, 55), _p("exit", 3, 120, 20)],
        "valid": lambda p: p["exit"] < p["entry"],
        "rule": "the exit window must be shorter than the entry window",
    },
}


def clean_params(strategy, raw):
    """Fill defaults, check ranges, return ints. Raises ValueError with a plain message."""
    spec = STRATEGIES[strategy]
    out = {}
    for meta in spec["params"]:
        v = raw.get(meta["key"], meta["default"])
        if v is None or float(v) != int(float(v)):
            raise ValueError(f"{meta['key']} must be a whole number")
        v = int(float(v))
        if not (meta["min"] <= v <= meta["max"]):
            raise ValueError(f"{meta['key']} must be between {meta['min']} and {meta['max']}")
        out[meta["key"]] = v
    if not spec["valid"](out):
        raise ValueError(spec["rule"][0].upper() + spec["rule"][1:])
    return out


def neighbours(strategy, params):
    """Settings about 20% above and below the user's, used for the stability check."""
    spec = STRATEGIES[strategy]
    metas = spec["params"]
    seen = set()
    for mults in __import__("itertools").product((0.8, 1.0, 1.2), repeat=len(metas)):
        cand = {}
        for meta, m in zip(metas, mults):
            v = int(round(params[meta["key"]] * m))
            cand[meta["key"]] = max(meta["min"], min(meta["max"], v))
        if cand != params and spec["valid"](cand):
            seen.add(tuple(sorted(cand.items())))
    return [dict(t) for t in seen]
