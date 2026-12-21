"""
Does a verdict actually predict what happens NEXT?

For many past dates ("as-of" dates) we pretend it is that day, run the validator using ONLY data up to that day,
record the verdict, and then look at what the idea really did over the following months (data the validator never saw).
If the validator is useful, DEPLOY ideas should do better afterwards than REJECT ideas.

Run from engine/ with the venv active (needs internet for prices):
    python eval_validator.py --quick        # 3 stocks, about 3 minutes
    python eval_validator.py                # 10 stocks, about 15 to 25 minutes
Writes eval_results.csv and prints a summary table.
"""
import argparse
import sys
import time

import numpy as np
import pandas as pd
from scipy.stats import spearmanr

import data
from core import run_backtest, sharpe, total_return, validate

TICKERS = ["^NSEI", "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS", "ITC.NS", "LT.NS", "SBIN.NS", "BHARTIARTL.NS"]
IDEAS = [
    ("sma_cross", {"fast": 20, "slow": 50}), ("sma_cross", {"fast": 10, "slow": 30}), ("sma_cross", {"fast": 50, "slow": 200}),
    ("rsi_reversion", {"period": 14, "oversold": 30, "exit_level": 55}), ("rsi_reversion", {"period": 14, "oversold": 25, "exit_level": 60}),
    ("breakout", {"entry": 55, "exit": 20}), ("breakout", {"entry": 100, "exit": 30}),
]


def collect(tickers, horizon, mc_n, cost_bps=10.0, min_history=1000, log=print):
    rows = []
    for t in tickers:
        try:
            df = data.load_prices(t)
        except Exception as e:
            log(f"skip {t}: {e}")
            continue
        for strategy, params in IDEAS:
            full = run_backtest(df, strategy, params, cost_bps / 10000.0)  # causal, so slicing it later is fair
            for end in range(min_history, len(df) - horizon, horizon):     # non-overlapping forward windows
                try:
                    res = validate(df.iloc[:end], strategy, params, split=0.7, cost_bps=cost_bps, mc_n=mc_n)
                except ValueError:
                    continue
                fwd = full.iloc[end:end + horizon]
                rows.append({
                    "ticker": t, "strategy": strategy, "params": str(params), "as_of": str(df.index[end - 1].date()),
                    "verdict": res["verdict"], "oos_sharpe_then": res["out_of_sample"]["sharpe"],
                    "fwd_return": total_return(fwd["net"]), "fwd_hold_return": total_return(fwd["mkt"]),
                    "fwd_sharpe": sharpe(fwd["net"]),
                })
        log(f"done {t}: {len(rows)} verdicts so far")
    out = pd.DataFrame(rows)
    if len(out):
        out["excess"] = out["fwd_return"] - out["fwd_hold_return"]
        out["profitable"] = out["fwd_return"] > 0
        out["beat_hold"] = out["excess"] >= 0
    return out


def summarise(df):
    g = df.groupby("verdict").agg(n=("verdict", "size"), pct_profitable=("profitable", "mean"), pct_beat_hold=("beat_hold", "mean"),
                                  avg_fwd_return=("fwd_return", "mean"), avg_hold_return=("fwd_hold_return", "mean"), avg_excess=("excess", "mean"))
    base = df.agg({"profitable": "mean", "beat_hold": "mean", "fwd_return": "mean", "fwd_hold_return": "mean", "excess": "mean"})
    corr = spearmanr(df["oos_sharpe_then"], df["fwd_return"]).statistic if len(df) > 10 else float("nan")
    return g, base, corr


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--quick", action="store_true")
    ap.add_argument("--horizon", type=int, default=126, help="trading days to look ahead (126 is about 6 months)")
    ap.add_argument("--mc", type=int, default=200, help="luck simulations per verdict (lower is faster)")
    a = ap.parse_args()
    t0 = time.time()
    res = collect(TICKERS[:3] if a.quick else TICKERS, a.horizon, a.mc)
    if res.empty:
        sys.exit("No results. Check your internet connection.")
    res.to_csv("eval_results.csv", index=False)
    g, base, corr = summarise(res)
    pd.options.display.float_format = "{:.3f}".format
    print(f"\n{len(res)} verdicts in {time.time() - t0:.0f}s. Looking {a.horizon} trading days ahead each time.\n")
    print(g.to_string())
    print("\nAll ideas together (the base rate to compare against):")
    print(base.to_string())
    print(f"\nRank correlation between the unseen-data score at the time and the return that followed: {corr:.3f}")
    print("\nHow to read it: DEPLOY should beat REJECT on pct_profitable, pct_beat_hold and avg_excess.")
    print("If DEPLOY and REJECT look alike, the verdict is not predictive yet. Small counts (n under 30) are noise.")
