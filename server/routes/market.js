const express = require("express");
const requireAuth = require("../middleware/auth");
const { engine, sendEngineError } = require("../services/engine");

const router = express.Router();
router.use(requireAuth);

const TICKER = /^[A-Za-z0-9.^&-]{1,20}$/;
const RANGES = ["1m", "6m", "1y", "5y", "max"];

router.get("/market", async (req, res) => {
  const { ticker, range = "1y" } = req.query;
  if (!TICKER.test(String(ticker || "")) || !RANGES.includes(range)) return res.status(400).json({ error: "Invalid request" });
  try { res.json((await engine.get("/market", { params: { ticker, range } })).data); }
  catch (err) { sendEngineError(err, res); }
});

router.get("/news", async (req, res) => {
  const { ticker, name } = req.query;
  if (!TICKER.test(String(ticker || ""))) return res.status(400).json({ error: "Invalid request" });
  try {
    const params = { ticker };
    if (name) params.name = String(name).slice(0, 60);
    res.json((await engine.get("/news", { params })).data);
  } catch (err) { sendEngineError(err, res); }
});

router.get("/search", async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (q.length < 2 || q.length > 40 || !/^[\w .&^-]+$/.test(q)) return res.json([]);
  try { res.json((await engine.get("/search", { params: { q } })).data); }
  catch { res.json([]); }
});

module.exports = router;
