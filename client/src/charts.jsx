import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { inr } from "./explain";

const AX = { stroke: "#5c6a77", fontSize: 11, tickLine: false, axisLine: false };
const shortDate = (d) => new Date(d).toLocaleDateString("en-IN", { month: "short", year: "2-digit" });

function Tip({ active, payload, label, money }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div style={{ background: "#10161c", border: "1px solid rgba(255,255,255,.13)", borderRadius: 10, padding: "8px 12px", fontSize: 12 }}>
      <div style={{ color: "#8794a1", marginBottom: 4 }}>{new Date(label).toLocaleDateString("en-IN", { dateStyle: "medium" })}</div>
      {payload.map((p) => <div key={p.dataKey} style={{ color: p.color }}>{p.name}: {money ? inr(p.value) : Number(p.value).toLocaleString("en-IN")}</div>)}
    </div>
  );
}

export function PriceChart({ points, up, height = 260 }) {
  const color = up ? "#34d399" : "#ff6b7a";
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={points} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
        <defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.35} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} />
        <XAxis dataKey="d" tickFormatter={shortDate} minTickGap={50} {...AX} />
        <YAxis domain={["auto", "auto"]} width={68} tickFormatter={(v) => Number(v).toLocaleString("en-IN")} {...AX} />
        <Tooltip content={<Tip />} />
        <Area type="monotone" dataKey="c" name="Price" stroke={color} strokeWidth={2} fill="url(#pg)" animationDuration={700} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function EquityChart({ chart, height = 300 }) {
  const all = useMemo(() => chart.dates.map((d, i) => ({ d, s: chart.strategy[i], h: chart.hold[i] })), [chart]);
  const [win, setWin] = useState([0, all.length - 1]);
  const [drag, setDrag] = useState(null);
  useEffect(() => { setWin([0, all.length - 1]); setDrag(null); }, [all]);
  const data = all.slice(win[0], win[1] + 1);
  const zoomed = win[0] !== 0 || win[1] !== all.length - 1;
  const spanDays = (new Date(data[data.length - 1].d) - new Date(data[0].d)) / 864e5;
  const tick = (d) => new Date(d).toLocaleDateString("en-IN", spanDays < 400 ? { day: "numeric", month: "short" } : { month: "short", year: "2-digit" });
  const unseenFrom = chart.split_date > data[0].d ? chart.split_date : data[0].d;
  const showUnseen = chart.split_date <= data[data.length - 1].d;

  function preset(years) {
    const end = all.length - 1;
    const cut = new Date(all[end].d); cut.setFullYear(cut.getFullYear() - years);
    const start = all.findIndex((p) => new Date(p.d) >= cut);
    setWin([Math.max(0, start), end]);
  }
  const label = (e) => (e && e.activeLabel !== undefined ? e.activeLabel : null);
  function finish() {
    if (drag && drag.a && drag.b && drag.a !== drag.b) {
      const i = all.findIndex((p) => p.d === drag.a), j = all.findIndex((p) => p.d === drag.b);
      const [lo, hi] = i < j ? [i, j] : [j, i];
      if (hi - lo >= 3) setWin([lo, hi]);
    }
    setDrag(null);
  }

  return (
    <div>
      <div className="zoombar">
        {[[1, "1Y"], [3, "3Y"], [5, "5Y"]].map(([y, l]) => <button type="button" key={l} className="chip" onClick={() => preset(y)}>{l}</button>)}
        <button type="button" className={"chip" + (!zoomed ? " on" : "")} onClick={() => setWin([0, all.length - 1])}>All</button>
        <span className="hint" style={{ marginLeft: "auto" }}>{zoomed ? "Zoomed in. Tap All to zoom out." : "Drag across the chart to zoom in."}</span>
      </div>
      <div className="zoomable" style={{ marginTop: 8 }}>
        <ResponsiveContainer width="100%" height={height}>
          <LineChart data={data} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}
            onMouseDown={(e) => { const l = label(e); if (l) setDrag({ a: l, b: l }); }}
            onMouseMove={(e) => { const l = label(e); if (drag && l) setDrag({ ...drag, b: l }); }}
            onMouseUp={finish} onMouseLeave={() => setDrag(null)}>
            <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} />
            <XAxis dataKey="d" tickFormatter={tick} minTickGap={50} {...AX} />
            <YAxis width={64} domain={["auto", "auto"]} tickFormatter={(v) => "₹" + (v >= 100000 ? (v / 100000).toFixed(1) + "L" : Math.round(v / 1000) + "k")} {...AX} />
            <Tooltip content={<Tip money />} />
            {showUnseen && <ReferenceArea x1={unseenFrom} x2={data[data.length - 1].d} fill="#9d8cff" fillOpacity={0.08} label={{ value: "Unseen period", position: "insideTopRight", fill: "#9d8cff", fontSize: 11 }} />}
            {drag && drag.a !== drag.b && <ReferenceArea x1={drag.a} x2={drag.b} fill="#1fd18a" fillOpacity={0.18} />}
            <Line type="monotone" dataKey="h" name="Just holding" stroke="#8794a1" strokeWidth={1.6} dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="s" name="This idea" stroke="#1fd18a" strokeWidth={2.4} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function MiniBars({ values, color = "#14b8c4" }) {
  const max = Math.max(1, ...values);
  return <div className="minibars" style={{ "--c": color }}>{values.map((v, i) => <i key={i} style={{ height: Math.max(8, (v / max) * 100) + "%" }} />)}</div>;
}
