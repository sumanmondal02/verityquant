"""
The real test: does the verdict catch OVERFIT ideas?

A trader tries many settings and keeps the best-looking one. We copy that, then ask the validator for a verdict,
then check what the idea did over the NEXT months (data nobody had seen).

  --pick all   (default, realistic) the trader optimised on ALL the history they could see, including the part
               the validator later holds back. This is what really happens, and it contaminates the test.
  --pick tune  the trader only used the older 70% to choose. The held-back test is then clean.

Run from engine/ with the venv active:   python eval_overfit.py --quick     (about 2-4 minutes, needs internet)
                                         python eval_overfit.py --pick tune --quick
"""
import argparse
import math
import time

import numpy as np
import pandas as pd
from scipy.stats import spearmanr

import data
from core import run_backtest, sharpe, total_return, validate

TICKERS = ["^NSEI", "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS", "ITC.NS", "LT.NS", "SBIN.NS", "BHARTIARTL.NS"]
GRIDS = {
    "sma_cross": [{"fast": f, "slow": s} for f in (5, 10, 20, 30, 50) for s in (30, 50, 100, 150, 200) if f < s],
    "breakout": [{"entry": e, "exit": x} for e in (20, 40, 55, 80, 120) for x in (10, 20, 30) if x < e],
    "rsi_reversion": [{"period": p, "oversold": o, "exit_level": x} for p in (7, 14, 21) for o in (20, 25, 30, 35) for x in (50, 55, 60, 70)],
}


def wilson(k, n, z=1.96):
    if n == 0:
        return (float("nan"), float("nan"))
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (c - h, c + h)


def collect(tickers, horizon, mc_n, pick, cost_bps=10.0, log=print):
    rows = []
    for t in tickers:
        try:
            df = data.load_prices(t)
        except Exception as e:
            log(f"skip {t}: {e}")
            continue
        for strat, grid in GRIDS.items():
            full = [run_backtest(df, strat, p, cost_bps / 10000.0) for p in grid]   # causal: fair to slice later
            for end in range(1000, len(df) - horizon, horizon):
                k = int(end * 0.7)
                cut = end if pick == "all" else k
                best = int(np.argmax([sharpe(b["net"].iloc[:cut]) for b in full]))
                try:
                    res = validate(df.iloc[:end], strat, grid[best], split=0.7, cost_bps=cost_bps, mc_n=mc_n)
                except ValueError:
                    continue
                fwd = full[best].iloc[end:end + horizon]
                rows.append({"ticker": t, "strategy": strat, "as_of": str(df.index[end - 1].date()), "verdict": res["verdict"],
                             "test_sharpe_then": res["out_of_sample"]["sharpe"], "fwd_return": total_return(fwd["net"]),
                             "fwd_hold": total_return(fwd["mkt"]), "fwd_sharpe": sharpe(fwd["net"])})
        log(f"done {t}: {len(rows)} verdicts so far")
    out = pd.DataFrame(rows)
    if len(out):
        out["excess"] = out["fwd_return"] - out["fwd_hold"]
        out["profitable"] = out["fwd_return"] > 0
        out["beat_hold"] = out["excess"] >= 0
    return out


def report(df, pick):
    print(f"\nTrader picks settings using: {'ALL visible history (realistic)' if pick == 'all' else 'only the older 70% (clean)'}")
    print(f"{'verdict':8} {'n':>5} {'profitable next':>22} {'beat holding':>14} {'avg return':>11} {'avg excess':>11} {'fwd Sharpe':>11}")
    for v in ("DEPLOY", "MODIFY", "REJECT", "ALL"):
        g = df if v == "ALL" else df[df.verdict == v]
        n = len(g)
        if n == 0:
            print(f"{v:8} {0:>5}")
            continue
        lo, hi = wilson(int(g.profitable.sum()), n)
        print(f"{v:8} {n:>5} {g.profitable.mean():>8.0%} ({lo:>4.0%}-{hi:>4.0%}) {g.beat_hold.mean():>13.0%} {g.fwd_return.mean():>11.1%} {g.excess.mean():>11.1%} {g.fwd_sharpe.mean():>11.2f}")
    d = df[df.verdict == "DEPLOY"]
    print(f"\nShare of picks that got DEPLOY: {len(d) / len(df):.1%}")
    if len(df) > 10:
        print(f"Rank correlation, test score at the time vs return that followed: {spearmanr(df.test_sharpe_then, df.fwd_return).statistic:.3f}")
    print("Brackets are 95% ranges. If DEPLOY and REJECT overlap, the verdict is not proven useful. n under 30 is noise.")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--quick", action="store_true")
    ap.add_argument("--pick", choices=["all", "tune"], default="all")
    ap.add_argument("--horizon", type=int, default=126)
    ap.add_argument("--mc", type=int, default=100)
    a = ap.parse_args()
    t0 = time.time()
    res = collect(TICKERS[:3] if a.quick else TICKERS, a.horizon, a.mc, a.pick)
    res.to_csv(f"eval_overfit_{a.pick}.csv", index=False)
    report(res, a.pick)
    print(f"\n{len(res)} verdicts in {time.time() - t0:.0f}s")
