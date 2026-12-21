const axios = require("axios");

const engine = axios.create({
  baseURL: process.env.ENGINE_URL || "http://localhost:8000",
  timeout: 120000,
});

// Turn an engine/axios error into a clean HTTP response for the browser.
function sendEngineError(err, res) {
  if (err.response) {
    const detail = err.response.data && err.response.data.detail;
    const msg = typeof detail === "string" ? detail : "The analysis engine reported an error";
    return res.status(err.response.status >= 400 && err.response.status < 500 ? 400 : 502).json({ error: msg });
  }
  return res.status(503).json({ error: "Analysis engine is not reachable. Is it running on port 8000?" });
}

module.exports = { engine, sendEngineError };
