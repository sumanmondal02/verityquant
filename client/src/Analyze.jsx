import { useState } from "react";
import { api } from "./api";
import { Tip } from "./InfoTip";
import { STOCKS, QUICK, nameOf, normaliseTicker } from "./stocks";
import { advise, pct, fmt } from "./explain";

const LAST_KEY = "vq_last";
const DEFAULTS = { ticker: "^NSEI", fast: 20, slow: 50, split: 0.7 };

function loadLast() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(LAST_KEY) || "{}") }; }
  catch { return DEFAULTS; }
}
function saveLast(f) {
  try { localStorage.setItem(LAST_KEY, JSON.stringify(f)); } catch { /* storage unavailable */ }
}

const VERDICT_TEXT = {
  DEPLOY: "Passed our checks on past data. This is not a promise of profit.",
  MODIFY: "Some promise, but it needs improvement before risking real money.",
  REJECT: "Failed our checks. We would not put real money behind this version.",
};

function Field({ id, label, tip, children }) {
  return (
    <div className="field">
      <div className="field-label"><label htmlFor={id}>{label}</label>{tip}</div>
      {children}
    </div>
  );
}

export default function Analyze({ user }) {
  const [form, setForm] = useState(loadLast);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    const ticker = normaliseTicker(form.ticker);
    const fast = Number(form.fast), slow = Number(form.slow), split = Number(form.split);
    if (!ticker) return setError("Choose a stock or index to test.");
    if (!Number.isInteger(fast) || !Number.isInteger(slow) || fast < 2 || fast > 100 || slow < 5 || slow > 300 || fast >= slow) {
      return setError("Use whole numbers: fast between 2 and 100, slow up to 300, and fast smaller than slow.");
    }
    const next = { ticker, fast, slow, split };
    setForm(next);
    saveLast(next);
    setBusy(true);
    setResult(null);
    try {
      setResult(await api("/validate", { method: "POST", body: next }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="layout">
      <form className="card side" onSubmit={submit}>
        <h2>Strategy test</h2>
        <p className="muted">
          Moving-average crossover: buys when the fast average rises above the slow one, sells when it drops below.
        </p>

        <Field id="ticker" label="Stock or index" tip={<Tip k="stock" />}>
          <input id="ticker" list="stock-list" value={form.ticker} onChange={set("ticker")}
            placeholder="Type a name or symbol" autoComplete="off" />
          <datalist id="stock-list">
            {STOCKS.map((s) => <option key={s.symbol} value={s.symbol}>{s.name}</option>)}
          </datalist>
          <div className="chips">
            {QUICK.map((s) => (
              <button type="button" key={s} className={"chip" + (form.ticker === s ? " on" : "")}
                onClick={() => setForm({ ...form, ticker: s })}>{nameOf(s)}</button>
            ))}
          </div>
          <div className="muted" style={{ marginTop: 6 }}>{nameOf(normaliseTicker(form.ticker))}</div>
        </Field>

        <div className="row2">
          <Field id="fast" label="Fast average" tip={<Tip k="fast" />}>
            <input id="fast" type="number" min="2" max="100" value={form.fast} onChange={set("fast")} />
          </Field>
          <Field id="slow" label="Slow average" tip={<Tip k="slow" />}>
            <input id="slow" type="number" min="5" max="300" value={form.slow} onChange={set("slow")} />
          </Field>
        </div>

        <Field id="split" label="History used for tuning" tip={<Tip k="split" />}>
          <select id="split" value={form.split} onChange={set("split")}>
            <option value="0.6">60%: longer unseen test</option>
            <option value="0.7">70%: recommended</option>
            <option value="0.8">80%: shorter unseen test</option>
          </select>
        </Field>

        <button className="btn" disabled={busy}>{busy ? "Analysing..." : "Validate strategy"}</button>
        {error && <p className="error">{error}</p>}
      </form>

      <div>
        {busy && (
          <div className="card center">
            <div className="spin" />
            <p>Downloading prices and running 1,000 simulations.</p>
            <p className="muted">The first run for a stock can take up to a minute.</p>
          </div>
        )}
        {!busy && result && <Result r={result} user={user} />}
        {!busy && !result && (
          <div className="card">
            <h2>How VerityQuant works</h2>
            <p className="muted">Backtests often look great because the settings were picked after seeing the data. We check whether the idea still works on data it never saw.</p>
            <ol className="steps">
              <li>Choose a stock and your moving-average settings.</li>
              <li>We test them on a tuning period, then on an unseen period, with trading costs included.</li>
              <li>You get a verdict, the reasons, and what to try next.</li>
            </ol>
            <p className="muted">Tap the <b>i</b> beside any item to learn what it means.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Result({ r, user }) {
  const o = r.out_of_sample, i = r.in_sample, mc = r.monte_carlo;
  const ratio = i.sharpe > 0 ? o.sharpe / i.sharpe : null;
  const { happening, fixes } = advise(r, user && user.experienceLevel);
  const first = user && user.name ? user.name.split(" ")[0] : "";

  const tiles = [
    { k: "sharpeOut", label: "Sharpe, unseen", value: fmt(o.sharpe), good: o.sharpe >= 0.5, sub: "Tuning: " + fmt(i.sharpe) },
    { k: "sharpeBH", label: "Sharpe if just held", value: fmt(o.buy_hold_sharpe), good: o.sharpe >= o.buy_hold_sharpe, sub: "Same unseen period" },
    { k: "drawdown", label: "Worst fall, unseen", value: pct(o.max_drawdown), good: o.max_drawdown > -0.25, sub: "Tuning: " + pct(i.max_drawdown) },
    { k: "stability", label: "Stability of settings", value: fmt(r.sensitivity), good: r.sensitivity >= 0.7, sub: "1.00 is very steady" },
    { k: "badluck", label: "Bad-luck return", value: pct(mc.p5_return), good: mc.p5_return > 0, sub: "Typical: " + pct(mc.median_return) },
    { k: "consistency", label: "Unseen vs tuning", value: ratio === null ? "n/a" : Math.round(ratio * 100) + "%", good: ratio !== null && ratio >= 0.6, sub: "Healthy: 60% or more" },
  ];

  return (
    <div className="card">
      <div className="muted">{nameOf(r.ticker)} ({r.ticker}) · SMA {r.params.fast}/{r.params.slow}</div>
      <div className={"verdict " + r.verdict}>
        <span className={"badge " + r.verdict}>{r.verdict}</span>
        <span>{VERDICT_TEXT[r.verdict]}</span>
      </div>

      <div className="tiles">
        {tiles.map((t) => (
          <div className="tile" key={t.k}>
            <div className="tile-top"><span>{t.label}</span><Tip k={t.k} /></div>
            <div className={"tile-val " + (t.good ? "good" : "bad")}>{t.value}</div>
            <div className="muted">{t.sub}</div>
          </div>
        ))}
      </div>

      <h3>What this means{first ? " for you, " + first : ""}</h3>
      <ul>{happening.map((x, n) => <li key={n}>{x}</li>)}</ul>

      <h3>What could help</h3>
      <ul>{fixes.map((x, n) => <li key={n}>{x}</li>)}</ul>

      <h3>Technical checks</h3>
      <ul className="muted">{r.reasons.map((x, n) => <li key={n}>{x}</li>)}</ul>

      <p className="muted">
        Data: {r.data.start} to {r.data.end}. Tuning period ends {r.data.split_date}; everything after is unseen.
      </p>
      <p className="disclaimer">{r.disclaimer}</p>
    </div>
  );
}