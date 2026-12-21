import { FiTrendingUp, FiArrowDownCircle, FiZap } from "react-icons/fi";

export const STRATEGIES = {
  sma_cross: {
    name: "Trend follower", sub: "Buys when the short-term trend rises above the long-term trend", icon: FiTrendingUp,
    params: [
      { key: "fast", label: "Fast average (days)", min: 2, max: 100, def: 20, tip: "fast" },
      { key: "slow", label: "Slow average (days)", min: 5, max: 300, def: 50, tip: "slow" },
    ],
    valid: (p) => (p.fast < p.slow ? "" : "The fast average must be smaller than the slow average."),
  },
  rsi_reversion: {
    name: "Dip buyer", sub: "Buys after a stock has been pushed down hard, sells on the rebound", icon: FiArrowDownCircle,
    params: [
      { key: "period", label: "Look-back (days)", min: 2, max: 50, def: 14, tip: "rsiPeriod" },
      { key: "oversold", label: "Buy when gauge below", min: 5, max: 50, def: 30, tip: "oversold" },
      { key: "exit_level", label: "Sell when gauge above", min: 40, max: 90, def: 55, tip: "exitLevel" },
    ],
    valid: (p) => (p.oversold < p.exit_level ? "" : "The buy level must be lower than the sell level."),
  },
  breakout: {
    name: "Breakout rider", sub: "Buys when the price pushes to a fresh high, sells when it drops to a fresh low", icon: FiZap,
    params: [
      { key: "entry", label: "Buy on new high of last (days)", min: 5, max: 250, def: 55, tip: "entry" },
      { key: "exit", label: "Sell on new low of last (days)", min: 3, max: 120, def: 20, tip: "exit" },
    ],
    valid: (p) => (p.exit < p.entry ? "" : "The exit window must be shorter than the entry window."),
  },
};

export const defaultParams = (s) => Object.fromEntries(STRATEGIES[s].params.map((p) => [p.key, p.def]));
export const strategyName = (s) => (STRATEGIES[s] ? STRATEGIES[s].name : s);

export const YEARS = [["0", "All available history"], ["15", "Last 15 years"], ["10", "Last 10 years"], ["5", "Last 5 years"]];
export const COSTS = [["5", "Low (about 0.05% per trade)"], ["10", "Typical (about 0.10% per trade)"], ["25", "High (about 0.25% per trade)"]];
export const CAPITALS = [["50000", "₹50,000"], ["100000", "₹1,00,000"], ["500000", "₹5,00,000"], ["1000000", "₹10,00,000"]];
