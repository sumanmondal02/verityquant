import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiArrowRight } from "react-icons/fi";
import NewsList from "../NewsList";
import { api } from "../api";
import { useAuth } from "../auth";
import { PriceChart, MiniBars } from "../charts";
import { completion } from "../questions";
import { getRecents, isIndian, nameOf } from "../stocks";
import { strategyName } from "../strategies";
import StockSearch from "../StockSearch";
import { CountUp, Page } from "../ui";
import { fmt } from "../explain";

const SYM = { INR: "₹", USD: "$", EUR: "€", GBP: "£", JPY: "¥" };
const RANGES = [["1m", "1M"], ["6m", "6M"], ["1y", "1Y"], ["5y", "5Y"], ["max", "All"]];
const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };

export default function Dashboard() {
  const { user } = useAuth();
  const [runs, setRuns] = useState(null);
  const [ticker, setTicker] = useState(() => (getRecents()[0] || {}).symbol || "^NSEI");
  const [range, setRange] = useState("1y");
  const [mkt, setMkt] = useState(null);
  const [mErr, setMErr] = useState("");
  const [news, setNews] = useState(null);
  const pct = completion(user.profile);

  useEffect(() => { api("/runs").then(setRuns).catch(() => setRuns([])); }, []);
  useEffect(() => {
    let live = true;
    setMkt(null); setMErr("");
    api(`/market?ticker=${encodeURIComponent(ticker)}&range=${range}`).then((d) => live && setMkt(d)).catch((e) => live && setMErr(e.message));
    return () => { live = false; };
  }, [ticker, range]);
  useEffect(() => {
    let live = true; setNews(null);
    api(`/news?ticker=${encodeURIComponent(ticker)}&name=${encodeURIComponent(nameOf(ticker))}`).then((d) => live && setNews(d)).catch(() => live && setNews([]));
    return () => { live = false; };
  }, [ticker]);

  const list = runs || [];
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d.toDateString(); });
  const perDay = days.map((d) => list.filter((r) => new Date(r.createdAt).toDateString() === d).length);
  const mix = { DEPLOY: 0, MODIFY: 0, REJECT: 0 };
  list.forEach((r) => { mix[r.verdict] += 1; });
  const unique = new Set(list.map((r) => r.ticker));
  const up = mkt ? mkt.change >= 0 : true;
  const cur = mkt ? (mkt.currency ? (SYM[mkt.currency] || mkt.currency + " ") : isIndian(mkt.ticker) ? "₹" : "") : "";

  return (
    <Page className="stack" >
      <div><h2 style={{ fontSize: "1.9rem" }}>{greeting()}, {(user.name || "").split(" ")[0]}</h2><p className="muted">Here is where your testing stands today.</p></div>

      {pct < 100 && (
        <motion.div className="card tint tint-violet row between" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 220 }}><h3>Finish your profile ({pct}%)</h3><p className="muted small" style={{ margin: "4px 0 10px" }}>A few more answers help us explain results the way you prefer.</p><div className="progress"><i style={{ width: pct + "%" }} /></div></div>
          <Link className="btn ghost sm" to="/onboarding">Continue <FiArrowRight /></Link>
        </motion.div>
      )}

      <div className="grid3">
        <div className="card tint tint-teal"><div className="stat-label">Tests run</div><div className="stat-value"><CountUp value={list.length} /></div><div style={{ marginTop: 12 }}><MiniBars values={perDay} color="#14b8c4" /></div><div className="hint">Last 7 days</div></div>
        <div className="card tint tint-violet"><div className="stat-label">Passed / needs work / rejected</div><div className="stat-value num"><span className="good">{mix.DEPLOY}</span> / <span style={{ color: "var(--amber)" }}>{mix.MODIFY}</span> / <span className="bad">{mix.REJECT}</span></div><div style={{ marginTop: 12 }}><MiniBars values={[mix.DEPLOY, mix.MODIFY, mix.REJECT]} color="#9d8cff" /></div><div className="hint">Most ideas fail. That is the point of testing.</div></div>
        <div className="card tint tint-amber"><div className="stat-label">Stocks explored</div><div className="stat-value"><CountUp value={unique.size} /></div><div className="hint" style={{ marginTop: 12 }}>{list.length ? "Latest: " + nameOf(list[0].ticker) : "Run your first test to see this fill up."}</div></div>
      </div>

      <div className="grid2">
        <div className="card stack">
          <div className="row between" style={{ flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 240 }}><StockSearch id="mkt-search" value={ticker} onSelect={(s) => setTicker(s.symbol)} /></div>
            <div className="chips">{RANGES.map(([v, l]) => <button key={v} className={"chip" + (range === v ? " on" : "")} onClick={() => setRange(v)}>{l}</button>)}</div>
          </div>
          {mErr && <p className="err">{mErr}</p>}
          {!mkt && !mErr && <div className="skel" style={{ height: 260 }} />}
          {mkt && (<>
            <div className="row" style={{ alignItems: "baseline", flexWrap: "wrap" }}>
              <span className="num" style={{ fontSize: "2rem", fontWeight: 600 }}>{cur}{mkt.last.toLocaleString("en-IN")}</span>
              <span className={"num " + (up ? "good" : "bad")}>{up ? "+" : ""}{cur}{mkt.change.toLocaleString("en-IN")} ({up ? "+" : ""}{mkt.change_pct}%)</span>
              <span className="pill">{mkt.currency ? mkt.currency + " · " : ""}Delayed data as of {mkt.as_of}</span>
            </div>
            <PriceChart points={mkt.points} up={mkt.points.length < 2 || mkt.points[mkt.points.length - 1].c >= mkt.points[0].c} />
            <div className="row small muted" style={{ gap: 22 }}><span>Range high {cur}{mkt.high.toLocaleString("en-IN")}</span><span>Range low {cur}{mkt.low.toLocaleString("en-IN")}</span></div>
          </>)}
          <Link className="btn primary sm" style={{ justifySelf: "start" }} to="/app/analyze" state={{ stock: { symbol: ticker, name: nameOf(ticker) } }}>Test an idea on {nameOf(ticker)}</Link>
        </div>

        <div className="card news">
          <h3 style={{ marginBottom: 6 }}>News on {nameOf(ticker)}</h3>
          {news === null && <div className="stack"><div className="skel" /><div className="skel" /><div className="skel" /></div>}
          {news && news.length === 0 && <p className="muted small">No recent headlines that name {nameOf(ticker)} in the last 30 days.</p>}
          {news && news.length > 0 && <NewsList items={news} name={nameOf(ticker)} />}
          <p className="hint" style={{ marginTop: 10 }}>Headlines are for context only and are not advice.</p>
        </div>
      </div>

      <div className="card">
        <div className="row between"><h3>Recent tests</h3><Link to="/app/history" className="small">View all</Link></div>
        {runs && list.length === 0 && <p className="muted" style={{ marginTop: 10 }}>No tests yet. <Link to="/app/analyze">Run your first one</Link>. It takes about a minute.</p>}
        {list.length > 0 && (<div className="tablewrap"><table><thead><tr><th>Stock</th><th>Idea</th><th>Test score</th><th>Verdict</th></tr></thead><tbody>
          {list.slice(0, 5).map((r) => (<tr key={r._id}><td>{r.stockName || nameOf(r.ticker)}</td><td>{strategyName(r.strategy)}</td><td className="num">{fmt(r.result.out_of_sample.sharpe)}</td><td><span className={"badge " + r.verdict}>{r.verdict}</span></td></tr>))}
        </tbody></table></div>)}
      </div>
    </Page>
  );
}
