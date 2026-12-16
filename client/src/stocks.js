export const STOCKS = [
  { name: "Nifty 50", symbol: "^NSEI" },
  { name: "Bank Nifty", symbol: "^NSEBANK" },
  { name: "BSE Sensex", symbol: "^BSESN" },
  { name: "Reliance Industries", symbol: "RELIANCE.NS" },
  { name: "TCS", symbol: "TCS.NS" },
  { name: "HDFC Bank", symbol: "HDFCBANK.NS" },
  { name: "Infosys", symbol: "INFY.NS" },
  { name: "ICICI Bank", symbol: "ICICIBANK.NS" },
  { name: "State Bank of India", symbol: "SBIN.NS" },
  { name: "Bharti Airtel", symbol: "BHARTIARTL.NS" },
  { name: "ITC", symbol: "ITC.NS" },
  { name: "Larsen & Toubro", symbol: "LT.NS" },
  { name: "Kotak Mahindra Bank", symbol: "KOTAKBANK.NS" },
  { name: "Axis Bank", symbol: "AXISBANK.NS" },
  { name: "Hindustan Unilever", symbol: "HINDUNILVR.NS" },
  { name: "Bajaj Finance", symbol: "BAJFINANCE.NS" },
  { name: "Maruti Suzuki", symbol: "MARUTI.NS" },
  { name: "Sun Pharma", symbol: "SUNPHARMA.NS" },
  { name: "Tata Steel", symbol: "TATASTEEL.NS" },
  { name: "Wipro", symbol: "WIPRO.NS" },
  { name: "Asian Paints", symbol: "ASIANPAINT.NS" },
  { name: "NTPC", symbol: "NTPC.NS" },
  { name: "ONGC", symbol: "ONGC.NS" },
  { name: "Titan", symbol: "TITAN.NS" },
  { name: "HCL Technologies", symbol: "HCLTECH.NS" },
];

export const QUICK = ["^NSEI", "^NSEBANK", "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS"];

export const nameOf = (sym) => (STOCKS.find((s) => s.symbol === sym) || {}).name || sym;

// "infy" -> "INFY.NS"; symbols that already have a suffix or ^ are left alone
export function normaliseTicker(t) {
  const x = t.trim().toUpperCase();
  return /^[A-Z0-9&-]{1,15}$/.test(x) ? x + ".NS" : x;
}