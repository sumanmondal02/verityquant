const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const requireAuth = require("../middleware/auth");
const BacktestRun = require("../models/BacktestRun");
const User = require("../models/User");
const { engine, sendEngineError } = require("../services/engine");
const { explainRun, aiEnabled } = require("../services/ai");

const router = express.Router();
router.use(requireAuth);

const AI_DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT || 30);

const bodySchema = z.object({
  ticker: z.string().regex(/^[A-Za-z0-9.^&-]{1,20}$/, "Invalid ticker").default("^NSEI"),
  stockName: z.string().trim().max(60).default(""),
  strategy: z.enum(["sma_cross", "rsi_reversion", "breakout"]).default("sma_cross"),
  params: z.record(z.string(), z.number()).default({}),
  split: z.number().min(0.5).max(0.9).default(0.7),
  years: z.number().int().min(0).max(30).default(0),
  costBps: z.number().min(0).max(100).default(10),
  capital: z.number().min(1000).max(1e8).default(100000),
});

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => { console.error(e); res.status(500).json({ error: "Server error" }); });
const badId = (id) => !mongoose.isValidObjectId(id);

router.post("/validate", wrap(async (req, res) => {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues.map((i) => i.message).join("; ") });
  const b = parsed.data;
  let result;
  try {
    result = (await engine.post("/validate", {
      ticker: b.ticker, strategy: b.strategy, params: b.params, split: b.split,
      years: b.years, cost_bps: b.costBps, capital: b.capital,
    })).data;
  } catch (err) { return sendEngineError(err, res); }
  const run = await BacktestRun.create({
    userId: req.userId, ticker: result.ticker, stockName: b.stockName, strategy: b.strategy,
    params: result.params, settings: result.settings, verdict: result.verdict, result,
  });
  res.json(run);
}));

router.get("/runs", wrap(async (req, res) => {
  const runs = await BacktestRun.find({ userId: req.userId })
    .sort({ createdAt: -1 }).limit(200).select("-result.chart -ai");
  res.json(runs);
}));

router.get("/runs/:id", wrap(async (req, res) => {
  if (badId(req.params.id)) return res.status(400).json({ error: "Invalid id" });
  const run = await BacktestRun.findOne({ _id: req.params.id, userId: req.userId });
  if (!run) return res.status(404).json({ error: "Analysis not found" });
  res.json(run);
}));

router.patch("/runs/:id", wrap(async (req, res) => {
  if (badId(req.params.id)) return res.status(400).json({ error: "Invalid id" });
  const parsed = z.object({ note: z.string().max(500) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Notes can be up to 500 characters" });
  const run = await BacktestRun.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId }, { note: parsed.data.note }, { returnDocument: "after" }).select("note");
  if (!run) return res.status(404).json({ error: "Analysis not found" });
  res.json({ note: run.note });
}));

router.delete("/runs/:id", wrap(async (req, res) => {
  if (badId(req.params.id)) return res.status(400).json({ error: "Invalid id" });
  await BacktestRun.deleteOne({ _id: req.params.id, userId: req.userId });
  res.json({ ok: true });
}));

router.post("/runs/:id/forward", wrap(async (req, res) => {
  if (badId(req.params.id)) return res.status(400).json({ error: "Invalid id" });
  const run = await BacktestRun.findOne({ _id: req.params.id, userId: req.userId });
  if (!run || !run.result || !run.result.data) return res.status(404).json({ error: "Analysis not found" });
  const st = run.settings || {};
  try {
    const out = (await engine.post("/forward", {
      ticker: run.ticker, strategy: run.strategy, params: run.params, as_of: run.result.data.end,
      cost_bps: st.cost_bps === undefined ? 10 : st.cost_bps, capital: st.capital || 100000,
    })).data;
    res.json({ ...out, as_of: run.result.data.end });
  } catch (err) { sendEngineError(err, res); }
}));

router.post("/explain", wrap(async (req, res) => {
  const id = req.body && req.body.runId;
  if (!id || badId(id)) return res.status(400).json({ error: "Invalid id" });
  const run = await BacktestRun.findOne({ _id: id, userId: req.userId });
  if (!run) return res.status(404).json({ error: "Analysis not found" });
  // Reuse a saved explanation, unless it was the basic auto-written one and AI is available now.
  if (run.ai && run.ai.content && !(run.ai.source === "rules" && aiEnabled())) return res.json(run.ai);

  const user = await User.findById(req.userId).lean();
  let news = [];
  try {
    news = (await engine.get("/news", { params: { ticker: run.ticker, name: run.stockName || undefined }, timeout: 15000 })).data;
  } catch { /* news is optional */ }

  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const usedToday = await BacktestRun.countDocuments({ userId: req.userId, "ai.source": "ai", "ai.createdAt": { $gte: startOfDay } });
  const out = await explainRun({ run, user, news, allowAI: usedToday < AI_DAILY_LIMIT });
  run.ai = { ...out, createdAt: new Date() };
  run.markModified("ai");
  await run.save();
  res.json(run.ai);
}));

module.exports = router;
