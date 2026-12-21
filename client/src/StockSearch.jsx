import { useEffect, useRef, useState } from "react";
import { FiSearch } from "react-icons/fi";
import { api } from "./api";
import { STOCKS, chipList, nameOf, normaliseTicker, pushRecent } from "./stocks";

export default function StockSearch({ value, onSelect, id = "stock" }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [remote, setRemote] = useState([]);
  const [hi, setHi] = useState(0);
  const [chips, setChips] = useState(chipList);
  const box = useRef(null);

  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setRemote([]); return; }
    const t = setTimeout(() => {
      api("/search?q=" + encodeURIComponent(term)).then((r) => setRemote(Array.isArray(r) ? r : [])).catch(() => setRemote([]));
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const term = q.trim().toLowerCase();
  const local = term ? STOCKS.filter((s) => s.name.toLowerCase().includes(term) || s.symbol.toLowerCase().includes(term)).slice(0, 6) : [];
  const merged = [...local, ...remote.filter((r) => !local.some((l) => l.symbol === r.symbol))].slice(0, 8);
  const up = normaliseTicker(q);
  const typed = /^[A-Z0-9&.^-]{1,20}$/.test(up) && !merged.some((m) => m.symbol.toUpperCase() === up);
  const asSymbol = !typed || merged.length > 0 ? [] : /[.^]/.test(up)
    ? [{ symbol: up, name: "Use symbol " + up, custom: true }]
    : [{ symbol: up, name: "Use " + up + " exactly (US or global)", custom: true }, { symbol: up + ".NS", name: "Use " + up + ".NS (NSE, India)", custom: true }];
  const list = term ? [...merged, ...asSymbol] : chips;

  function choose(s) {
    const stock = { symbol: s.symbol, name: s.custom ? s.symbol : s.name };
    pushRecent(stock); setChips(chipList()); onSelect(stock); setOpen(false); setQ("");
  }
  function onKey(e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, list.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
    else if (e.key === "Enter" && open && list[hi]) { e.preventDefault(); choose(list[hi]); }
    else if (e.key === "Escape") setOpen(false);
  }

  return (
    <div>
      <div className="search" ref={box}>
        <FiSearch className="search-icon" />
        <input id={id} className="input" autoComplete="off" placeholder="Search a company or index" role="combobox" aria-expanded={open}
          value={open ? q : nameOf(value) + (value && nameOf(value) !== value ? "  (" + value + ")" : "")}
          onFocus={() => { setOpen(true); setQ(""); setHi(0); }}
          onChange={(e) => { setQ(e.target.value); setHi(0); setOpen(true); }} onKeyDown={onKey} />
        {open && (
          <div className="drop">
            <div className="head">{term ? "Results" : "Recent and popular"}</div>
            {list.length === 0 && <div className="head">No matches yet. You can search Indian and global stocks, like Infosys or Apple.</div>}
            {list.map((s, i) => (
              <button type="button" key={s.symbol} className={i === hi ? "hi" : ""} onMouseEnter={() => setHi(i)} onClick={() => choose(s)}>
                <span>{s.name}</span><span className="sym">{s.custom ? "" : s.symbol}{s.exchange ? " · " + s.exchange : ""}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="chips" style={{ marginTop: 10 }}>
        {chips.map((s) => (
          <button type="button" key={s.symbol} className={"chip" + (value === s.symbol ? " on" : "")} onClick={() => choose(s)}>{s.name}</button>
        ))}
      </div>
    </div>
  );
}
