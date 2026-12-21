import numpy as np, pandas as pd, json
import data
from fastapi.testclient import TestClient

def fake(n=3500, seed=1):
    rng = np.random.default_rng(seed)
    r = rng.normal(0.0004, 0.011, n)
    idx = pd.bdate_range("2012-01-02", periods=n)
    c = 100*np.exp(np.cumsum(r))
    return pd.DataFrame({"Open": c, "High": c*1.005, "Low": c*0.995, "Close": c, "Volume": 1000}, index=idx)

data.load_prices = lambda t: fake()
import main
c = TestClient(main.app)

for body in [
    {"ticker": "^NSEI", "strategy": "sma_cross", "params": {"fast": 20, "slow": 50}},
    {"ticker": "TCS.NS", "strategy": "rsi_reversion", "params": {"period": 14, "oversold": 30, "exit_level": 55}, "years": 10, "cost_bps": 25, "capital": 500000},
    {"ticker": "TCS.NS", "strategy": "breakout", "params": {"entry": 55, "exit": 20}, "split": 0.8},
]:
    r = c.post("/validate", json=body)
    assert r.status_code == 200, r.text
    j = r.json()
    ch = j["chart"]
    assert ch["split_date"] in ch["dates"], "split date must be a chart point"
    assert len(ch["dates"]) == len(ch["strategy"]) == len(ch["hold"])
    json.dumps(j, allow_nan=False)
    o = j["out_of_sample"]
    print(body["strategy"], j["verdict"], "oosSharpe", o["sharpe"], "trades", o["trades"], "win", o["win_rate"],
          "final", o["final_value"], "hold", o["buy_hold_final_value"], "sens", j["sensitivity"], "nb", j["neighbours_tested"])

bad = c.post("/validate", json={"strategy": "sma_cross", "params": {"fast": 80, "slow": 50}})
print("fast>=slow ->", bad.status_code, bad.json()["detail"])
bad = c.post("/validate", json={"strategy": "rsi_reversion", "params": {"oversold": 60, "exit_level": 50}})
print("bad rsi ->", bad.status_code, bad.json()["detail"])
print("bad ticker ->", c.post("/validate", json={"ticker": "x;drop"}).status_code)
m = c.get("/market", params={"ticker": "^NSEI", "range": "6m"}).json()
print("market", m["last"], m["change_pct"], len(m["points"]), m["delayed"])
xml = """<rss><channel><item><title>Reliance jumps on results - Mint</title><link>http://x/1</link><pubDate>Mon, 14 Dec 2026</pubDate></item></channel></rss>"""
print("rss parse", data.parse_google_rss(xml, 5))
