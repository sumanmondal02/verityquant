export const inr = (n) => (n === null || n === undefined ? "n/a" : "₹" + Math.round(n).toLocaleString("en-IN"));
export const pct = (x, d = 1) => (x === null || x === undefined ? "n/a" : (x * 100).toFixed(d) + "%");
export const fmt = (x) => (x === null || x === undefined ? "n/a" : Number(x).toFixed(2));

export function scoreLabel(s) {
  if (s <= 0) return ["Lost money", "bad"];
  if (s < 0.5) return ["Weak", "bad"];
  if (s < 1) return ["Fair", "good"];
  if (s < 2) return ["Good", "good"];
  return ["Unusually high: double-check", "bad"];
}

export const TIPS = {
  stock: { title: "Stock or index", what: "The market you want to test on. An index like Nifty 50 bundles many companies and moves more smoothly. A single share usually swings more.", note: "Search by name or type any Yahoo Finance symbol. NSE shares end in .NS (INFY.NS), BSE shares in .BO." },
  strategy: { title: "Which idea to test", what: "A trading idea is a simple rule for when to hold a stock and when to stay out. We replay the rule over past prices, day by day, as if you had followed it.", note: "Nothing is bought or sold for real. This is a simulation." },
  fast: { title: "Fast average (days)", what: "The average price over the last few days. It reacts quickly. The idea buys when this line rises above the slow one.", more: "A smoother line, fewer signals, lower costs, but later entries and exits.", less: "A twitchier line with more signals, more costs and more false alarms." },
  slow: { title: "Slow average (days)", what: "The long-term average price. It stands for the bigger trend that the fast line has to cross.", more: "Only big, lasting trends trigger trades. You trade rarely and enter late.", less: "More trades, but the two lines sit close together, so short-lived noise fools the idea.", note: "Must be larger than the fast average. 50 and 200 is a classic pairing." },
  rsiPeriod: { title: "Look-back (days)", what: "The RSI is a 0 to 100 gauge of how hard the price has recently been pushed down or up. This is how many days it looks back.", more: "A calmer gauge that reacts slowly.", less: "A jumpier gauge with more signals." },
  oversold: { title: "Buy when gauge below", what: "The idea buys when the gauge drops below this number, treating the stock as pushed down too far.", more: "Buys sooner and more often, sometimes into falls that continue.", less: "Buys only after harsh drops, so it trades rarely." },
  exitLevel: { title: "Sell when gauge above", what: "The idea sells once the gauge rises above this number, treating the rebound as done.", more: "Holds on for bigger rebounds but can give gains back.", less: "Takes small profits quickly." },
  entry: { title: "Buy on new high of last (days)", what: "Buys when the price closes above its highest close of the last N days, betting that a fresh high means a strong move.", more: "Only major breakouts count, so fewer trades.", less: "More trades, but more false starts." },
  exit: { title: "Sell on new low of last (days)", what: "Sells when the price closes below its lowest close of the last N days.", more: "Gives the price more room, so exits come later.", less: "Exits quickly, but small dips can shake you out." },
  years: { title: "How much history", what: "How far back we test. More history covers more kinds of markets (rallies, crashes, calm periods).", more: "More market types, a more convincing test.", less: "Only recent conditions, which may not repeat." },
  split: { title: "Share of history used for tuning", what: "We split the history in two. The older part is where you choose settings. The newer part is held back as a test, like an exam paper the idea has not studied. It is still past data: nothing here predicts the future.", more: "More data for setting up, but a shorter unseen test, so the verdict is less convincing.", less: "A longer unseen test, but less history behind your settings." },
  cost: { title: "Trading costs", what: "Every buy or sell costs money: brokerage, taxes, and the small gap between the price you see and the price you get. Ignoring costs makes ideas look better than they are.", more: "Frequent traders lose more to costs.", note: "These are rough levels, not your broker's exact charges." },
  capital: { title: "Starting money (pretend)", what: "Only used to show results in rupees. It does not change the verdict.", note: "Nothing is invested for real." },
  finalValue: { title: "What your money would have become", what: "If you had started with your pretend amount at the beginning of the test period and followed the idea, this is roughly where you would end, after costs. The other number is what you would have if you simply held.", note: "Past results do not predict the future." },
  sharpeOut: { title: "Reward for the risk (Sharpe score)", what: "How much return you earned for each unit of bumpiness, measured on the held-back test period. It is the most honest score here.", more: "Higher is better.", note: "Below 0.5 is weak, 0.5 to 1 fair, above 1 good. Above 2 is rare, so double-check. We assume a 0% safe-return rate, which flatters results slightly." },
  drawdown: { title: "Worst drop", what: "The biggest fall from a peak to a later low while following the idea. It shows how much pain you would have had to sit through.", note: "Many people struggle to hold on beyond a 20 to 25% fall." },
  stability: { title: "Steadiness of settings", what: "We also test settings about 20% above and below yours. If those do about as well, your result is dependable.", note: "Near 1 is steady. Below 0.7 suggests a lucky spike, a common sign of overfitting. Above 1 means nearby settings did better." },
  badluck: { title: "Bad-luck case", what: "We shuffle the test-period results in blocks 1,000 times, like replaying the period with different luck. This is the result in the unlucky 5% of replays.", note: "If it is negative, the idea can lose money even when it is not broken." },
  consistency: { title: "Held up on new data", what: "The score on held-back data as a share of the score on tuning data.", note: "Near 100% or more is healthy. Below about 60% suggests the idea was fitted to the past." },
  trades: { title: "Trades and winners", what: "How many times the idea bought during the test period, and how many of those made money after costs.", note: "With fewer than 5 trades, the results are too thin to trust." },
  winRate: { title: "Winning trades", what: "The share of trades that ended in profit. A high win rate does not guarantee profit: a few big losses can outweigh many small wins." },
};
