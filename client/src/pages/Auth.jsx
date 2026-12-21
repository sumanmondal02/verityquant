import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiArrowLeft, FiEye, FiEyeOff } from "react-icons/fi";
import { api } from "../api";
import { useAuth } from "../auth";
import { Field, Page } from "../ui";

function Password({ id, value, onChange, minLength, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input id={id} className="input" type={show ? "text" : "password"} value={value} onChange={onChange} required minLength={minLength} autoComplete={autoComplete} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? <FiEyeOff /> : <FiEye />}</button>
    </div>
  );
}

// Back always goes to the landing page (replace, so the browser's back button does not bounce you here again).
function Split({ title, sub, panelTitle, panelSub, children }) {
  const nav = useNavigate();
  return (
    <Page className="authsplit">
      <div className="authleft">
        <div><button className="back" onClick={() => nav("/", { replace: true })}><FiArrowLeft /> Back</button></div>
        <div className="authform">
          <img className="mobilelogo" src="/logo-horizontal.png" alt="VerityQuant" style={{ height: 30, justifySelf: "start" }} />
          <div><h2>{title}</h2><p className="muted" style={{ marginTop: 10, fontSize: "1.05rem" }}>{sub}</p></div>
          {children}
        </div>
      </div>
      <aside className="authright">
        <div className="inner">
          <img src="/logo-full-dark.png" alt="VerityQuant" />
          <h3 style={{ fontFamily: "var(--num)", fontSize: "clamp(1.8rem,3vw,2.6rem)", fontWeight: 600, lineHeight: 1.12 }}>{panelTitle}</h3>
          <p className="muted" style={{ fontSize: "1.05rem" }}>{panelSub}</p>
        </div>
      </aside>
    </Page>
  );
}

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [f, setF] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const d = await api("/auth/login", { method: "POST", body: f });
      login(d.token, d.user);
      nav((loc.state && loc.state.from) || "/app", { replace: true });
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <Split title="Welcome back" sub="Log in to test your next trading idea." panelTitle="Pick up where you left off." panelSub="Your past tests, notes and settings are waiting.">
      <form className="stack" style={{ gap: 18 }} onSubmit={submit}>
        <Field id="email" label="Email"><input id="email" className="input" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></Field>
        <Field id="password" label="Password"><Password id="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? "Logging in..." : "Log in"}</button>
        <p className="muted">New here? <Link to="/register">Create an account</Link></p>
      </form>
    </Split>
  );
}

const DRAFT = "vq_reg_draft";
const readDraft = () => { try { return JSON.parse(sessionStorage.getItem(DRAFT) || "{}"); } catch { return {}; } };

export function Register() {
  const { login } = useAuth();
  const nav = useNavigate();
  const draft = readDraft();
  const [f, setF] = useState({ name: draft.name || "", email: draft.email || "", dateOfBirth: draft.dateOfBirth || "", password: "" });
  const [accept, setAccept] = useState(Boolean(draft.accept));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const maxDob = new Date(Date.now() - 18 * 365.25 * 864e5).toISOString().slice(0, 10);

  // Keep what was typed (never the password) so reading the Terms does not lose it.
  useEffect(() => {
    try { sessionStorage.setItem(DRAFT, JSON.stringify({ name: f.name, email: f.email, dateOfBirth: f.dateOfBirth, accept })); } catch { /* storage unavailable */ }
  }, [f.name, f.email, f.dateOfBirth, accept]);

  async function submit(e) {
    e.preventDefault(); setErr("");
    if (!accept) return setErr("Please accept the Terms and Privacy Policy.");
    if (f.dateOfBirth > maxDob) return setErr("You must be 18 or older to use VerityQuant.");
    setBusy(true);
    try {
      const d = await api("/auth/register", { method: "POST", body: { ...f, acceptTerms: true } });
      try { sessionStorage.removeItem(DRAFT); } catch { /* storage unavailable */ }
      login(d.token, d.user);
      nav("/onboarding", { replace: true });
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  const legal = (page, text) => <Link to={"/legal/" + page} state={{ from: "/register" }}>{text}</Link>;
  return (
    <Split title="Create your account" sub="Test trading ideas on unseen prices before risking real money." panelTitle="Find out if your idea is real, not lucky." panelSub="Create a free account. It takes under a minute, then a few quick questions help us explain results in a way that suits you.">
      <form className="stack" style={{ gap: 18 }} onSubmit={submit}>
        <Field id="name" label="Name"><input id="name" className="input" autoComplete="name" value={f.name} onChange={set("name")} required maxLength={60} /></Field>
        <Field id="dob" label="Date of birth" hint="You must be 18 or older."><input id="dob" className="input" type="date" max={maxDob} min="1920-01-01" value={f.dateOfBirth} onChange={set("dateOfBirth")} required /></Field>
        <Field id="email" label="Email"><input id="email" className="input" type="email" autoComplete="email" value={f.email} onChange={set("email")} required /></Field>
        <Field id="password" label="Password" hint="At least 8 characters."><Password id="password" autoComplete="new-password" minLength={8} value={f.password} onChange={set("password")} /></Field>
        <label className="row" style={{ alignItems: "flex-start", gap: 10 }}>
          <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} style={{ marginTop: 4, width: 18, height: 18 }} />
          <span>I agree to the {legal("terms", "Terms of Use")} and {legal("privacy", "Privacy Policy")}.</span>
        </label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? "Creating..." : "Create account"}</button>
        <p className="muted">Already have an account? <Link to="/login">Log in</Link></p>
      </form>
    </Split>
  );
}
