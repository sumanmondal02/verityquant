export const STOCKS = [
  { name: "Nifty 50", symbol: "^NSEI" }, { name: "Bank Nifty", symbol: "^NSEBANK" }, { name: "BSE Sensex", symbol: "^BSESN" },
  { name: "Reliance Industries", symbol: "RELIANCE.NS" }, { name: "TCS", symbol: "TCS.NS" }, { name: "HDFC Bank", symbol: "HDFCBANK.NS" },
  { name: "Infosys", symbol: "INFY.NS" }, { name: "ICICI Bank", symbol: "ICICIBANK.NS" }, { name: "State Bank of India", symbol: "SBIN.NS" },
  { name: "Bharti Airtel", symbol: "BHARTIARTL.NS" }, { name: "ITC", symbol: "ITC.NS" }, { name: "Larsen & Toubro", symbol: "LT.NS" },
  { name: "Kotak Mahindra Bank", symbol: "KOTAKBANK.NS" }, { name: "Axis Bank", symbol: "AXISBANK.NS" }, { name: "Hindustan Unilever", symbol: "HINDUNILVR.NS" },
  { name: "Bajaj Finance", symbol: "BAJFINANCE.NS" }, { name: "Maruti Suzuki", symbol: "MARUTI.NS" }, { name: "Sun Pharma", symbol: "SUNPHARMA.NS" },
  { name: "Tata Steel", symbol: "TATASTEEL.NS" }, { name: "Wipro", symbol: "WIPRO.NS" }, { name: "Asian Paints", symbol: "ASIANPAINT.NS" },
  { name: "NTPC", symbol: "NTPC.NS" }, { name: "ONGC", symbol: "ONGC.NS" }, { name: "Titan", symbol: "TITAN.NS" }, { name: "HCL Technologies", symbol: "HCLTECH.NS" },
];
export const DEFAULT_TOP = [STOCKS[0], STOCKS[1], STOCKS[3]];

const KEY = "vq_recents";
export function getRecents() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]").filter((s) => s && s.symbol); } catch { return []; }
}
export function pushRecent(stock) {
  const next = [stock, ...getRecents().filter((s) => s.symbol !== stock.symbol)].slice(0, 6);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  return next;
}
export function chipList() {
  const rec = getRecents();
  const fill = DEFAULT_TOP.filter((d) => !rec.some((r) => r.symbol === d.symbol));
  return [...rec, ...fill].slice(0, 6);
}
export function nameOf(sym) {
  const hit = STOCKS.find((s) => s.symbol === sym) || getRecents().find((s) => s.symbol === sym);
  return hit ? hit.name : sym;
}
export const normaliseTicker = (t) => (t || "").trim().toUpperCase();
export const isIndian = (s) => /\.(NS|BO)$/i.test(s || "") || /^\^(NSE|BSE|CNX|NIFTY)/i.test(s || "");
