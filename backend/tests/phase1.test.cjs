const test = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = randomBytes(48).toString("hex");
process.env.CLIENT_URL = "http://localhost:5173";
process.env.LOCAL_SECRETS_PATH = "";
const app = require("../dist/app").default;

test("session checks, login and logout have independent limits", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await require("node:events").once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port + "/api/";
  async function check(path, expected, post = false) {
    const response = await fetch(url + path, post ? {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: process.env.CLIENT_URL },
      body: "{}",
    } : {});
    await response.text();
    assert.equal(response.status, expected, path);
  }
  await check("health", 503); // No database connection in this test.
  await check("analyses", 401);
  for (let i = 0; i < 120; i++) await check("auth/me", 401);
  await check("auth/me", 429);
  // Empty credentials reach validation without a database lookup.
  for (let i = 0; i < 10; i++) await check("auth/login", 400, true);
  await check("auth/login", 429, true);
  await check("auth/register", 400, true);
  await check("auth/logout", 200, true);
});
