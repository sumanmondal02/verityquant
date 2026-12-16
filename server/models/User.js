const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    experienceLevel: { type: String, enum: ["beginner", "intermediate", "advanced"], default: "beginner" },
    goal: { type: String, enum: ["learn", "long_term", "short_term", "income", ""], default: "" },
    riskComfort: { type: String, enum: ["low", "medium", "high", ""], default: "" },
    consentAt: Date,
    consentVersion: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);