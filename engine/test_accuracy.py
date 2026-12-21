"""Correctness tests for the engine. Run from engine/:  python -m pytest -q test_accuracy.py
They use made-up prices, so they need no internet."""
from datetime import datetime, timezone, timedelta
import numpy as np
import pandas as pd
import pytest

import core
import data
from strategies import STRATEGIES

def prices(n=3000, seed=7, drift=0.0004):
    rng = np.random.default_rng(seed)
    c = 100 * np.exp(np.cumsum(rng.normal(drift, 0.012, n)))
    return pd.DataFrame({"Close": c}, index=pd.bdate_range("2012-01-02", periods=n))

PARAMS = {"sma_cross": {"fast": 20, "slow": 50}, "rsi_reversion": {"period": 14, "oversold": 30, "exit_level": 55},
          "breakout": {"entry": 55, "exit": 20}}

@pytest.mark.parametrize("strategy", list(PARAMS))
def test_no_peeking_at_the_future(strategy):
    """Positions up to day N must be identical whether or not later prices exist."""
    full = prices()
    cut = full.iloc[:2000]
    a = core.run_backtest(full, strategy, PARAMS[strategy], 0.001)["pos"].iloc[:2000]
    b = core.run_backtest(cut, strategy, PARAMS[strategy], 0.001)["pos"]
    assert a.equals(b)

def test_cost_and_return_arithmetic(monkeypatch):
    """Always-long idea: first day flat, then holds. Net = market return, minus one entry cost on day 2."""
    monkeypatch.setitem(STRATEGIES, "always", {"fn": lambda df: pd.Series(1, index=df.index)})
    df = prices(50)
    bt = core.run_backtest(df, "always", {}, 0.002)
    mkt = df["Close"].pct_change().fillna(0)
    expected = mkt.copy(); expected.iloc[0] = 0; expected.iloc[1] = mkt.iloc[1] * 0 - 0.002  # day 1: signal not yet acted on
    # position is 0 on day 0 and 1 from day 1, so day 1 earns market return minus the entry cost
    expected.iloc[1] = mkt.iloc[1] - 0.002
    assert np.allclose(bt["net"].to_numpy(), expected.to_numpy())

def test_buy_and_hold_line_matches_the_price_series():
    df = prices()
    res = core.validate(df, "sma_cross", PARAMS["sma_cross"], mc_n=50)
    hold = res["chart"]["hold"]
    assert hold[-1] / hold[0] == pytest.approx(df["Close"].iloc[-1] / df["Close"].iloc[0], rel=1e-3)

def test_final_value_matches_independent_recalculation():
    df = prices()
    res = core.validate(df, "breakout", PARAMS["breakout"], split=0.7, cost_bps=10, capital=100000, mc_n=50)
    k = int(len(df) * 0.7)
    bt = core.run_backtest(df, "breakout", res["params"], 0.001)
    manual = 100000 * float(np.prod(1 + bt["net"].iloc[k:].to_numpy()))
    assert res["out_of_sample"]["final_value"] == pytest.approx(manual, abs=1)

def test_higher_costs_never_help():
    df = prices()
    lo = core.validate(df, "sma_cross", {"fast": 5, "slow": 20}, cost_bps=5, mc_n=50)["out_of_sample"]["final_value"]
    hi = core.validate(df, "sma_cross", {"fast": 5, "slow": 20}, cost_bps=100, mc_n=50)["out_of_sample"]["final_value"]
    assert hi <= lo

def test_forward_check_only_counts_days_after_the_date():
    df = prices()
    as_of = str(df.index[2500].date())
    f = core.forward_check(df, "sma_cross", PARAMS["sma_cross"], as_of)
    assert f["enough"] and f["days"] == 499 and f["from"] > as_of
    assert core.forward_check(df, "sma_cross", PARAMS["sma_cross"], str(df.index[-2].date()))["enough"] is False

# ---- news relevance, using the headlines from a real screenshot of the TCS page ----
NOW = datetime(2026, 12, 17, tzinfo=timezone.utc)
def item(title, days_old=3, src="x"):
    return {"title": title, "url": "http://u/" + title[:8], "source": src, "published": (NOW - timedelta(days=days_old)).isoformat()}

def test_news_drops_unrelated_and_old_items():
    items = [
        item("Indian IT Stocks Gaining Attention as AI Trade Crowding Starts to Crack"),
        item("Can Best Buy (BBY) Stay Reasonable On Future Cash Flow?"),
        item("CORPWATCH: India's IT giants turn captive tech centres into billion-dollar deals"),
        item("From pilot to fleet: Automa 2026 on scaling digital offshore"),
        item("TCS wins large deal from European bank", days_old=2),
        item("Tata Consultancy Services Q2 profit rises", days_old=40),   # too old
    ]
    out = data.filter_news(items, "TCS.NS", "Tata Consultancy Services", now=NOW)
    titles = [o["title"] for o in out]
    assert "Can Best Buy (BBY) Stay Reasonable On Future Cash Flow?" not in titles
    assert all("Automa" not in t for t in titles)
    assert not any("Q2 profit" in t for t in titles)
    assert out[0]["title"].startswith("TCS wins") and out[0]["relevance"] == "direct"
    assert {o["relevance"] for o in out[1:]} <= {"context"}

def test_news_for_global_stock_is_direct_only():
    items = [item("Apple unveils new chip"), item("India's markets rally on RBI move")]
    out = data.filter_news(items, "AAPL", "Apple Inc.", now=NOW)
    assert [o["title"] for o in out] == ["Apple unveils new chip"]

def test_generic_first_words_do_not_match_other_companies():
    items = [item("Tata Motors sales jump in November")]
    assert data.filter_news(items, "TATASTEEL.NS", "Tata Steel Ltd", now=NOW) == [] or \
           all(o["relevance"] == "context" for o in data.filter_news(items, "TATASTEEL.NS", "Tata Steel Ltd", now=NOW))
