const BASE = "http://127.0.0.1:5001/api";

async function call(path, method = "GET", body, token) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}

(async () => {
  const email = `test${Date.now()}@example.com`;

  const reg = await call("/auth/register", "POST", {
    name: "Test User", email, password: "TestPass123",
  });
  console.log("register:", reg.status, reg.data.user && reg.data.user.email);

  const login = await call("/auth/login", "POST", { email, password: "TestPass123" });
  console.log("login:", login.status);
  const token = login.data.token;

  const noAuth = await call("/validate", "POST", { ticker: "^NSEI" });
  console.log("validate without login (expect 401):", noAuth.status);

  const run = await call("/validate", "POST", { ticker: "^NSEI", fast: 20, slow: 50 }, token);
  console.log("validate:", run.status, run.data.verdict, run.data.reasons);

  const runs = await call("/runs", "GET", null, token);
  console.log("saved runs:", runs.data.length);
})();