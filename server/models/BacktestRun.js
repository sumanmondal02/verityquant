const mongoose = require("mongoose");

const runSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ticker: { type: String, required: true },
    params: { fast: Number, slow: Number, split: Number },
    verdict: { type: String, enum: ["DEPLOY", "MODIFY", "REJECT"], required: true },
    result: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

runSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("BacktestRun", runSchema);