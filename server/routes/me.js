const express = require("express");
const { z } = require("zod");
const requireAuth = require("../middleware/auth");
const User = require("../models/User");
const BacktestRun = require("../models/BacktestRun");

const router = express.Router();
router.use(requireAuth);

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => { console.error(e); res.status(500).json({ error: "Server error" }); });

const publicUser = (u) => ({
  id: u._id, name: u.name, email: u.email,
  experienceLevel: u.experienceLevel, goal: u.goal, riskComfort: u.riskComfort,
});

const patchSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  experienceLevel: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  goal: z.enum(["learn", "long_term", "short_term", "income"]).optional(),
  riskComfort: z.enum(["low", "medium", "high"]).optional(),
});

router.get("/", wrap(async (req, res) => {
  const u = await User.findById(req.userId);
  if (!u) return res.status(404).json({ error: "Account not found" });
  res.json(publicUser(u));
}));

router.patch("/", wrap(async (req, res) => {
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid profile data" });
  const u = await User.findByIdAndUpdate(req.userId, parsed.data, { new: true });
  if (!u) return res.status(404).json({ error: "Account not found" });
  res.json(publicUser(u));
}));

router.get("/export", wrap(async (req, res) => {
  const user = await User.findById(req.userId).select("-passwordHash").lean();
  const runs = await BacktestRun.find({ userId: req.userId }).lean();
  res.json({ exportedAt: new Date().toISOString(), user, runs });
}));

router.delete("/", wrap(async (req, res) => {
  if (!req.body || req.body.confirm !== "DELETE") return res.status(400).json({ error: "Confirmation missing" });
  await BacktestRun.deleteMany({ userId: req.userId });
  await User.deleteOne({ _id: req.userId });
  res.json({ ok: true });
}));

module.exports = router;