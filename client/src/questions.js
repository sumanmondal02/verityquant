export const QUESTIONS = [
  { key: "experience", type: "single", title: "How would you describe your experience?", hint: "Be honest. It helps us pick the right words for you.",
    options: [
      { value: "new", label: "Just starting", desc: "I have never bought shares, or I only follow the news." },
      { value: "occasional", label: "Occasional investor", desc: "I have bought shares or mutual funds, but I do not trade often." },
      { value: "active", label: "Active trader", desc: "I trade regularly and have done so for less than 2 years." },
      { value: "experienced", label: "Experienced trader", desc: "2+ years of regular trading. I use charts or indicators." } ] },
  { key: "goal", type: "single", title: "What is your main goal?", hint: "Pick the one that matters most right now.",
    options: [
      { value: "learn", label: "Learn how strategies work", desc: "I want to understand before I put money in." },
      { value: "long_term", label: "Grow wealth over the long term", desc: "Years, not days." },
      { value: "short_term", label: "Make money from short-term moves", desc: "Active trading over days or weeks." },
      { value: "income", label: "Earn regular income", desc: "Steady returns matter more than big wins." },
      { value: "protect", label: "Protect my savings", desc: "Not losing money matters most." } ] },
  { key: "horizon", type: "single", title: "How long do you usually want to stay invested?", hint: "A rough idea is enough.",
    options: [
      { value: "days", label: "Days to weeks" }, { value: "months", label: "A few months" },
      { value: "years", label: "1 to 5 years" }, { value: "decade", label: "5 years or more" } ] },
  { key: "lossReaction", type: "single", title: "Your ₹1,00,000 falls to ₹85,000 in a month. What would you most likely do?", hint: "There is no right answer. It shows how much risk suits you.",
    options: [
      { value: "sell", label: "Sell everything to stop the loss" }, { value: "worry_hold", label: "Feel worried but hold on" },
      { value: "calm_hold", label: "Stay calm. Falls are part of investing" }, { value: "buy_more", label: "Buy more while prices are low" } ] },
  { key: "instruments", type: "multi", title: "What do you trade or invest in today?", hint: "Pick all that apply.",
    options: [
      { value: "stocks", label: "Shares" }, { value: "mutual_funds", label: "Mutual funds or index funds" }, { value: "options", label: "Options (F&O)" },
      { value: "futures", label: "Futures" }, { value: "crypto", label: "Crypto" }, { value: "none", label: "Nothing yet" } ] },
  { key: "ideaSources", type: "multi", title: "Where do your trading ideas come from?", hint: "Pick all that apply. This helps us warn you about common traps.",
    options: [
      { value: "youtube", label: "YouTube or social media" }, { value: "friends", label: "Friends or family" }, { value: "news", label: "News or TV" },
      { value: "own_research", label: "My own research" }, { value: "broker", label: "Broker tips or research" }, { value: "apps", label: "Screeners or trading apps" } ] },
  { key: "pastLosses", type: "single", title: "Have you lost money in the market before?", hint: "Optional. It helps us set the right tone.",
    options: [
      { value: "never", label: "No, not yet" }, { value: "small", label: "Small losses I could absorb" },
      { value: "significant", label: "Significant losses that hurt" }, { value: "prefer_not", label: "I would rather not say" } ] },
  { key: "monthlyAmount", type: "single", title: "Roughly how much could you put into the market each month?", hint: "Optional. You can skip this.",
    options: [
      { value: "lt5k", label: "Under ₹5,000" }, { value: "5to25k", label: "₹5,000 to ₹25,000" }, { value: "25kto1l", label: "₹25,000 to ₹1,00,000" },
      { value: "gt1l", label: "More than ₹1,00,000" }, { value: "skip", label: "Prefer not to say" } ] },
  { key: "helpWith", type: "multi", title: "What do you want help with most?", hint: "Pick all that apply.",
    options: [
      { value: "overfitting", label: "Not fooling myself with lucky results" }, { value: "risk", label: "Understanding risk" },
      { value: "strategy_ideas", label: "Finding strategy ideas" }, { value: "basics", label: "Learning the basics" } ] },
  { key: "sectors", type: "multi", title: "Which areas of the market interest you?", hint: "Pick any. We use this to suggest what to test.",
    options: [
      { value: "banking", label: "Banking and finance" }, { value: "it", label: "IT" }, { value: "pharma", label: "Pharma" }, { value: "auto", label: "Auto" },
      { value: "energy", label: "Energy" }, { value: "fmcg", label: "Consumer goods" }, { value: "metals", label: "Metals" }, { value: "realestate", label: "Real estate" } ] },
  { key: "explainStyle", type: "single", title: "How should we explain your results?", hint: "You can change this any time in your profile.",
    options: [
      { value: "simple", label: "Plain words, as few numbers as possible" }, { value: "balanced", label: "Plain words with the key numbers" },
      { value: "detailed", label: "Show me the numbers and the terms" } ] },
];

export const answered = (profile, q) => {
  const v = (profile || {})[q.key];
  return Array.isArray(v) ? v.length > 0 : Boolean(v);
};
export const completion = (profile) => Math.round((QUESTIONS.filter((q) => answered(profile, q)).length / QUESTIONS.length) * 100);
