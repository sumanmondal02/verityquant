import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import NewsList from "../NewsList";
import { AnimatePresence, motion } from "framer-motion";
import { FiAlertTriangle, FiCheck, FiCheckCircle, FiXCircle, FiCpu } from "react-icons/fi";
import { api } from "../api";
import { useAuth } from "../auth";
import { EquityChart } from "../charts";
import { CAPITALS, COSTS, STRATEGIES, YEARS, defaultParams, strategyName } from "../strategies";
import { fmt, inr, pct, scoreLabel } from "../explain";
import { isIndian, nameOf, pushRecent } from "../stocks";
import StockSearch from "../StockSearch";
import { Field, Page, Tip } from "../ui";

const KEY = "vq_form2";
const BASE = { stock: { symbol: "^NSEI", name: "Nifty 50" }, strategy: "sma_cross", params: defaultParams("sma_cross"), years: "0", split: "0.7", cost: "10", capital: "100000" };
const load = () => { try { return { ...BASE, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return BASE; } };
const STEPS = ["Downloading prices", "Replaying the idea day by day", "Testing on data it has never seen", "Running 1,000 luck simulations", "Writing your explanation"];

function Progress({ step }) {
  return (
    <div className="card stack">
      <h3>Testing your idea</h3>
      <div className="steps">{STEPS.map((s, i) => (
        <div key={s} className={"step " + (i < step ? "done" : i === step ? "on" : "")}>
          <span className="dot">{i < step && <FiCheck size={12} />}</span>{s}
        </div>))}
      </div>
      <p className="hint">The first run for a stock can take up to a minute.</p>
    </div>
  );
}

const VERDICT = {
  DEPLOY: { Icon: FiCheckCircle, title: "Looks solid on past data" },
  MODIFY: { Icon: FiAlertTriangle, title: "Promising, but not ready" },
  REJECT: { Icon: FiXCircle, title: "Not reliable yet" },
};

export function Report({ run, explain, onRetry }) {
  const r = run.result;
  if (!r.chart || !r.out_of_sample || r.out_of_sample.final_value === undefined) {
    return <div className="card stack"><h3>This test is from an older version</h3><p className="muted">It was saved before full reports existed. Run it again from History using "Run again with these settings".</p></div>;
  }
  const o = r.out_of_sample, i = r.in_sample;
  const cap = (r.settings || {}).capital || 100000;
  const [sl, slTone] = scoreLabel(o.sharpe);
  const ratio = i.sharpe > 0 ? o.sharpe / i.sharpe : null;
  const { Icon, title } = VERDICT[run.verdict];
  const c = explain && explain.content;
  const steady = r.sensitivity >= 0.9 ? "Very steady" : r.sensitivity >= 0.7 ? "Fairly steady" : "Fragile: may be luck";
  const tiles = [
    { k: "finalValue", label: `${inr(cap)} would become`, value: inr(o.final_value), sub: `Just holding: ${inr(o.buy_hold_final_value)}`, good: o.final_value >= o.buy_hold_final_value },
    { k: "sharpeOut", label: "Reward for the risk", value: fmt(o.sharpe), sub: `${sl}. Just holding: ${fmt(o.buy_hold_sharpe)}`, good: slTone === "good" },
    { k: "drawdown", label: "Worst drop", value: pct(o.max_drawdown), sub: `${inr(cap)} would have dipped to ${inr(cap * (1 + o.max_drawdown))}`, good: o.max_drawdown > -0.25 },
    { k: "stability", label: "Steadiness of settings", value: fmt(r.sensitivity), sub: steady, good: r.sensitivity >= 0.7 },
    { k: "consistency", label: "Held up on new data", value: ratio === null ? "n/a" : Math.round(ratio * 100) + "%", sub: "Healthy: 60% or more", good: ratio !== null && ratio >= 0.6 },
    { k: "badluck", label: "Bad-luck case", value: pct(r.monte_carlo.p5_return), sub: `Typical replay: ${pct(r.monte_carlo.median_return)}`, good: r.monte_carlo.p5_return > 0 },
    { k: "trades", label: "Trades made", value: String(o.trades), sub: o.win_rate === null ? "No completed trades" : `${Math.round(o.win_rate * 100)}% made money`, good: o.trades >= 5 },
  ];
  return (
    <div className="stack">
      <div className="muted small">{run.stockName || nameOf(run.ticker)} · {strategyName(run.strategy)} · {Object.entries(run.params).map(([k, v]) => `${k} ${v}`).join(", ")}</div>
      {!isIndian(run.ticker) && <p className="hint">Global stock: ₹ amounts are pretend money applied to the stock's percentage moves. Currency changes and foreign trading costs are not modelled.</p>}
      <motion.div className={"verdict " + run.verdict} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 22 }}>
        <div className="ico"><Icon /></div>
        <div><div className="row" style={{ gap: 10 }}><span className={"badge " + run.verdict}>{run.verdict}</span><strong style={{ fontSize: "1.15rem" }}>{title}</strong></div>
          <p style={{ marginTop: 6 }}>{c ? c.headline : <span className="skel" style={{ display: "block", width: 280, height: 16 }} />}</p></div>
      </motion.div>

      <div className="card ai stack">
        <div className="row between"><h3 className="row" style={{ gap: 8 }}><FiCpu /> In plain words</h3>
          {explain && <span className="row" style={{ gap: 8 }}><span className="pill">{explain.source === "ai" ? "AI-written (Gemini) · educational" : "Auto-written · educational"}</span>{explain.source === "rules" && onRetry && <button type="button" className="btn ghost sm" onClick={onRetry}>Try AI again</button>}</span>}</div>
        {!c && <div className="stack"><div className="skel" /><div className="skel" style={{ width: "85%" }} /><div className="skel" style={{ width: "70%" }} /></div>}
        {c && (<>
          <p>{c.summary}</p>
          {c.meaning.length > 0 && <div><h4>What this means for you</h4><ul>{c.meaning.map((x, n) => <li key={n}>{x}</li>)}</ul></div>}
          {c.tryNext.length > 0 && <div><h4>What to try next</h4><ul>{c.tryNext.map((x, n) => <li key={n}>{x}</li>)}</ul></div>}
          {c.newsTakeaway && <div><h4>What the headlines suggest</h4><p>{c.newsTakeaway}</p></div>}
          <p className="hint">{c.caution}</p>
        </>)}
      </div>

      <div className="tiles">
        {tiles.map((t, n) => (
          <motion.div className="tile" key={t.k} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: n * 0.05 }}>
            <div className="tile-top"><span>{t.label}</span><Tip k={t.k} right={n % 3 === 2} /></div>
            <div className={"tile-val " + (t.good ? "good" : "bad")}>{t.value}</div><div className="tile-sub">{t.sub}</div>
          </motion.div>))}
      </div>

      <div className="card">
        <div className="row between" style={{ flexWrap: "wrap", marginBottom: 8 }}><h3>Your money over time</h3><span className="muted small">Shaded: the held-back test period (still past data)</span></div>
        <EquityChart chart={r.chart} />
      </div>

      {explain && explain.news && explain.news.length > 0 && (
        <div className="card news"><h3>Recent headlines</h3>
          <NewsList items={explain.news} name={run.stockName || nameOf(run.ticker)} />
        </div>)}

      <details className="card"><summary>Technical details</summary>
        <ul className="muted" style={{ marginTop: 8 }}>{r.reasons.map((x, n) => <li key={n}>{x}</li>)}</ul>
        <p className="muted small" style={{ marginTop: 10 }}>Data {r.data.start} to {r.data.end}. Settings were tuned up to {r.data.split_date}; everything after is the held-back test. Tuning-period score {fmt(i.sharpe)}, test score {fmt(o.sharpe)}.</p>
      </details>
      <p className="disclaimer muted small">{r.disclaimer}</p>
    </div>
  );
}

