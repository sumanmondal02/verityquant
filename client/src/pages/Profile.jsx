import { useState } from "react";
import { api, download } from "../api";
import { useAuth } from "../auth";
import { QUESTIONS, completion } from "../questions";
import { Field, Modal, Page } from "../ui";

export default function Profile() {
  const { user, update, logout } = useAuth();
  const [name, setName] = useState(user.name || "");
  const [dob, setDob] = useState(user.dateOfBirth || "");
  const maxDob = new Date(Date.now() - 18 * 365.25 * 864e5).toISOString().slice(0, 10);
  const [prof, setProf] = useState(user.profile || {});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(false);
  const [confirm, setConfirm] = useState("");

  const toggle = (k, v) => { const cur = prof[k] || []; setProf({ ...prof, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] }); };

  async function save(e) {
    e.preventDefault(); setMsg(""); setErr(""); setBusy(true);
    try {
      if (dob && dob > maxDob) throw new Error("You must be 18 or older to use VerityQuant.");
      if (name.trim() !== user.name || dob !== (user.dateOfBirth || "")) update(await api("/me", { method: "PATCH", body: { name, ...(dob ? { dateOfBirth: dob } : {}) } }));
      const clean = Object.fromEntries(Object.entries(prof).filter(([, v]) => (Array.isArray(v) ? v.length : v)));
      update(await api("/me/profile", { method: "PATCH", body: { profile: clean } }));
      setMsg("Saved.");
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  async function remove() {
    try { await api("/me", { method: "DELETE", body: { confirm: "DELETE" } }); logout(); window.location.href = "/"; } catch (x) { setErr(x.message); setDel(false); }
  }

  return (
    <Page className="stack" >
      <form className="stack" onSubmit={save} style={{ maxWidth: 760 }}>
        <div className="card stack">
          <div className="row between"><h3>Account</h3><span className="pill">Profile {completion(prof)}% complete</span></div>
          <div className="two">
            <Field id="email" label="Email"><input id="email" className="input" value={user.email} disabled /></Field>
            <Field id="dob" label="Date of birth" hint="You must be 18 or older."><input id="dob" className="input" type="date" min="1920-01-01" max={maxDob} value={dob} onChange={(e) => setDob(e.target.value)} required /></Field>
          </div>
          <Field id="name" label="Name"><input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} /></Field>
        </div>
        <div className="card stack">
          <div><h3>About you as an investor</h3><p className="muted small">We use this only to explain results in a way that fits you. Change it any time.</p></div>
          {QUESTIONS.map((q) => (
            <Field key={q.key} id={"q-" + q.key} label={q.title}>
              {q.type === "single" ? (
                <select id={"q-" + q.key} className="input" value={prof[q.key] || ""} onChange={(e) => setProf({ ...prof, [q.key]: e.target.value })}>
                  <option value="">Choose one</option>{q.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <div className="chips" id={"q-" + q.key}>{q.options.map((o) => <button type="button" key={o.value} className={"chip" + ((prof[q.key] || []).includes(o.value) ? " on" : "")} onClick={() => toggle(q.key, o.value)}>{o.label}</button>)}</div>
              )}
            </Field>))}
          {err && <p className="err" role="alert">{err}</p>}{msg && <p className="good">{msg}</p>}
          <button className="btn primary" style={{ justifySelf: "start" }} disabled={busy}>{busy ? "Saving..." : "Save changes"}</button>
        </div>
      </form>
      <div className="card stack" style={{ maxWidth: 760 }}>
        <div><h3>Your data</h3><p className="muted small">Download everything we hold about you as an Excel file (opens in Excel, Google Sheets or Numbers), or delete your account. Deleting removes your account and all your tests from our database permanently.</p></div>
        <div className="row" style={{ flexWrap: "wrap" }}>
          <button className="btn ghost" onClick={() => download("/me/export.xlsx", "verityquant-my-data.xlsx").catch((x) => setErr(x.message))}>Download my data (Excel)</button>
          <button className="btn danger" onClick={() => setDel(true)}>Delete my account</button>
        </div>
      </div>
      {del && <Modal onClose={() => setDel(false)}><div className="stack"><h3>Delete your account?</h3><p className="muted">This permanently removes your account and every test. It cannot be undone. Type DELETE to confirm.</p>
        <input className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-label="Type DELETE to confirm" />
        <div className="row"><button className="btn danger" disabled={confirm !== "DELETE"} onClick={remove}>Delete forever</button><button className="btn ghost" onClick={() => setDel(false)}>Cancel</button></div></div></Modal>}
    </Page>
  );
}
