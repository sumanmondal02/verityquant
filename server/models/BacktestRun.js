const mongoose = require("mongoose");

const runSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ticker: { type: String, required: true },
    stockName: { type: String, default: "" },
    strategy: { type: String, default: "sma_cross" },
    params: { type: mongoose.Schema.Types.Mixed, default: {} },
    settings: { type: mongoose.Schema.Types.Mixed, default: {} },
    verdict: { type: String, enum: ["DEPLOY", "MODIFY", "REJECT"], required: true },
    result: { type: mongoose.Schema.Types.Mixed, required: true },
    note: { type: String, default: "", maxlength: 500 },
    ai: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

runSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("BacktestRun", runSchema);