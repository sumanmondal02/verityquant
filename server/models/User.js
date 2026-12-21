const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    dateOfBirth: Date,
    // Kept for older accounts and simple rules: beginner | intermediate | advanced
    experienceLevel: { type: String, enum: ["beginner", "intermediate", "advanced"], default: "beginner" },
    // Onboarding answers (validated by zod in routes/me.js)
    profile: { type: mongoose.Schema.Types.Mixed, default: {} },
    consentAt: Date,
    consentVersion: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);