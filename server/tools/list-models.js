// Prints the Gemini models your key can use. Run from server/:  node tools/list-models.js
require("dotenv").config();
const key = process.env.GEMINI_API_KEY;
if (!key) { console.error("Add GEMINI_API_KEY to server/.env first."); process.exit(1); }
fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": key } })
  .then(async (r) => {
    const j = await r.json();
    if (!r.ok) { console.error("Google said:", r.status, j.error && j.error.message); process.exit(1); }
    const ok = (j.models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"));
    ok.forEach((m) => console.log(m.name.replace("models/", "")));
    console.log("\nPut one of these names in AI_MODEL (and a lighter one in AI_FALLBACK_MODEL) in server/.env");
  })
  .catch((e) => console.error("Request failed:", e.message));
