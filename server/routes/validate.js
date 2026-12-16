const express = require("express");
const axios = require("axios");
const { z } = require("zod");
const requireAuth = require("../middleware/auth");
const BacktestRun = require("../models/BacktestRun");

const router = express.Router();
router.use(requireAuth);

const bodySchema = z
  .object({
    ticker: z.string().regex(/^[A-Za-z0-9.^&-]{1,20}$/, "Invalid ticker").default("^NSEI"),
    fast: z.number().int().min(2).max(100).default(20),
    slow: z.number().int().min(5).max(300).default(50),
    split: z.number().min(0.5).max(0.9).default(0.7),
  })
  .refine((b) => b.fast < b.slow, { message: "fast must be smaller than slow" });

router.post("/validate", async (req, res) => {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues.map((i) => i.message).join("; ") });
  }
  try {
    const engine = await axios.post(`${process.env.ENGINE_URL}/validate`, parsed.data, {
      timeout: 120000,
    });
    const result = engine.data;
    const run = await BacktestRun.create({
      userId: req.userId,
      ticker: result.ticker,
      params: result.params,
      verdict: result.verdict,
      result,
    });
    res.json({ runId: run._id, ...result });
  } catch (err) {
    if (err.response) {
      const detail = err.response.data && err.response.data.detail;
      return res.status(err.response.status === 400 ? 400 : 502).json({
        error: typeof detail === "string" ? detail : "The analysis engine reported an error",
      });
    }
    res.status(503).json({ error: "Analysis engine is not reachable. Is it running on port 8000?" });
  }
});

router.get("/runs", async (req, res) => {
  const runs = await BacktestRun.find({ userId: req.userId })
    .sort({ createdAt: -1 })
    .limit(50)
    .select("ticker params verdict createdAt result.in_sample result.out_of_sample result.reasons");
  res.json(runs);
});

module.exports = router;