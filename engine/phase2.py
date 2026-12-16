import numpy as np
import pandas as pd
from phase1 import load, sma_cross

def sharpe(net):
    return float(net.mean() / net.std() * np.sqrt(252)) if net.std() > 0 else 0.0

def max_dd(net):
    eq = (1 + net).cumprod()
    return float((eq / eq.cummax() - 1).min())

def grid_search(df, k):
    rows = []
    for f in range(5, 55, 5):
        for s in range(20, 210, 10):
            if f >= s:
                continue
            r = sma_cross(df, f, s)
            rows.append({"fast": f, "slow": s,
                         "is_sharpe": sharpe(r.net.iloc[:k]),
                         "oos_sharpe": sharpe(r.net.iloc[k:])})
    return pd.DataFrame(rows)

def monte_carlo(net, n=1000, block=20, seed=42):
    rng = np.random.default_rng(seed)
    x = net.values
    L = len(x)
    results = []
    for _ in range(n):
        parts, total = [], 0
        while total < L:
            st = rng.integers(0, L - block)
            parts.append(x[st:st + block])
            total += block
        sample = np.concatenate(parts)[:L]
        results.append(np.prod(1 + sample) - 1)
    return float(np.percentile(results, 5)), float(np.median(results))

def decide(is_sh, oos_sh, oos_dd, sens, mc_p5, bh_sh):
    ratio = oos_sh / is_sh if is_sh > 0 else 0
    beats_bh = oos_sh >= bh_sh
    reasons = [f"Out-of-sample Sharpe is {ratio:.0%} of in-sample Sharpe"]
    if not beats_bh:
        reasons.append(f"Out-of-sample Sharpe ({oos_sh:.2f}) is below simply holding the index ({bh_sh:.2f})")
    if oos_sh < 0.5: reasons.append(f"Out-of-sample Sharpe ({oos_sh:.2f}) is below the 0.5 minimum for a DEPLOY")
    if oos_sh <= 0: reasons.append("Out-of-sample Sharpe is not positive")
    if oos_dd < -0.25: reasons.append(f"Out-of-sample drawdown is deep ({oos_dd:.0%})")
    if sens < 0.7: reasons.append(f"Neighbouring parameters perform much worse (ratio {sens:.2f}): fragile")
    if mc_p5 <= 0: reasons.append("Worst 5% of resampled outcomes lose money")
    if oos_sh <= 0 or oos_dd < -0.35 or ratio < 0.3:
        verdict = "REJECT"
    elif ratio >= 0.6 and sens >= 0.7 and mc_p5 > 0 and oos_dd > -0.25 and oos_sh >= 0.5 and beats_bh:
        verdict = "DEPLOY"
    else:
        verdict = "MODIFY"
    return verdict, reasons

if __name__ == "__main__":
    df = load("^NSEI")
    k = int(len(df) * 0.7)
    grid = grid_search(df, k)

    best = grid.loc[grid.is_sharpe.idxmax()]
    f, s = int(best.fast), int(best.slow)
    print(f"Best in-sample parameters: SMA {f}/{s}")
    print(f"  In-sample Sharpe : {best.is_sharpe:.2f}")
    print(f"  Out-of-sample    : {best.oos_sharpe:.2f}")
    print(f"Average OOS Sharpe across all {len(grid)} combinations: {grid.oos_sharpe.mean():.2f}")
    print(f"Correlation (in-sample vs out-of-sample Sharpe): {grid.is_sharpe.corr(grid.oos_sharpe):.2f}")

    mkt_oos = sma_cross(df, f, s).mkt.iloc[k:]
    print(f"Buy & hold Sharpe over the same out-of-sample window: {sharpe(mkt_oos):.2f}")

    nb = grid[(abs(grid.fast - f) <= 5) & (abs(grid.slow - s) <= 10)
              & ~((grid.fast == f) & (grid.slow == s))]
    sens = nb.is_sharpe.mean() / best.is_sharpe

    r = sma_cross(df, f, s)
    oos_net = r.net.iloc[k:]
    p5, med = monte_carlo(oos_net)
    print(f"Monte Carlo (OOS): 5th percentile return {p5:.1%}, median {med:.1%}")

    print(f"Sensitivity ratio (neighbours / best): {sens:.2f}")
    verdict, reasons = decide(best.is_sharpe, sharpe(oos_net), max_dd(oos_net), sens, p5, sharpe(mkt_oos))
    print(f"\nVERDICT: {verdict}")
    for x in reasons:
        print(" -", x)