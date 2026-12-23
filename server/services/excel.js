const ExcelJS = require("exceljs");

const STRAT = { sma_cross: "Trend follower", rsi_reversion: "Dip buyer", breakout: "Breakout rider" };

function header(ws, cols) {
  ws.columns = cols;
  const row = ws.getRow(1);
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F766E" } };
  ws.views = [{ state: "frozen", ySplit: 1 }];
}

async function buildWorkbook(user, runs) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "VerityQuant";
  wb.created = new Date();

  const p = wb.addWorksheet("Profile");
  header(p, [{ header: "Field", key: "k", width: 26 }, { header: "Value", key: "v", width: 50 }]);
  const prof = user.profile || {};
  const rows = [
    ["Name", user.name], ["Email", user.email],
    ["Date of birth", user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().slice(0, 10) : ""],
    ["Account created", user.createdAt ? new Date(user.createdAt).toISOString() : ""],
    ["Terms accepted on", user.consentAt ? new Date(user.consentAt).toISOString() : ""],
    ["Terms version", user.consentVersion || ""],
    ...Object.entries(prof).map(([k, v]) => ["Profile: " + k, Array.isArray(v) ? v.join(", ") : String(v)]),
  ];
  rows.forEach(([k, v]) => p.addRow({ k, v }));

  const a = wb.addWorksheet("Analyses");
  header(a, [
    { header: "Date", key: "date", width: 20 }, { header: "Stock", key: "stock", width: 22 },
    { header: "Idea tested", key: "strategy", width: 18 }, { header: "Settings", key: "params", width: 28 },
    { header: "Verdict", key: "verdict", width: 10 },
    { header: "Score on tuning data (Sharpe)", key: "isSharpe", width: 18, style: { numFmt: "0.00" } },
    { header: "Score on held-back data (Sharpe)", key: "oosSharpe", width: 18, style: { numFmt: "0.00" } },
    { header: "Score if you just held (Sharpe)", key: "bhSharpe", width: 18, style: { numFmt: "0.00" } },
    { header: "Worst fall on held-back data", key: "dd", width: 16, style: { numFmt: "0.0%" } },
    { header: "Start money (INR)", key: "capital", width: 16, style: { numFmt: "#,##0" } },
    { header: "End money, strategy (INR)", key: "fv", width: 18, style: { numFmt: "#,##0" } },
    { header: "End money, just holding (INR)", key: "bfv", width: 18, style: { numFmt: "#,##0" } },
    { header: "Trades on held-back data", key: "trades", width: 14 },
    { header: "My note", key: "note", width: 40 },
  ]);
  for (const r of runs) {
    const res = r.result || {};
    const o = res.out_of_sample || {};
    const i = res.in_sample || {};
    a.addRow({
      date: new Date(r.createdAt), stock: r.stockName || r.ticker, strategy: STRAT[r.strategy] || r.strategy,
      params: Object.entries(r.params || {}).map(([k, v]) => `${k}=${v}`).join(", "),
      verdict: r.verdict, isSharpe: i.sharpe, oosSharpe: o.sharpe, bhSharpe: o.buy_hold_sharpe,
      dd: o.max_drawdown, capital: (res.settings || {}).capital, fv: o.final_value, bfv: o.buy_hold_final_value,
      trades: o.trades, note: r.note || "",
    });
  }
  a.getColumn("date").numFmt = "dd mmm yyyy hh:mm";

  const h = wb.addWorksheet("How to read");
  header(h, [{ header: "Column", key: "c", width: 34 }, { header: "Meaning", key: "m", width: 90 }]);
  [
    ["Score on tuning data", "How the idea did on the older part of the history, where its settings were chosen."],
    ["Score on held-back data", "How it did on the held-back newer part of the history (still past data). This is the honest test."],
    ["Sharpe", "Return earned per unit of risk. Below 0.5 is weak, 0.5 to 1 fair, above 1 good."],
    ["Worst fall", "The biggest drop from a peak to a later low on the held-back data."],
    ["Verdict", "DEPLOY: passed our checks on past data. MODIFY: some promise, needs work. REJECT: did not hold up."],
    ["Important", "Educational only. Not investment advice. Past results do not predict the future."],
  ].forEach(([c, m]) => h.addRow({ c, m }));

  return wb.xlsx.writeBuffer();
}

module.exports = { buildWorkbook };
