require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
const { rateLimit } = require("express-rate-limit");

if (!process.env.JWT_SECRET || !process.env.MONGO_URI) {
  console.error("Missing JWT_SECRET or MONGO_URI in server/.env");
  process.exit(1);
}

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json({ limit: "100kb" }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50 });
const apiLimiter = rateLimit({ windowMs: 60 * 1000, limit: 120 });

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", dbConnected: mongoose.connection.readyState === 1, ai: Boolean(process.env.GEMINI_API_KEY) });
});

app.use("/api/auth", authLimiter, require("./routes/auth"));
app.use("/api/me", apiLimiter, require("./routes/me"));
app.use("/api", apiLimiter, require("./routes/market"));
app.use("/api", apiLimiter, require("./routes/runs"));

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    const port = process.env.PORT || 5001;
    app.listen(port, () => console.log("Server running on port " + port + (process.env.GEMINI_API_KEY ? " (Gemini AI on)" : " (AI off: using rule-based explanations)")));
  })
  .catch((err) => { console.error("MongoDB connection failed:", err.message); process.exit(1); });
