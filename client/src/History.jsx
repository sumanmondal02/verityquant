import { Fragment, useEffect, useState } from "react";
import { api } from "./api";
import { nameOf } from "./stocks";
import { fmt, pct } from "./explain";

export default function History() {
  const [runs, setRuns] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);

  useEffect(() => {
    api("/runs").then(setRuns).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!runs) return <p className="muted">Loading...</p>;
  if (runs.length === 0) return <div className="card"><h2>History</h2><p className="muted">No analyses yet. Run one from the Analyze tab.</p></div>;

  const counts = { DEPLOY: 0, MODIFY: 0, REJECT: 0 };
  const byTicker = {};
  runs.forEach((r) => { counts[r.verdict] += 1; byTicker[r.ticker] = (byTicker[r.ticker] || 0) + 1; });
  const [topTicker, topCount] = Object.entries(byTicker).sort((a, b) => b[1] - a[1])[0];
  const recentSame = runs.slice(0, 5).filter((r) => r.ticker === runs[0].ticker).length;

  return (
    <div>
      <div className="stats">
        <div className="tile"><div className="muted">Tests run</div><div className="tile-val">{runs.length}</div></div>
        <div className="tile"><div className="muted">Deploy / Modify / Reject</div><div className="tile-val">{counts.DEPLOY} / {counts.MODIFY} / {counts.REJECT}</div></div>
        <div className="tile"><div className="muted">Most tested</div><div className="tile-val small">{nameOf(topTicker)}</div><div className="muted">{topCount} tests</div></div>
      </div>

      {recentSame >= 3 && (
        <div className="nudge">
          You tested <b>{nameOf(runs[0].ticker)}</b> {recentSame} times in your last 5 analyses. Re-tweaking settings until a result looks good is the main way strategies end up fitted to the past. Change one thing at a time and write down why.
        </div>
      )}

      <div className="card">
        <h2>Your analyses</h2>
        <p className="muted">Click a row for details.</p>
        <table>
          <thead><tr><th>When</th><th>Stock</th><th>Settings</th><th>Unseen Sharpe</th><th>Verdict</th></tr></thead>
          <tbody>
            {runs.map((r) => {
              const o = r.result && r.result.out_of_sample;
              const inn = r.result && r.result.in_sample;
              return (
                <Fragment key={r._id}>
                  <tr className="click" onClick={() => setOpen(open === r._id ? null : r._id)}>
                    <td>{new Date(r.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</td>
                    <td>{nameOf(r.ticker)}</td>
                    <td>{r.params.fast} / {r.params.slow}</td>
                    <td>{o ? fmt(o.sharpe) : "n/a"}</td>
                    <td><span className={"badge " + r.verdict}>{r.verdict}</span></td>
                  </tr>
                  {open === r._id && (
                    <tr className="detail">
                      <td colSpan="5">
                        {o && inn ? (
                          <p>Tuning Sharpe {fmt(inn.sharpe)} · Unseen Sharpe {fmt(o.sharpe)} · Held index {fmt(o.buy_hold_sharpe)} · Worst fall {pct(o.max_drawdown)}</p>
                        ) : <p className="muted">Details not available for this run.</p>}
                        {r.result && r.result.reasons && <ul>{r.result.reasons.map((x, n) => <li key={n}>{x}</li>)}</ul>}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}