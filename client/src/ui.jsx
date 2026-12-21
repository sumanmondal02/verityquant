import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { animate, motion } from "framer-motion";
import { TIPS } from "./explain";

export function Logo({ to = "/" }) {
  return (
    <Link to={to} className="logo" aria-label="VerityQuant home">
      <img src="/logo-horizontal.png" alt="VerityQuant" />
    </Link>
  );
}

export function Page({ children, className = "" }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }} transition={{ duration: 0.28, ease: "easeOut" }}>
      {children}
    </motion.div>
  );
}

export function Field({ id, label, tip, hint, children }) {
  return (
    <div className="field">
      <div className="field-label"><label htmlFor={id}>{label}</label>{tip}</div>
      {children}
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

export function InfoTip({ title, children, right }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <span className={"tip" + (right ? " tip-right" : "")} ref={ref}>
      <button type="button" className="tip-btn" aria-label={"What is " + title + "?"} aria-expanded={open} onClick={() => setOpen(!open)}>i</button>
      {open && (
        <motion.div className="tip-pop" role="dialog" initial={{ opacity: 0, y: -4, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.15 }}>
          <strong>{title}</strong>{children}
        </motion.div>
      )}
    </span>
  );
}

export function Tip({ k, right }) {
  const t = TIPS[k];
  if (!t) return null;
  return (
    <InfoTip title={t.title} right={right}>
      <p>{t.what}</p>
      {t.more && <p><b>If you increase it:</b> {t.more}</p>}
      {t.less && <p><b>If you decrease it:</b> {t.less}</p>}
      {t.note && <p className="muted">{t.note}</p>}
    </InfoTip>
  );
}

export function CountUp({ value, format = (v) => Math.round(v).toLocaleString("en-IN"), duration = 0.9 }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const c = animate(0, value, { duration, ease: "easeOut", onUpdate: setShown });
    return () => c.stop();
  }, [value, duration]);
  return <>{format(shown)}</>;
}

export function Modal({ children, onClose, wide }) {
  useEffect(() => {
    const esc = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <motion.div className="modal-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div className={"card modal" + (wide ? " wide" : "")} initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} role="dialog" aria-modal="true">
        {children}
      </motion.div>
    </motion.div>
  );
}
