import numpy as np
import pandas as pd
import yfinance as yf
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

COST_PER_TRADE = 0.001  # 0.1% placeholder; we'll replace with real Indian charges later

def load(ticker, start="2012-01-01"):
    df = yf.download(ticker, start=start, auto_adjust=True, progress=False)
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)
    return df[["Close"]].dropna()

def sma_cross(df, fast, slow, cost=COST_PER_TRADE):
    d = df.copy()
    d["fast"] = d.Close.rolling(fast).mean()
    d["slow"] = d.Close.rolling(slow).mean()
    d["signal"] = (d.fast > d.slow).astype(int)
    d["position"] = d.signal.shift(1).fillna(0)   # trade the NEXT day: no look-ahead
    d["mkt"] = d.Close.pct_change().fillna(0)
    d["trade"] = d.position.diff().abs().fillna(0)
    d["net"] = d.mkt * d.position - d.trade * cost
    return d

def metrics(net, trades):
    equity = (1 + net).cumprod()
    years = len(net) / 252
    return {
        "Total return %": round((equity.iloc[-1] - 1) * 100, 1),
        "CAGR %": round((equity.iloc[-1] ** (1 / years) - 1) * 100, 1),
        "Sharpe": round(net.mean() / net.std() * np.sqrt(252), 2) if net.std() > 0 else 0,
        "Max drawdown %": round((equity / equity.cummax() - 1).min() * 100, 1),
        "Trades": int(trades.sum()),
    }

if __name__ == "__main__":
    df = load("^NSEI")
    print("Data:", df.index[0].date(), "to", df.index[-1].date(), len(df), "days")

    res = sma_cross(df, fast=20, slow=50)
    split = int(len(res) * 0.7)
    ins, oos = res.iloc[:split], res.iloc[split:]

    print("\nBuy & hold  :", metrics(res.mkt, pd.Series([1])))
    print("In-sample   :", metrics(ins.net, ins.trade))
    print("Out-of-sample:", metrics(oos.net, oos.trade))

    plt.figure(figsize=(10, 5))
    (1 + res.net).cumprod().plot(label="Strategy (after costs)")
    (1 + res.mkt).cumprod().plot(label="Buy & hold")
    plt.axvline(res.index[split], color="red", linestyle="--", label="Out-of-sample starts")
    plt.legend(); plt.title("Nifty 50: SMA 20/50 cross"); plt.savefig("equity.png")
    print("\nSaved chart to engine/equity.png")