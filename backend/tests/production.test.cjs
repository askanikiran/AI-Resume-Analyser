const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("production serves the built SPA on direct routes and protects the API", {
  skip: !fs.existsSync(path.join(__dirname, "../../frontend/dist/index.html"))
}, async (t) => {
  Object.assign(process.env, {
    NODE_ENV: "production",
    CLIENT_URL: "https://resumeai.example.com/",
    JWT_SECRET: "x".repeat(64),
    PORTFOLIO_MODE: "true",
    DEMO_ALLOWED_EMAILS: "test@example.com",
    AI_PROVIDER_ENABLED: "false",
  });
  const app = require("../dist/app").default;
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await require("node:events").once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  for (const url of ["/", "/dashboard", "/analyse", "/reports", "/reports/abcdef/review", "/profile", "/settings", "/about", "/faq", "/verify-email", "/reset-password"]) {
    const res = await fetch(base + url);
    assert.equal(res.status, 200, url);
    assert.match(res.headers.get("content-type"), /text\/html/);
    assert.match(res.headers.get("content-security-policy"), /default-src 'self'/);
    const page = await res.text();
    assert.match(page, /id="root"/);
  }
  const health = await fetch(base + "/api/health");
  assert.equal(health.status, 503); // no live database connection
  assert.equal(health.headers.get("cache-control"), "no-store");
  const me = await fetch(base + "/api/auth/me");
  assert.equal(me.status, 401);
  assert.equal(me.headers.get("cache-control"), "no-store");
  assert.equal((await fetch(base + "/api/analyses")).status, 401);
  for (const privatePath of ["/.env", "/backend/.env", "/backend/src/app.ts", "/api/unknown"]) {
    assert.equal((await fetch(base + privatePath)).status, 404, privatePath);
  }
  const sample = await fetch(base + "/Sample.pdf");
  assert.equal(sample.status, 200);
  assert.equal(Buffer.from(await sample.arrayBuffer()).subarray(0, 5).toString(), "%PDF-");
});