export default function Analyze() {
  const { user } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();
  const [f, setF] = useState(load);
  const [run, setRun] = useState(null);
  const [explain, setExplain] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const timer = useRef(null);
  const spec = STRATEGIES[f.strategy];
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));

  useEffect(() => {
    const st = loc.state;
    if (!st) return;
    if (st.stock) setF((s) => ({ ...s, stock: st.stock }));
    if (st.rerun) setF((s) => ({ ...s, ...st.rerun }));
    if (st.runId) {
      api("/runs/" + st.runId).then((r) => { setRun(r); setExplain(r.ai); if (!r.ai) fetchExplain(r); }).catch((e) => setErr(e.message));
    }
    nav(loc.pathname, { replace: true, state: null });
  }, [loc.state]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(f)); } catch { /* storage unavailable */ } }, [f]);

  function fetchExplain(r) {
    api("/explain", { method: "POST", body: { runId: r._id } }).then(setExplain).catch(() => setExplain({ source: "rules", content: { headline: "Result ready.", summary: "We could not write the plain-words explanation this time. The numbers below are still accurate.", meaning: [], tryNext: [], newsTakeaway: "", caution: "Educational only, not investment advice." }, news: [] }));
  }

  function pickStrategy(s) { setF((x) => ({ ...x, strategy: s, params: defaultParams(s) })); }

  async function submit(e) {
    e.preventDefault(); setErr("");
    const params = {};
    for (const p of spec.params) {
      const v = Number(f.params[p.key]);
      if (!Number.isInteger(v) || v < p.min || v > p.max) return setErr(`${p.label} must be a whole number from ${p.min} to ${p.max}.`);
      params[p.key] = v;
    }
    const bad = spec.valid(params);
    if (bad) return setErr(bad);
    pushRecent(f.stock);
    setBusy(true); setRun(null); setExplain(null); setStep(0);
    timer.current = setInterval(() => setStep((s) => Math.min(s + 1, 3)), 4500);
    try {
      const r = await api("/validate", { method: "POST", body: { ticker: f.stock.symbol, stockName: f.stock.name, strategy: f.strategy, params, split: Number(f.split), years: Number(f.years), costBps: Number(f.cost), capital: Number(f.capital) } });
      setStep(4); setRun(r); fetchExplain(r);
    } catch (x) { setErr(x.message); } finally { clearInterval(timer.current); setBusy(false); }
  }
  useEffect(() => () => clearInterval(timer.current), []);

  return (
    <Page className="analyze">
      <form className="card stack formcol" onSubmit={submit}>
        <Field id="stock" label="Stock or index" tip={<Tip k="stock" />}><StockSearch value={f.stock.symbol} onSelect={(s) => set("stock", s)} />{!isIndian(f.stock.symbol) && <div className="hint" style={{ marginTop: 8 }}>Global stock: prices are in its own currency. The ₹ amounts below are pretend money applied to its percentage moves, and cost levels are approximate.</div>}</Field>
        <div className="field"><div className="field-label">Idea to test <Tip k="strategy" /></div>
          <div className="seg" style={{ gridTemplateColumns: "1fr" }}>
            {Object.entries(STRATEGIES).map(([k, s]) => (
              <button type="button" key={k} className={f.strategy === k ? "on" : ""} onClick={() => pickStrategy(k)}><strong className="row" style={{ gap: 8 }}><s.icon /> {s.name}</strong><span>{s.sub}</span></button>))}
          </div></div>
        <AnimatePresence mode="wait">
          <motion.div key={f.strategy} className="two" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            {spec.params.map((p) => (
              <Field key={p.key} id={"p-" + p.key} label={p.label} tip={<Tip k={p.tip} />}>
                <input id={"p-" + p.key} className="input" type="number" min={p.min} max={p.max} value={f.params[p.key]} onChange={(e) => set("params", { ...f.params, [p.key]: e.target.value })} />
              </Field>))}
          </motion.div>
        </AnimatePresence>
        <Field id="years" label="How much history" tip={<Tip k="years" />}><select id="years" className="input" value={f.years} onChange={(e) => set("years", e.target.value)}>{YEARS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Field id="split" label="History used to set up the idea" tip={<Tip k="split" />}><select id="split" className="input" value={f.split} onChange={(e) => set("split", e.target.value)}><option value="0.6">60%: longer test period</option><option value="0.7">70%: recommended</option><option value="0.8">80%: shorter test period</option></select></Field>
        <div className="two">
          <Field id="cost" label="Trading costs" tip={<Tip k="cost" />}><select id="cost" className="input" value={f.cost} onChange={(e) => set("cost", e.target.value)}>{COSTS.map(([v, l]) => <option key={v} value={v}>{l.split(" (")[0]}</option>)}</select></Field>
          <Field id="cap" label="Starting money" tip={<Tip k="capital" right />}><select id="cap" className="input" value={f.capital} onChange={(e) => set("capital", e.target.value)}>{CAPITALS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        </div>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? "Analysing..." : "Test this idea"}</button>
        <p className="hint">Simulation only. No real trades are made.</p>
      </form>

      <div>
        {busy && <Progress step={step} />}
        {!busy && run && <Report run={run} explain={explain} onRetry={() => { setExplain(null); fetchExplain(run); }} />}
        {!busy && !run && (
          <div className="card stack">
            <h3>Your result will appear here</h3>
            <p className="muted">Pick a stock and an idea, then press <b>Test this idea</b>. You will get a verdict, a chart of your pretend money, and an explanation in plain words{user && user.profile && user.profile.explainStyle === "detailed" ? ", with the numbers behind it" : ""}.</p>
            <p className="muted small">Not sure where to start? Try the Trend follower on Nifty 50 with the default settings. Then compare it with a Breakout rider. <Link to="/app/history">Your past tests</Link> are saved automatically.</p>
          </div>)}
      </div>
    </Page>
  );
}
