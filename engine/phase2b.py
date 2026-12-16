import sys
import numpy as np
import pandas as pd
from phase1 import sma_cross
from phase2 import grid_search, sharpe, max_dd, monte_carlo, decide

def fake_prices(seed, n=3667, vol=0.01, edge_scale=0.0):
    rng = np.random.default_rng(seed)
    r = rng.normal(0.0, vol, n)
    if edge_scale > 0:
        shocks = rng.normal(0.0, 0.0002 * edge_scale, n)
        drift = np.zeros(n)
        for t in range(1, n):
            drift[t] = 0.98 * drift[t - 1] + shocks[t]
        r = r + drift
    idx = pd.bdate_range("2012-01-02", periods=n)
    return pd.DataFrame({"Close": 100 * np.exp(np.cumsum(r))}, index=idx)

def one_run(seed, scale):
    df = fake_prices(seed, edge_scale=scale)
    k = int(len(df) * 0.7)
    grid = grid_search(df, k)
    best = grid.loc[grid.is_sharpe.idxmax()]
    f, s = int(best.fast), int(best.slow)
    nb = grid[(abs(grid.fast - f) <= 5) & (abs(grid.slow - s) <= 10)
              & ~((grid.fast == f) & (grid.slow == s))]
    sens = nb.is_sharpe.mean() / best.is_sharpe if best.is_sharpe > 0 else 0
    r = sma_cross(df, f, s)
    oos = r.net.iloc[k:]
    p5, _ = monte_carlo(oos, n=300)
    v, _ = decide(best.is_sharpe, sharpe(oos), max_dd(oos), sens, p5, sharpe(r.mkt.iloc[k:]))
    return v, sharpe(oos)

if __name__ == "__main__":
    N = int(sys.argv[1]) if len(sys.argv) > 1 else 60
    print(f"{'edge size':>10} | {'avg OOS Sharpe':>14} | {'DEPLOY':>7} | {'MODIFY':>7} | {'REJECT':>7}")
    for scale in [0, 0.5, 1, 2, 3, 4]:
        res = [one_run(seed, scale) for seed in range(N)]
        verdicts = [v for v, _ in res]
        oos_avg = np.mean([x for _, x in res])
        pct = lambda name: f"{verdicts.count(name) / N:.0%}"
        print(f"{scale:>10} | {oos_avg:>14.2f} | {pct('DEPLOY'):>7} | {pct('MODIFY'):>7} | {pct('REJECT'):>7}", flush=True)