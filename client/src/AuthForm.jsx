import { useState } from "react";
import { api, saveSession } from "./api";

export default function AuthForm({ onAuth, onNavigate }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", experienceLevel: "beginner" });
  const [accept, setAccept] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (mode === "register" && !accept) return setError("Please accept the Terms and Privacy Policy.");
    setBusy(true);
    try {
      const body = mode === "login" ? { email: form.email, password: form.password } : { ...form, acceptTerms: accept };
      const data = await api("/auth/" + mode, { method: "POST", body });
      saveSession(data.token, data.user);
      onAuth(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const link = (page, text) => (
    <a href="#" onClick={(e) => { e.preventDefault(); onNavigate(page); }}>{text}</a>
  );

  return (
    <form className="card narrow" onSubmit={submit}>
      <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
      <p className="muted">Test trading ideas on unseen data before risking real money.</p>
      {mode === "register" && (
        <>
          <div className="field"><div className="field-label"><label htmlFor="n">Name</label></div>
            <input id="n" value={form.name} onChange={set("name")} required maxLength={60} /></div>
          <div className="field"><div className="field-label"><label htmlFor="x">Trading experience</label></div>
            <select id="x" value={form.experienceLevel} onChange={set("experienceLevel")}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select></div>
        </>
      )}
      <div className="field"><div className="field-label"><label htmlFor="e">Email</label></div>
        <input id="e" type="email" value={form.email} onChange={set("email")} required /></div>
      <div className="field"><div className="field-label"><label htmlFor="p">Password</label></div>
        <input id="p" type="password" value={form.password} onChange={set("password")}
          minLength={mode === "register" ? 8 : 1} required />
        {mode === "register" && <div className="muted">At least 8 characters.</div>}</div>
      {mode === "register" && (
        <label className="check">
          <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
          <span>I agree to the {link("terms", "Terms of Use")} and {link("privacy", "Privacy Policy")}.</span>
        </label>
      )}
      {error && <p className="error">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? "Please wait..." : mode === "login" ? "Log in" : "Sign up"}</button>
      <p className="muted">
        {mode === "login" ? "New here? " : "Already have an account? "}
        <a href="#" onClick={(e) => { e.preventDefault(); setError(""); setMode(mode === "login" ? "register" : "login"); }}>
          {mode === "login" ? "Create an account" : "Log in"}
        </a>
      </p>
    </form>
  );
}