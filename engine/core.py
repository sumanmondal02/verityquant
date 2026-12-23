"""Backtest + validation maths. Pure functions: no network, easy to test."""
import numpy as np
import pandas as pd

from strategies import STRATEGIES, clean_params, neighbours

DISCLAIMER = ("Educational tool, not investment advice. A DEPLOY verdict does not guarantee "
              "future profit. Past performance does not ensure future returns.")


def _f(x, nd=4):
    try:
        x = float(x)
    except (TypeError, ValueError):
        return None
    return round(x, nd) if np.isfinite(x) else None


def sharpe(net):
    s = net.std()
    return float(net.mean() / s * np.sqrt(252)) if s and s > 0 else 0.0


def max_dd(net):
    eq = (1 + net).cumprod()
    return float((eq / eq.cummax() - 1).min()) if len(eq) else 0.0


def total_return(net):
    return float((1 + net).prod() - 1)


def cagr(net):
    years = len(net) / 252
    g = (1 + net).prod()
    return float(g ** (1 / years) - 1) if years > 0 and g > 0 else -1.0


def run_backtest(df, strategy, params, cost):
    signal = STRATEGIES[strategy]["fn"](df, **params)
    pos = signal.shift(1).fillna(0)  # act on the NEXT day: no peeking at the future
    mkt = df["Close"].pct_change().fillna(0)
    trade = pos.diff().abs().fillna(0)
    net = mkt * pos - trade * cost
    return pd.DataFrame({"mkt": mkt, "pos": pos, "trade": trade, "net": net})


def trade_stats(bt):
    """Count completed/ongoing holdings and how many made money (rough, after costs)."""
    pos = bt["pos"].to_numpy()
    net = bt["net"].to_numpy()
    groups = (pd.Series(pos).diff().fillna(0) != 0).cumsum().to_numpy()
    results = []
    for g in np.unique(groups):
        mask = (groups == g) & (pos == 1)
        if mask.any():
            results.append(float(np.prod(1 + net[mask]) - 1))
    n = len(results)
    wins = sum(1 for r in results if r > 0)
    return n, (wins / n if n else None), float(pos.mean())


def monte_carlo(net, n=1000, block=20, seed=42):
    rng = np.random.default_rng(seed)
    x = net.values
    L = len(x)
    if L <= block + 1:
        r = float(np.prod(1 + x) - 1)
        return r, r
    results = []
    for _ in range(n):
        parts, total = [], 0
        while total < L:
            st = rng.integers(0, L - block)
            parts.append(x[st:st + block])
            total += block
        results.append(np.prod(1 + np.concatenate(parts)[:L]) - 1)
    return float(np.percentile(results, 5)), float(np.median(results))


def decide(is_sh, oos_sh, oos_dd, sens, mc_p5, bh_sh, oos_trades):
    ratio = oos_sh / is_sh if is_sh > 0 else 0
    beats_bh = oos_sh >= bh_sh
    few = oos_trades < 5
    reasons = [f"On held-back data, its score was {ratio:.0%} of its score on the tuning data."]
    if not beats_bh:
        reasons.append(f"On held-back data it did worse than simply holding ({oos_sh:.2f} vs {bh_sh:.2f}).")
    if oos_sh <= 0:
        reasons.append("It lost money on held-back data.")
    elif oos_sh < 0.5:
        reasons.append(f"Its held-back-data score ({oos_sh:.2f}) is below the 0.5 we want before saying DEPLOY.")
    if oos_dd < -0.25:
        reasons.append(f"Its worst fall on held-back data was {oos_dd:.0%}.")
    if sens < 0.7:
        reasons.append(f"Nearby settings do much worse (stability {sens:.2f}), so the result may be luck.")
    if mc_p5 <= 0:
        reasons.append("In unlucky replays of the test period, it loses money.")
    if few:
        reasons.append(f"Only {oos_trades} trades happened on held-back data. That is too few to judge.")
    if oos_sh <= 0 or oos_dd < -0.35 or ratio < 0.3:
        verdict = "REJECT"
    elif (ratio >= 0.6 and sens >= 0.7 and mc_p5 > 0 and oos_dd > -0.25
          and oos_sh >= 0.5 and beats_bh and not few):
        verdict = "DEPLOY"
    else:
        verdict = "MODIFY"
    return verdict, reasons


def _downsample_idx(n, must, target=900):
    idx = set(np.linspace(0, n - 1, min(n, target)).astype(int).tolist())
    idx.update(must)
    return sorted(idx)


