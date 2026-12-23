import { FiTrendingUp, FiArrowDownCircle, FiZap } from "react-icons/fi";

export const STRATEGIES = {
  sma_cross: {
    name: "Trend follower", sub: "Buy when a stock starts moving upward and sell when its upward momentum weakens.", icon: FiTrendingUp,
    params: [
      { key: "fast", label: "Short-term average (days)", min: 2, max: 100, def: 20, tip: "fast" },
      { key: "slow", label: "Long-term average (days)", min: 5, max: 300, def: 50, tip: "slow" },
    ],
    valid: (p) => (p.fast < p.slow ? "" : "The short-term average must be smaller than the slow average."),
  },
  rsi_reversion: {
    name: "Dip buyer", sub: "Buy when a stock falls significantly and sell when it recovers.", icon: FiArrowDownCircle,
    params: [
      { key: "period", label: "Gauge look-back (days)", min: 2, max: 50, def: 14, tip: "rsiPeriod" },
      { key: "oversold", label: "Buy when gauge is below", min: 5, max: 50, def: 30, tip: "oversold" },
      { key: "exit_level", label: "Sell when gauge is above", min: 40, max: 90, def: 55, tip: "exitLevel" },
    ],
    valid: (p) => (p.oversold < p.exit_level ? "" : "The buy level must be lower than the sell level."),
  },
  breakout: {
    name: "Breakout rider", sub: "Buy when a stock crosses its previous highest price and sell when it drops below a previous lowest price.", icon: FiZap,
    params: [
      { key: "entry", label: "Buy when price beats its best of the last (days)", min: 5, max: 250, def: 55, tip: "entry" },
      { key: "exit", label: "Sell when price falls below its worst of the last (days)", min: 3, max: 120, def: 20, tip: "exit" },
    ],
    valid: (p) => (p.exit < p.entry ? "" : "The exit window must be shorter than the entry window."),
  },
};

export const defaultParams = (s) => Object.fromEntries(STRATEGIES[s].params.map((p) => [p.key, p.def]));
export const strategyName = (s) => (STRATEGIES[s] ? STRATEGIES[s].name : s);

export const YEARS = [["0", "All available history"], ["15", "Last 15 years"], ["10", "Last 10 years"], ["5", "Last 5 years"]];
export const COSTS = [["5", "Low (about 0.05% per trade)"], ["10", "Typical (about 0.10% per trade)"], ["25", "High (about 0.25% per trade)"]];
export const CAPITALS = [["50000", "₹50,000"], ["100000", "₹1,00,000"], ["500000", "₹5,00,000"], ["1000000", "₹10,00,000"]];
