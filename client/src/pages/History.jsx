import { Fragment, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiClock, FiColumns, FiRepeat, FiSearch, FiTrash2 } from "react-icons/fi";
import { api } from "../api";
import { fmt, inr, pct } from "../explain";
import { nameOf } from "../stocks";
import { STRATEGIES, strategyName } from "../strategies";
import { Modal, Page } from "../ui";

const when = (d) => new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function SincePanel({ d }) {
  if (d.loading) return <p className="muted small">Checking real prices since this test...</p>;
  if (d.error) return <p className="err">{d.error}</p>;
  if (!d.enough) return <p className="muted small">Only {d.days} trading {d.days === 1 ? "day" : "days"} of new prices since this test (data up to {d.as_of}). Too soon to say. Check again in a few weeks.</p>;
  return (
    <div className="nudge" style={{ borderColor: d.beat_hold ? "var(--up)" : "var(--amber)" }}>
      Since this test (data up to {d.as_of}, {d.days} trading days): the idea would have made <b>{pct(d.strategy_return)}</b> ({inr(d.strategy_final)}), while simply holding made <b>{pct(d.hold_return)}</b> ({inr(d.hold_final)}). It {d.beat_hold ? "beat" : "lagged"} holding. Short windows are mostly noise, so use this to learn, not to decide.
    </div>
  );
}

