import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FiArrowLeft, FiCheck } from "react-icons/fi";
import { api } from "../api";
import { useAuth } from "../auth";
import { QUESTIONS, answered } from "../questions";
import { Logo, Page } from "../ui";

export default function Onboarding() {
  const { user, update } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [ans, setAns] = useState(user.profile || {});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const q = QUESTIONS[step];
  const last = step === QUESTIONS.length - 1;
  const first = (user.name || "").split(" ")[0];

  function pick(v) {
    if (q.type === "single") return setAns({ ...ans, [q.key]: v });
    const cur = ans[q.key] || [];
    setAns({ ...ans, [q.key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
  }
  const selected = (v) => (q.type === "single" ? ans[q.key] === v : (ans[q.key] || []).includes(v));

  async function save(thenGo) {
    setBusy(true); setErr("");
    try {
      const clean = Object.fromEntries(Object.entries(ans).filter(([k]) => QUESTIONS.some((x) => x.key === k && answered(ans, x))));
      if (Object.keys(clean).length) update(await api("/me/profile", { method: "PATCH", body: { profile: clean } }));
      nav(thenGo, { replace: true });
    } catch (x) { setErr(x.message); setBusy(false); }
  }
  const go = (d) => { setDir(d); setStep((s) => s + d); };

  return (
    <Page className="authpage" >
      <div className="authbox" style={{ width: "min(640px, 100%)" }}>
        <div className="row between"><Logo /><button className="back" onClick={() => save("/app")} disabled={busy}>Finish later</button></div>
        <div>
          <div className="row between small muted" style={{ marginBottom: 8 }}><span>{step === 0 ? `Welcome, ${first}. A few quick questions.` : `Question ${step + 1} of ${QUESTIONS.length}`}</span><span>{Math.round(((step + 1) / QUESTIONS.length) * 100)}%</span></div>
          <div className="progress"><motion.i animate={{ width: ((step + 1) / QUESTIONS.length) * 100 + "%" }} transition={{ duration: 0.35 }} /></div>
        </div>
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div key={step} className="card stack" style={{ padding: 26 }} custom={dir}
            initial={{ opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 * dir }} transition={{ duration: 0.25 }}>
            <div><h2 style={{ fontSize: "1.5rem" }}>{q.title}</h2><p className="muted" style={{ marginTop: 6 }}>{q.hint}</p></div>
            <div className="stack" style={{ gap: 10 }} role={q.type === "single" ? "radiogroup" : "group"}>
              {q.options.map((o) => (
                <motion.button type="button" key={o.value} whileTap={{ scale: 0.985 }} className={"opt" + (selected(o.value) ? " on" : "") + (q.type === "multi" ? " multi" : "")}
                  onClick={() => pick(o.value)} role={q.type === "single" ? "radio" : "checkbox"} aria-checked={selected(o.value)}>
                  <span className="mark">{selected(o.value) && <FiCheck size={14} />}</span>
                  <span><strong>{o.label}</strong>{o.desc && <span className="d">{o.desc}</span>}</span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="row between">
          <button className="btn ghost" onClick={() => go(-1)} disabled={step === 0 || busy}><FiArrowLeft /> Back</button>
          <div className="row">
            {!last && <button className="back" onClick={() => go(1)}>Skip</button>}
            {last
              ? <button className="btn primary" onClick={() => save("/app")} disabled={busy}>{busy ? "Saving..." : "Finish"}</button>
              : <button className="btn primary" onClick={() => go(1)}>Next</button>}
          </div>
        </div>
      </div>
    </Page>
  );
}
