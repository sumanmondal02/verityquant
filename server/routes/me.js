const express = require("express");
const { z } = require("zod");
const requireAuth = require("../middleware/auth");
const User = require("../models/User");
const BacktestRun = require("../models/BacktestRun");
const { publicUser, ageFrom } = require("../services/user");
const { buildWorkbook } = require("../services/excel");

const router = express.Router();
router.use(requireAuth);

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => { console.error(e); res.status(500).json({ error: "Server error" }); });

const multi = (vals) => z.array(z.enum(vals)).max(vals.length);
const profileSchema = z.object({
  experience: z.enum(["new", "occasional", "active", "experienced"]),
  goal: z.enum(["learn", "long_term", "short_term", "income", "protect"]),
  horizon: z.enum(["days", "months", "years", "decade"]),
  lossReaction: z.enum(["sell", "worry_hold", "calm_hold", "buy_more"]),
  instruments: multi(["stocks", "mutual_funds", "options", "futures", "crypto", "none"]),
  ideaSources: multi(["youtube", "friends", "news", "own_research", "broker", "apps"]),
  pastLosses: z.enum(["never", "small", "significant", "prefer_not"]),
  monthlyAmount: z.enum(["lt5k", "5to25k", "25kto1l", "gt1l", "skip"]),
  helpWith: multi(["overfitting", "risk", "strategy_ideas", "basics"]),
  sectors: multi(["banking", "it", "pharma", "auto", "energy", "fmcg", "metals", "realestate"]),
  explainStyle: z.enum(["simple", "balanced", "detailed"]),
}).partial();

const LEVEL = { new: "beginner", occasional: "beginner", active: "intermediate", experienced: "advanced" };

router.get("/", wrap(async (req, res) => {
  const u = await User.findById(req.userId);
  if (!u) return res.status(404).json({ error: "Account not found" });
  res.json(publicUser(u));
}));

router.patch("/", wrap(async (req, res) => {
  const parsed = z.object({
    name: z.string().trim().min(1).max(60).optional(),
    dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  }).safeParse(req.body);
  if (!parsed.success || (!parsed.data.name && !parsed.data.dateOfBirth)) return res.status(400).json({ error: "Enter a name (up to 60 characters) and a valid date of birth" });
  const set = {};
  if (parsed.data.name) set.name = parsed.data.name;
  if (parsed.data.dateOfBirth) {
    const age = ageFrom(parsed.data.dateOfBirth);
    if (age === null || age > 100) return res.status(400).json({ error: "Enter a valid date of birth" });
    if (age < 18) return res.status(400).json({ error: "You must be 18 or older to use VerityQuant" });
    set.dateOfBirth = new Date(parsed.data.dateOfBirth);
  }
  const u = await User.findByIdAndUpdate(req.userId, set, { returnDocument: "after" });
  if (!u) return res.status(404).json({ error: "Account not found" });
  res.json(publicUser(u));
}));

router.patch("/profile", wrap(async (req, res) => {
  const parsed = profileSchema.safeParse(req.body && req.body.profile);
  if (!parsed.success) return res.status(400).json({ error: "Some answers were not valid" });
  const set = {};
  for (const [k, v] of Object.entries(parsed.data)) set["profile." + k] = v;
  if (parsed.data.experience) set.experienceLevel = LEVEL[parsed.data.experience];
  const u = await User.findByIdAndUpdate(req.userId, { $set: set }, { returnDocument: "after" });
  if (!u) return res.status(404).json({ error: "Account not found" });
  res.json(publicUser(u));
}));

router.get("/export.xlsx", wrap(async (req, res) => {
  const user = await User.findById(req.userId).select("-passwordHash").lean();
  const runs = await BacktestRun.find({ userId: req.userId }).select("-result.chart").sort({ createdAt: -1 }).lean();
  const buf = await buildWorkbook(user, runs);
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="verityquant-my-data.xlsx"');
  res.send(Buffer.from(buf));
}));

// Hard delete: the documents are removed from the database.
router.delete("/", wrap(async (req, res) => {
  if (!req.body || req.body.confirm !== "DELETE") return res.status(400).json({ error: "Confirmation missing" });
  await BacktestRun.deleteMany({ userId: req.userId });
  await User.deleteOne({ _id: req.userId });
  res.json({ ok: true });
}));

module.exports = router;
