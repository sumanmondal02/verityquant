export const pct = (x) => (x * 100).toFixed(1) + "%";
export const fmt = (x) => Number(x).toFixed(2);

export const TIPS = {
  stock: {
    title: "Stock or index",
    what: "The market you want to test on. An index like Nifty 50 bundles many companies and moves more smoothly; a single share usually swings more.",
    note: "Pick from the list or type any Yahoo Finance symbol. NSE shares end in .NS (INFY.NS), BSE shares in .BO. If you type just INFY, we add .NS for you.",
  },
  fast: {
    title: "Fast average (days)",
    what: "The average price over the last N days. It reacts quickly to moves. The strategy buys when this line rises above the slow one.",
    more: "A smoother line with fewer signals. You trade less, pay lower costs, but enter and exit later.",
    less: "A twitchier line with more signals, more trading costs, and more false alarms in choppy markets.",
  },
  slow: {
    title: "Slow average (days)",
    what: "The long-term average price. It stands for the bigger trend that the fast line has to cross.",
    more: "Only big, lasting trends trigger trades. You trade rarely and enter late.",
    less: "More trades, but both lines sit close together, so short-lived noise fools the strategy.",
    note: "It must be larger than the fast average. 50 and 200 is a classic pairing.",
  },
  split: {
    title: "Share of history used for tuning",
    what: "We split the price history in two. The first part is where you chose your settings. The rest stays unseen, like an exam paper the strategy has not studied.",
    more: "More history for setting up, but a shorter unseen test, so the verdict is less convincing.",
    less: "A longer, more convincing unseen test, but less history behind your settings.",
  },
  sharpeOut: {
    title: "Sharpe ratio (unseen period)",
    what: "Return earned per unit of risk, measured on data the strategy was never tuned on. It is the most honest score here. We assume a 0% risk-free rate, which flatters results slightly.",
    read: "Below 0.5 is weak, 0.5 to 1 is fair, above 1 is good. Above 2 is rare and deserves suspicion.",
  },
  sharpeBH: {
    title: "Sharpe if you just held",
    what: "The same score for simply buying the index or stock and doing nothing over the same unseen period.",
    read: "If the strategy scores lower, holding did better, with no trading costs and no effort.",
  },
  drawdown: {
    title: "Worst fall",
    what: "The biggest drop from a peak to the next low, before recovery.",
    read: "Ask honestly whether you could watch your money fall this far without panic-selling. Many people struggle beyond 20 to 25%.",
  },
  stability: {
    title: "Stability of settings",
    what: "We also test settings about 20% above and below yours and compare their results with yours.",
    read: "Near 1 means nearby settings do as well, so the result is dependable. Below 0.7 suggests a lucky spike, a classic sign of overfitting.",
  },
  badluck: {
    title: "Bad-luck return (worst 5%)",
    what: "We reshuffle the unseen-period returns in blocks 1,000 times, like replaying the period with different luck, then show the unlucky 5% end.",
    read: "If this is negative, the strategy can lose money even when the idea is not broken. It tests luck of ordering, not whether the idea has a real edge.",
  },
  consistency: {
    title: "Unseen vs tuning",
    what: "The unseen-period Sharpe as a share of the tuning-period Sharpe.",
    read: "Near 100% or above is healthy. Below about 60% suggests the strategy was fitted to the past.",
  },
};

export function advise(r, level = "beginner") {
  const o = r.out_of_sample, i = r.in_sample, mc = r.monte_carlo;
  const happening = [];
  const fixes = [];

  if (o.sharpe <= 0) {
    happening.push("On data it had never seen, this strategy lost money after costs. If it can't earn on fresh data, it isn't ready for real money.");
  } else if (i.sharpe > 0 && o.sharpe < 0.6 * i.sharpe) {
    happening.push(`It scored ${fmt(i.sharpe)} on the tuning period but only ${fmt(o.sharpe)} on unseen data. A drop this large is the classic sign of a strategy fitted to the past.`);
  } else {
    happening.push(`Its unseen-period score (${fmt(o.sharpe)}) held up reasonably against the tuning period (${fmt(i.sharpe)}), which is a healthy sign.`);
  }
  if (o.sharpe < o.buy_hold_sharpe) happening.push(`Simply holding would have scored ${fmt(o.buy_hold_sharpe)} over the same period, with no trading costs and no effort.`);
  if (r.sensitivity < 0.7) happening.push("Settings close to yours do noticeably worse, so this result may be a lucky spike rather than something dependable.");
  if (o.max_drawdown < -0.25) happening.push(`At its worst it fell ${pct(o.max_drawdown)} from a peak. Falls this deep make many people quit at the bottom.`);
  if (mc.p5_return <= 0) happening.push("In unlucky-but-plausible replays of the unseen period, it loses money.");

  if (r.params.slow < 100) fixes.push("Try slower averages, for example 50 and 200. Slower settings trade less, which cuts costs and false signals.");
  if (r.sensitivity < 0.7) fixes.push("Prefer settings from the middle of a stable zone over the single best-looking pair.");
  if (o.sharpe < o.buy_hold_sharpe) fixes.push("Test a different stock or index. Trend strategies suit some markets and fail in others.");
  if (o.max_drawdown < -0.25) fixes.push("If you ever trade this, size positions so a fall like that would not hurt you.");
  fixes.push("Change one thing at a time and note why. Each extra variation you try makes a lucky result more likely.");
  if (r.verdict === "DEPLOY") fixes.push("A DEPLOY is a pass on past data only. If you go further, start with paper trading or very small amounts.");
  else if (level === "beginner") fixes.push("New to this? Paper trade or just watch this idea for a few months before putting real money in.");

  return { happening, fixes };
}