def validate(df, strategy, params, split=0.7, cost_bps=10.0, capital=100000.0, years=0, mc_n=1000):
    if strategy not in STRATEGIES:
        raise ValueError("Unknown strategy")
    params = clean_params(strategy, params)
    if years:
        df = df.loc[df.index >= df.index[-1] - pd.DateOffset(years=years)]
    if len(df) < 750:
        raise ValueError("Not enough price history for this stock and time range (need about 3 years).")
    cost = cost_bps / 10000.0
    k = int(len(df) * split)

    bt = run_backtest(df, strategy, params, cost)
    is_net, oos_net = bt["net"].iloc[:k], bt["net"].iloc[k:]
    is_sh, oos_sh = sharpe(is_net), sharpe(oos_net)
    bh_oos = bt["mkt"].iloc[k:]
    bh_sh = sharpe(bh_oos)

    nb = [sharpe(run_backtest(df, strategy, p, cost)["net"].iloc[:k]) for p in neighbours(strategy, params)]
    sens = (float(np.mean(nb)) / is_sh) if (is_sh > 0 and nb) else (1.0 if not nb else 0.0)

    p5, med = monte_carlo(oos_net, n=mc_n)
    n_trades, win_rate, in_market = trade_stats(bt.iloc[k:])
    verdict, reasons = decide(is_sh, oos_sh, max_dd(oos_net), sens, p5, bh_sh, n_trades)

    eq_s = capital * (1 + bt["net"]).cumprod()
    eq_h = capital * (1 + bt["mkt"]).cumprod()
    idx = _downsample_idx(len(df), [k])
    chart = {
        "dates": [str(df.index[i].date()) for i in idx],
        "strategy": [_f(eq_s.iloc[i], 2) for i in idx],
        "hold": [_f(eq_h.iloc[i], 2) for i in idx],
        "split_date": str(df.index[k].date()),
    }
    return {
        "strategy": strategy,
        "params": params,
        "settings": {"split": split, "cost_bps": cost_bps, "capital": capital, "years": years},
        "data": {"start": str(df.index[0].date()), "end": str(df.index[-1].date()),
                 "days": int(len(df)), "split_date": str(df.index[k].date())},
        "in_sample": {"sharpe": _f(is_sh, 2), "max_drawdown": _f(max_dd(is_net), 3),
                      "total_return": _f(total_return(is_net), 3), "cagr": _f(cagr(is_net), 3)},
        "out_of_sample": {
            "sharpe": _f(oos_sh, 2), "max_drawdown": _f(max_dd(oos_net), 3),
            "total_return": _f(total_return(oos_net), 3), "cagr": _f(cagr(oos_net), 3),
            "buy_hold_sharpe": _f(bh_sh, 2), "buy_hold_return": _f(total_return(bh_oos), 3),
            "buy_hold_max_drawdown": _f(max_dd(bh_oos), 3),
            "trades": n_trades, "win_rate": _f(win_rate, 3), "time_in_market": _f(in_market, 3),
            "final_value": _f(capital * (1 + total_return(oos_net)), 0),
            "buy_hold_final_value": _f(capital * (1 + total_return(bh_oos)), 0),
        },
        "sensitivity": _f(sens, 2),
        "neighbours_tested": len(nb),
        "monte_carlo": {"p5_return": _f(p5, 3), "median_return": _f(med, 3)},
        "verdict": verdict,
        "reasons": reasons,
        "chart": chart,
        "disclaimer": DISCLAIMER,
    }


def forward_check(df, strategy, params, as_of, cost_bps=10.0, capital=100000.0):
    """What happened AFTER a past test? Signals only use past data, so running on the full history is fair."""
    params = clean_params(strategy, params)
    bt = run_backtest(df, strategy, params, cost_bps / 10000.0)
    after = bt.loc[bt.index > pd.Timestamp(as_of)]
    if len(after) < 5:
        return {"enough": False, "days": int(len(after))}
    s_ret, h_ret = total_return(after["net"]), total_return(after["mkt"])
    n_tr, win, in_mkt = trade_stats(after)
    return {"enough": True, "days": int(len(after)), "from": str(after.index[0].date()), "to": str(after.index[-1].date()),
            "strategy_return": _f(s_ret, 4), "hold_return": _f(h_ret, 4),
            "strategy_final": _f(capital * (1 + s_ret), 0), "hold_final": _f(capital * (1 + h_ret), 0),
            "max_drawdown": _f(max_dd(after["net"]), 3), "trades": n_tr, "time_in_market": _f(in_mkt, 3),
            "beat_hold": bool(s_ret >= h_ret)}