function Compare({ a, b, onClose }) {
  const rows = [
    ["Stock", (r) => r.stockName || nameOf(r.ticker)], ["Idea", (r) => strategyName(r.strategy)],
    ["Settings", (r) => Object.entries(r.params).map(([k, v]) => `${k} ${v}`).join(", ")], ["Verdict", (r) => r.verdict],
    ["Score on unseen data", (r) => fmt(r.result.out_of_sample.sharpe)], ["Score on tuning data", (r) => fmt(r.result.in_sample.sharpe)],
    ["Just holding", (r) => fmt(r.result.out_of_sample.buy_hold_sharpe)], ["Worst drop", (r) => pct(r.result.out_of_sample.max_drawdown)],
    ["End money (unseen period)", (r) => inr(r.result.out_of_sample.final_value)], ["Steadiness", (r) => fmt(r.result.sensitivity)],
  ];
  return (
    <Modal onClose={onClose} wide>
      <div className="stack">
        <h3>Compare two tests</h3>
        <div className="tablewrap"><table><thead><tr><th></th><th>Test A</th><th>Test B</th></tr></thead>
          <tbody>{rows.map(([l, f]) => <tr key={l}><td className="muted">{l}</td><td>{f(a)}</td><td>{f(b)}</td></tr>)}</tbody></table></div>
        <button className="btn ghost" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}

export default function History() {
  const nav = useNavigate();
  const [runs, setRuns] = useState(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [vf, setVf] = useState("ALL");
  const [open, setOpen] = useState(null);
  const [sel, setSel] = useState([]);
  const [cmp, setCmp] = useState(false);
  const [del, setDel] = useState(null);
  const [notes, setNotes] = useState({});
  const [since, setSince] = useState({});

  useEffect(() => { api("/runs").then(setRuns).catch((e) => setErr(e.message)); }, []);

  const shown = useMemo(() => (runs || []).filter((r) => (vf === "ALL" || r.verdict === vf) &&
    ((r.stockName || nameOf(r.ticker)) + r.ticker).toLowerCase().includes(q.trim().toLowerCase())), [runs, q, vf]);

  if (err) return <p className="err">{err}</p>;
  if (!runs) return <div className="stack"><div className="skel" style={{ height: 90 }} /><div className="skel" style={{ height: 240 }} /></div>;
  if (runs.length === 0) return <Page><div className="card stack"><h3>Your testing journal is empty</h3><p className="muted">Every test you run is saved here, so you can see how your thinking improves. <Link to="/app/analyze">Run your first test</Link>.</p></div></Page>;

  const dayAgo = Date.now() - 864e5;
  const recent = {};
  runs.filter((r) => new Date(r.createdAt).getTime() > dayAgo).forEach((r) => { recent[r.ticker] = (recent[r.ticker] || 0) + 1; });
  const [hot, hotN] = Object.entries(recent).sort((a, b) => b[1] - a[1])[0] || [];
  const passed = runs.filter((r) => r.verdict === "DEPLOY").length;
  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id].slice(-2)));

  async function saveNote(r) {
    const text = notes[r._id];
    if (text === undefined || text === r.note) return;
    try { await api("/runs/" + r._id, { method: "PATCH", body: { note: text } }); setRuns((all) => all.map((x) => (x._id === r._id ? { ...x, note: text } : x))); } catch (e) { setErr(e.message); }
  }
  async function remove() {
    try { await api("/runs/" + del._id, { method: "DELETE" }); setRuns((all) => all.filter((x) => x._id !== del._id)); setSel((s) => s.filter((x) => x !== del._id)); } catch (e) { setErr(e.message); }
    setDel(null);
  }
  async function checkSince(r) {
    setSince((s) => ({ ...s, [r._id]: { loading: true } }));
    try { const d = await api("/runs/" + r._id + "/forward", { method: "POST" }); setSince((s) => ({ ...s, [r._id]: d })); }
    catch (e) { setSince((s) => ({ ...s, [r._id]: { error: e.message } })); }
  }
  const rerun = (r) => nav("/app/analyze", { state: { rerun: { stock: { symbol: r.ticker, name: r.stockName || nameOf(r.ticker) }, strategy: r.strategy, params: r.params,
    years: String((r.settings || {}).years || 0), split: String((r.settings || {}).split || 0.7), cost: String((r.settings || {}).cost_bps || 10), capital: String((r.settings || {}).capital || 100000) } } });
  const [a, b] = sel.map((id) => runs.find((r) => r._id === id));

  return (
    <Page className="stack">
      <div className="card tint tint-green"><h3>What your journal shows</h3>
        <p className="muted" style={{ marginTop: 6 }}>{runs.length} {runs.length === 1 ? "test" : "tests"} so far, {passed} passed. Most trading ideas fail, so a long list of rejections means you are testing honestly.</p></div>
      {hotN >= 4 && <div className="nudge">You have tried <b>{hotN}</b> variations on <b>{nameOf(hot)}</b> in the last 24 hours. Each extra variation raises the odds of a lucky-looking result. Pick one setting, then check it on a different stock to see if it holds.</div>}

      <div className="card stack">
        <div className="row" style={{ flexWrap: "wrap" }}>
          <div className="search grow" style={{ minWidth: 200 }}><FiSearch className="search-icon" /><input className="input" placeholder="Search your tests" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search your tests" /></div>
          <div className="chips">{["ALL", "DEPLOY", "MODIFY", "REJECT"].map((v) => <button key={v} className={"chip" + (vf === v ? " on" : "")} onClick={() => setVf(v)}>{v === "ALL" ? "All" : v[0] + v.slice(1).toLowerCase()}</button>)}</div>
          <button className="btn ghost sm" disabled={sel.length !== 2} onClick={() => setCmp(true)}><FiColumns /> Compare ({sel.length}/2)</button>
        </div>
        <div className="tablewrap"><table>
          <thead><tr><th></th><th>When</th><th>Stock</th><th>Idea and settings</th><th>Unseen score</th><th>Verdict</th></tr></thead>
          <tbody>
            {shown.map((r) => { const o = r.result.out_of_sample; return (
              <Fragment key={r._id}>
                <tr className="click" onClick={() => setOpen(open === r._id ? null : r._id)}>
                  <td onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={sel.includes(r._id)} onChange={() => toggle(r._id)} aria-label="Select to compare" /></td>
                  <td>{when(r.createdAt)}</td><td>{r.stockName || nameOf(r.ticker)}</td>
                  <td>{STRATEGIES[r.strategy] ? STRATEGIES[r.strategy].name : r.strategy}<div className="muted small">{Object.entries(r.params).map(([k, v]) => `${k} ${v}`).join(", ")}</div></td>
                  <td className="num">{fmt(o.sharpe)}</td><td><span className={"badge " + r.verdict}>{r.verdict}</span></td>
                </tr>
                {open === r._id && (<tr className="detail"><td colSpan="6"><div className="stack">
                  <div className="row small" style={{ flexWrap: "wrap", gap: 20 }}><span>Money after: <b>{inr(o.final_value)}</b> (holding: {inr(o.buy_hold_final_value)})</span><span>Worst drop: <b>{pct(o.max_drawdown)}</b></span><span>Trades: <b>{o.trades}</b></span></div>
                  <ul className="muted small">{r.result.reasons.map((x, n) => <li key={n}>{x}</li>)}</ul>
                  <textarea className="input" style={{ height: 70, padding: 12, resize: "vertical" }} maxLength={500} placeholder="Why did you try this? What did you learn?" value={notes[r._id] ?? r.note ?? ""} onChange={(e) => setNotes({ ...notes, [r._id]: e.target.value })} onBlur={() => saveNote(r)} aria-label="Your note" />
                  <div className="row" style={{ flexWrap: "wrap" }}>
                    <button className="btn ghost sm" onClick={() => nav("/app/analyze", { state: { runId: r._id } })}>Open full report</button>
                    <button className="btn ghost sm" onClick={() => rerun(r)}><FiRepeat /> Run again with these settings</button>
                    <button className="btn ghost sm" onClick={() => checkSince(r)}><FiClock /> What happened since?</button>
                    <button className="btn danger sm" onClick={() => setDel(r)}><FiTrash2 /> Delete</button>
                  </div>
                  {since[r._id] && <SincePanel d={since[r._id]} />}</div></td></tr>)}
              </Fragment>); })}
          </tbody></table></div>
        {shown.length === 0 && <p className="muted center">No tests match.</p>}
      </div>
      {cmp && a && b && <Compare a={a} b={b} onClose={() => setCmp(false)} />}
      {del && <Modal onClose={() => setDel(null)}><div className="stack"><h3>Delete this test?</h3><p className="muted">This removes it from your history for good.</p><div className="row"><button className="btn danger" onClick={remove}>Delete</button><button className="btn ghost" onClick={() => setDel(null)}>Cancel</button></div></div></Modal>}
    </Page>
  );
}
