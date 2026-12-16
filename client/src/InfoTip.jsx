import { useEffect, useRef, useState } from "react";
import { TIPS } from "./explain";

export default function InfoTip({ title, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <span className="tip" ref={ref}>
      <button type="button" className="tip-btn" aria-label={"What is " + title + "?"}
        aria-expanded={open} onClick={() => setOpen(!open)}>i</button>
      {open && <div className="tip-pop" role="dialog"><strong>{title}</strong>{children}</div>}
    </span>
  );
}

export function Tip({ k }) {
  const t = TIPS[k];
  if (!t) return null;
  return (
    <InfoTip title={t.title}>
      <p>{t.what}</p>
      {t.more && <p><b>Increase it:</b> {t.more}</p>}
      {t.less && <p><b>Decrease it:</b> {t.less}</p>}
      {t.read && <p><b>How to read it:</b> {t.read}</p>}
      {t.note && <p className="tip-note">{t.note}</p>}
    </InfoTip>
  );
}