const test = require("node:test"),
  assert = require("node:assert/strict");
process.env.JWT_SECRET = "x".repeat(64);
process.env.CLIENT_URL = "http://localhost:5173";
process.env.AI_PROVIDER_ENABLED = "false";
test("multipart upload, cache, owner checks, version and manual rescore", async (t) => {
  const express = require("express"),
    app = express(),
    docs = [];
  let uid = "b".repeat(24);
  require("../dist/middleware/auth").requireAuth = (_, res, next) => {
    res.locals.user = { _id: uid };
    next();
  };
  const realExtractor = require("../dist/services/extractResume").extractResume;
  const Model = require("../dist/models/Analysis").default;
  require("../dist/services/extractResume").extractResume = async () =>
    "Student\nEducation\nSkills: React\nProjects\nBuilt teh dashboard for 50 users.";
  const find = (q) =>
    docs.find(
      (d) =>
        String(d.userId) === q.userId &&
        (q.fingerprint ? d.fingerprint === q.fingerprint : d.id === q._id),
    );
  Model.findOne = (q) => {
    const v = find(q);
    return { then: (cb) => cb(v), select: () => v };
  };
  Model.create = async (body) => {
    const doc = new Model(body);
    await doc.validate();
    docs.push(doc);
    return doc;
  };
  Model.updateOne = async (q, m) => {
    if (m.$set) {
      const record = find(q);
      if (record) record.title = m.$set.title;
      return { matchedCount: record ? 1 : 0 };
    }
    assert.ok(find(q));
    assert.ok(m.$push.drafts.text);
    return { modifiedCount: 1 };
  };
  app.use(express.json(), require("../dist/routes/analyses").default);
  app.use(require("../dist/middleware/errorHandler").errorHandler);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await require("events").once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port;
  const send = (path, data) =>
    fetch(url + path, {
      method: "POST",
      headers: {
        Origin: process.env.CLIENT_URL,
        ...(path ? { "Content-Type": "application/json" } : {}),
      },
      body: path ? JSON.stringify(data) : data,
    });
  const form = new FormData();
  form.append("resume", new Blob(["placeholder"]), "resume.pdf");
  Object.assign(process.env, {
    AI_PROVIDER: "gemini",
    AI_PROVIDER_ENABLED: "true",
    GEMINI_API_KEY: "mock",
  });
  const original = global.fetch;
  let calls = 0;
  t.mock.method(global, "fetch", async (url, opts) => {
    if (!url.startsWith("https://generativelanguage.googleapis.com/"))
      return original(url, opts);
    calls++;
    assert.doesNotMatch(opts.body, /example.com|resume.pdf/);
    return Response.json({
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  points: [23, 20, 16, 11, 8],
                  details: ["Experience", "Skills", "Keywords", "Impact", "Writing"],
                  strengths: ["Clear"],
                  improvements: ["Show results"],
                  summary: "Good examples",
                  missingKeywords: [],
                  edits: [],
                }),
              },
            ],
          },
        },
      ],
    });
  });
  require("../dist/services/extractResume").extractResume = async () =>
    "demo@example.com\nProjects\nBuilt a dashboard using Python for the team.\nDeveloped a web application using React.";
  const legacyText = "demo@example.com\nProjects\nBuilt a dashboard using Python for the team.\nDeveloped a web application using React.";
  const oldFingerprint = require("node:crypto").createHash("sha256")
    .update(JSON.stringify(["Gemini • text review", legacyText, "", "resume.pdf"]))
    .digest("hex");
  const legacy = new Model({
    userId: uid, fileName: "resume.pdf", fingerprint: oldFingerprint,
    documentText: legacyText, result: { score: 55, summary: "Earlier scoring rubric", breakdown: [
      { label: "Skills evidence", points: 15, max: 25, detail: "Original" }
    ] },
  });
  await legacy.validate();
  docs.push(legacy);
  const unconfirmed = await send("", form);
  assert.equal(unconfirmed.status, 400);
  assert.equal((await unconfirmed.json()).preview, undefined);
  assert.equal(calls, 0);
  form.set("confirmedEligible", "true");
  const submitted = await send("", form);
  assert.equal(submitted.status, 201);
  const submittedData = await submitted.json();
  assert.deepEqual(Object.keys(submittedData), ["id"]);
  assert.notEqual(submittedData.id, legacy.id);
  assert.equal(legacy.result.score, 55);
  assert.equal(calls, 1);
  assert.equal(docs.at(-1).result.score, 78);
  assert.equal(docs.at(-1).result.rubricVersion, 2);
  assert.equal(docs.at(-1).result.breakdown.length, 5);
  assert.equal((await (await send("", form)).json()).cached, true);
  assert.equal(calls, 1);
  const versionPath = "/" + docs.at(-1).id + "/versions";
  const draft = { text: docs.at(-1).documentText, accepted: [] };
  assert.equal((await send(versionPath, draft)).status, 204);
  const renamePath = "/" + docs.at(-1).id + "/rename";
  assert.equal((await send(renamePath, { title: "  " })).status, 400);
  assert.equal((await send(renamePath, { title: "First role" })).status, 204);
  assert.equal(docs.at(-1).title, "First role");
  assert.equal(docs.at(-1).fileName, "resume.pdf");
  uid = "c".repeat(24);
  assert.equal((await send(renamePath, { title: "Other" })).status, 404);
  assert.equal(docs.at(-1).title, "First role");
  assert.equal((await send(versionPath, draft)).status, 404);
  uid = "b".repeat(24);
  const edited = { text: docs.at(-1).documentText.replace("Python", "Java") };
  const path = "/" + docs.at(-1).id + "/rescore";
  assert.equal((await send(path, edited)).status, 400);
  assert.equal((await send(path, { ...edited, confirmedEligible: false })).status, 400);
  assert.equal(calls, 1);
  const rescored = await send(path, { ...edited, confirmedEligible: true });
  assert.equal(rescored.status, 201);
  assert.deepEqual(Object.keys(await rescored.json()), ["id"]);
  assert.equal(calls, 2);

  require("../dist/services/extractResume").extractResume = realExtractor;
  const pdf = require("node:fs").readFileSync("../Sample.pdf");
  const sample = new FormData();
  sample.set("resume", new Blob([pdf]), "Sample.pdf");
  sample.set("jobDescription", "React, TypeScript, Docker");
  const logs = [];
  process.env.GEMINI_DEBUG = "true";
  t.mock.method(console, "info", (...args) => logs.push(args[1]));
  global.fetch.mock.mockImplementation(async (url, opts) => {
    if (!url.startsWith("https://generativelanguage.googleapis.com/"))
      return original(url, opts);
    calls++;
    const { resume, role } = JSON.parse(
      JSON.parse(opts.body).contents[0].parts[0].text,
    );
    assert.deepEqual(role, ["React, TypeScript, Docker"]);
    const row = resume.find((r) => r.text.includes("teh dashboard"));
    const report = {
      points: [22, 21, 16, 11, 8],
      details: ["Experience", "Skills", "Keywords", "Impact", "Writing"],
      summary: "Demo",
      strengths: ["Projects"],
      improvements: ["Proofread"],
      missingKeywords: ["Docker"],
      edits: [
        {
          id: row.id,
          category: "Spelling",
          reason: "Typo",
          replacement: row.text.replace("teh", "the"),
        },
      ],
    };
    return Response.json({
      candidates: [{ content: { parts: [{ text: JSON.stringify(report) }] } }],
    });
  });
  assert.equal((await send("", sample)).status, 201);
  assert.equal(docs.at(-1).result.score, 78);
  assert.equal(docs.at(-1).result.rubricVersion, 2);
  assert.equal(docs.at(-1).result.breakdown.length, 5);
  assert.equal(docs.at(-1).edits.length, 1);
  assert.equal((await (await send("", sample)).json()).cached, true);
  assert.equal(calls, 3);
  const events = logs.map((x) => JSON.parse(x));
  assert.deepEqual(
    events.map((e) => e.event),
    [
      "gemini.request",
      "gemini.response",
      "gemini.finish",
      "gemini.validated",
      "report.saved",
      "cache.hit",
    ],
  );
  assert.equal(events[3].calls, 1);
  assert.equal(events[3].writingSuggestions, 1);
  assert.equal(events[3].atsScore, 78);
  assert.equal(events[5].calls, 0);
  assert.doesNotMatch(logs.join(""), /example.com|dashboard|mock|Sample.pdf/);
  sample.set("jobDescription", "Custom role with Python");
  assert.equal((await send("", sample)).status, 400);
  assert.equal(calls, 3);
});
