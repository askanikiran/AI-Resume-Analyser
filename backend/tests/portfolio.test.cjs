const test = require("node:test");
const assert = require("node:assert/strict");
Object.assign(process.env, {
  NODE_ENV: "test",
  JWT_SECRET: "x".repeat(64),
  CLIENT_URL: "http://localhost:5173",
  PORTFOLIO_MODE: "true",
  DEMO_ALLOWED_EMAILS: " invited@example.com, SECOND@example.com ",
  MAIL_FROM: "test@example.com",
  RESEND_API_KEY: "placeholder",
});
test("portfolio mode limits new accounts and existing sessions to invited addresses", async (t) => {
  const { allowedDemoEmail } = require("../dist/config/env");
  assert.equal(allowedDemoEmail("INVITED@example.com"), true);
  assert.equal(allowedDemoEmail("second@example.com"), true);
  assert.equal(allowedDemoEmail("other@example.com"), false);
  const User = require("../dist/models/User").default;
  const AuthToken = require("../dist/models/authToken").default;
  const { requireAuth } = require("../dist/middleware/auth");
  AuthToken.findOne = async () => ({ userId: "1".repeat(24) });
  User.findById = async () => ({email: "other@example.com", emailVerified: true});
  const req = { cookies: { resumeai_session: "a".repeat(64) } };
  const res = { locals: {} };
  await requireAuth(req, res, error => assert.equal(error.statusCode, 401));
  User.findById = async () => ({email: "invited@example.com", emailVerified: true});
  let allowed = false;
  await requireAuth(req, res, error => { assert.equal(error, undefined); allowed = true; });
  assert.equal(allowed, true);

  const app = require("express")();
  const original = global.fetch;
  User.findOne = () => { throw new Error("Non-invited account must not be queried"); };
  t.mock.method(global, "fetch", async (url, options) => {
    assert.ok(!String(url).startsWith("https://api.resend.com"));
    return original(url, options);
  });
  app.use(require("express").json(), require("../dist/routes/auth").default);
  app.use(require("../dist/middleware/errorHandler").errorHandler);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await require("events").once(server, "listening");
  const body = { name: "Not Invited", email: "other@example.com", password: "synthetic-test-password" };
  for (const route of ["register", "resend-verification", "forgot-password"]) {
    const result = await fetch("http://127.0.0.1:" + server.address().port + "/" + route, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: process.env.CLIENT_URL },
      body: JSON.stringify(body),
    });
    assert.equal(result.status, 202, route);
  }
});
