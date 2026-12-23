// Plain-language explanation built from fixed rules. Used when no AI key is set or the daily AI limit is reached.
const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
const pct = (x) => (x * 100).toFixed(0) + "%";

function rulesExplain(run, user) {
  const r = run.result;
  const o = r.out_of_sample, i = r.in_sample;
  const p = (user && user.profile) || {};
  const cap = (r.settings && r.settings.capital) || 100000;
  const dd = o.max_drawdown;
  const headline = {
    DEPLOY: "This idea held up on data it had never seen.",
    MODIFY: "Some promise, but not ready for real money.",
    REJECT: "This idea did not hold up on held-back data.",
  }[run.verdict];

  const summary = `If you had started with ${inr(cap)} at the beginning of the test period, this idea would have ended near ${inr(o.final_value)}. Simply holding ${run.stockName || run.ticker} would have ended near ${inr(o.buy_hold_final_value)}. At its worst, the idea fell ${pct(Math.abs(dd))} from a peak.`;

  const meaning = [];
  if (o.sharpe <= 0) meaning.push("On newer data it lost money after costs. An idea that cannot earn on fresh data is not ready for real money.");
  else if (i.sharpe > 0 && o.sharpe < 0.6 * i.sharpe) meaning.push("It looked much better on older data than on newer data. That gap often means the settings were fitted to the past.");
  else meaning.push("Its results on newer data were reasonably close to its results on older data, which is a healthy sign.");
  if (o.sharpe < o.buy_hold_sharpe) meaning.push("Holding would have given a better reward for the risk taken, with no trading and no costs.");
  if (r.sensitivity < 0.7) meaning.push("Settings close to yours do noticeably worse, so this result may be a lucky spike.");
  if (dd < -0.25) meaning.push(`A fall of ${pct(Math.abs(dd))} is hard to sit through. Many people sell at the bottom.`);
  const personal = [];
  if (["sell", "worry_hold"].includes(p.lossReaction) && dd < -0.2) personal.push("You told us a big fall would worry you. This idea fell that far at its worst, so it may not suit your comfort level.");
  if ((p.ideaSources || []).includes("youtube")) personal.push("If this idea came from a video or social post, treat the creator's claimed results as unverified until you have tested them like this.");

  const tryNext = [];
  if (run.strategy === "sma_cross") tryNext.push("Try slower averages, for example 50 and 200. They trade less, so costs and false signals drop.");
  if (run.strategy === "rsi_reversion") tryNext.push("Try a lower buy level (like 25) so you only buy after harsher drops, or a longer RSI period for a calmer signal.");
  if (run.strategy === "breakout") tryNext.push("Try a longer entry window (like 100 days) so only major breakouts trigger a buy.");
  if (o.sharpe < o.buy_hold_sharpe) tryNext.push("Test a different stock or index. Each idea suits some markets and fails in others.");
  tryNext.push("Change one setting at a time and write down why. Every extra variation you try makes a lucky result more likely.");
  if (run.verdict === "DEPLOY") tryNext.push("A pass is only about past data. If you go further, start with paper trading or a very small amount.");
  else if (["new", "occasional"].includes(p.experience) || !p.experience) tryNext.push("New to this? Watch the idea for a few months without real money first.");
  if (["years", "decade"].includes(p.horizon)) tryNext.push("You prefer a long horizon. Compare this with simply holding an index over that horizon before deciding.");

  return {
    headline, summary, meaning: [...personal, ...meaning].slice(0, 4), tryNext: tryNext.slice(0, 4),
    newsTakeaway: "", caution: "Educational only, not investment advice. Past results do not predict the future.",
  };
}

module.exports = { rulesExplain };
