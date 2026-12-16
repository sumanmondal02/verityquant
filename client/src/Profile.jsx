import { useState } from "react";
import { api, getToken, saveSession } from "./api";

const GOALS = [
  ["learn", "Learn how strategies work"],
  ["long_term", "Grow long-term wealth"],
  ["short_term", "Short-term trading"],
  ["income", "Regular income"],
];
const RISKS = [
  ["low", "Low: a 10% fall would upset me"],
  ["medium", "Medium: I can sit through a 20% fall"],
  ["high", "High: I accept falls of 30% or more"],
];

export default function Profile({ user, onSaved, onDeleted }) {
  const [form, setForm] = useState({
    name: user.name || "", experienceLevel: user.experienceLevel || "beginner",
    goal: user.goal || "", riskComfort: user.riskComfort || "",
  });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setMsg(""); setError("");
    const body = { name: form.name, experienceLevel: form.experienceLevel };
    if (form.goal) body.goal = form.goal;
    if (form.riskComfort) body.riskComfort = form.riskComfort;
    try {
      const u = await api("/me", { method: "PATCH", body });
      saveSession(getToken(), u);
      onSaved(u);
      setMsg("Saved.");
    } catch (err) { setError(err.message); }
  }

  async function exportData() {
    try {
      const data = await api("/me/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "verityquant-my-data.json"; a.click();
      URL.revokeObjectURL(url);
    } catch (err) { setError(err.message); }
  }

  async function remove() {
    const ok = window.prompt("Type DELETE to permanently delete your account and all your analyses.");
    if (ok !== "DELETE") return;
    try {
      await api("/me", { method: "DELETE", body: { confirm: "DELETE" } });
      onDeleted();
    } catch (err) { setError(err.message); }
  }

  return (
    <div className="legal">
      <form className="card" onSubmit={save}>
        <h2>Profile and settings</h2>
        <p className="muted">Used only to tailor tips and warnings to you. Nothing here is shared or sold.</p>
        <div className="field"><div className="field-label"><label htmlFor="email">Email</label></div>
          <input id="email" value={user.email} disabled /></div>
        <div className="field"><div className="field-label"><label htmlFor="name">Name</label></div>
          <input id="name" value={form.name} onChange={set("name")} required maxLength={60} /></div>
        <div className="field"><div className="field-label"><label htmlFor="lvl">Trading experience</label></div>
          <select id="lvl" value={form.experienceLevel} onChange={set("experienceLevel")}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select></div>
        <div className="field"><div className="field-label"><label htmlFor="goal">Main goal</label></div>
          <select id="goal" value={form.goal} onChange={set("goal")}>
            <option value="">Choose one</option>
            {GOALS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
        <div className="field"><div className="field-label"><label htmlFor="risk">Comfort with losses</label></div>
          <select id="risk" value={form.riskComfort} onChange={set("riskComfort")}>
            <option value="">Choose one</option>
            {RISKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
        <button className="btn inline">Save changes</button>
        {msg && <p className="muted">{msg}</p>}
        {error && <p className="error">{error}</p>}
      </form>

      <div className="card">
        <h3>Your data</h3>
        <p className="muted">Download everything we hold about you, or delete your account and all analyses permanently.</p>
        <button className="btn ghost" onClick={exportData}>Download my data</button>{" "}
        <button className="btn danger" onClick={remove}>Delete my account</button>
      </div>
    </div>
  );
}