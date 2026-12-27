const test = require("node:test"),
  assert = require("node:assert/strict");
Object.assign(process.env, {
  JWT_SECRET: "x".repeat(64),
  AI_PROVIDER_ENABLED: "true",
  AI_PROVIDER: "gemini",
  GEMINI_API_KEY: "mock",
});
const { assess } = require("../dist/services/assessment");
const { project } = require("../dist/services/privacy");
const text =
  "Jane Doe\r\njane@example.com\n+91 9876543210\nPrivate University\nProjects\n• Built teh dashboard for customers using Python.\nDeveloped a web application using React.\nWorked at Acme with SQL.\nBuilt a dashboard for 100 users.\nhttps://github.com/username\nMedical history";
const job = "Acme Inc\nSend to john@example.com\nPython, React, Docker";
const signal = new AbortController().signal;
const { projection } = project(text, job);
const args = [text, job, signal, true];
const edit = {
  id: 1,
  category: "Spelling",
  replacement: "Built the dashboard for customers using Python.",
  reason: "Correct the article.",
};
const output = {
  points: [23, 19, 17, 12, 8],
  details: ["Early-career project experience", "Skills", "Keywords", "Impact", "Writing"],
  summary: "Clear project examples.",
  strengths: ["Projects"],
  improvements: ["Add outcomes"],
  missingKeywords: ["Python", "Docker", "Go"],
  edits: [edit],
};
const reply = (data) =>
  Response.json({
    candidates: [
      {
        finishReason: "STOP",
        content: { parts: [{ text: JSON.stringify(data) }] },
      },
    ],
  });
test("only screened lines leave in one call, with Gemini scores and anchored edits", async (t) => {
  const mock = t.mock.method(global, "fetch", async () => reply(output));
  const a = await assess(...args);
  assert.equal(mock.mock.callCount(), 1);
  const body = mock.mock.calls[0].arguments[1].body;
  assert.doesNotMatch(
    body,
    /Jane|example.com|987654|Acme|github|Medical|University|john/i,
  );
  const data = JSON.parse(JSON.parse(body).contents[0].parts[0].text);
  assert.deepEqual(data, { resume: projection.resume, role: projection.role });
  assert.equal(data.resume.length, 4);
  assert.equal(a.result.score, 79);
  assert.equal(a.result.rubricVersion, 2);
  assert.deepEqual(a.result.breakdown.map(row => row.max), [30, 25, 20, 15, 10]);
  assert.equal(a.result.breakdown.reduce((total, row) => total + row.max, 0), 100);
  assert.deepEqual(a.result.missingKeywords, ["Docker"]);
  assert.equal(
    text.slice(a.edits[0].start, a.edits[0].end),
    a.edits[0].original,
  );
  assert.equal(a.edits[0].replacement, edit.replacement);
  assert.equal(a.edits[0].reason, "Spelling · Correct the article.");
});
test("private-only input, missing confirmation and missing API key make zero calls", async (t) => {
  const mock = t.mock.method(global, "fetch", async () => reply(output));
  assert.throws(() => project("Jane Doe\nprivate@example.com", ""), {
    statusCode: 422,
  });
  assert.throws(() => project(text, "contact: test@example.com"), {
    statusCode: 422,
  });
  await assert.rejects(assess(text, job, signal), { statusCode: 400 });
  await assert.rejects(assess(text, "React", signal, false), {
    statusCode: 400,
  });
  const key = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    await assert.rejects(assess(...args), { statusCode: 503 });
  } finally {
    process.env.GEMINI_API_KEY = key;
  }
  assert.equal(mock.mock.callCount(), 0);
});
test("invalid responses and quota errors never trigger retries or silent local scores", async (t) => {
  const mock = t.mock.method(
    global,
    "fetch",
    async () => new Response(null, { status: 429 }),
  );
  await assert.rejects(assess(...args), { statusCode: 503 });
  mock.mock.mockImplementation(async () =>
    reply({ ...output, points: [26, 1, 1, 1, 11] }),
  );
  await assert.rejects(assess(...args), { statusCode: 502 });
  const bad = [
    { ...edit, id: 0 },
    edit,
    { ...edit, replacement: "Saved 100 hours." },
    { ...edit, category: "Unknown" },
  ];
  mock.mock.mockImplementation(async () =>
    reply({ ...output, edits: [edit, ...bad] }),
  );
  const report = await assess(...args);
  assert.equal(report.result.score, 79);
  assert.equal(report.edits.length, 1);
  assert.equal(mock.mock.callCount(), 3);
});
test("short technical sentences and metrics survive without a dictionary", () => {
  const { projection } = project(
    "Optimized Kafka throughput by 35%.",
    "Kubernetes, gRPC, Istio",
  );
  assert.equal(projection.resume[0].text, "Optimized Kafka throughput by 35%.");
  assert.equal(projection.role[0], "Kubernetes, gRPC, Istio");
});
test("disabled Gemini never substitutes a local report", async () => {
  process.env.AI_PROVIDER_ENABLED = "false";
  try {
    await assert.rejects(assess(...args), { statusCode: 503 });
  } finally {
    process.env.AI_PROVIDER_ENABLED = "true";
  }
});

test("fresher and experienced inputs use the same five-part rubric and one call per analysis", async (t) => {
  const early = "Projects\nBuilt a React application for a student club.\nCreated REST APIs using Node.js.\nInternships\nCompleted a 3 month internship developing web features.";
  const experienced = "Work Experience\nSenior Software Engineer | Jan 2020 - Jan 2024\nWorked for 4 years at Fictional Company.\nBuilt React services and improved API latency by 30%.\nLed a team of engineers to implement secure REST APIs.\nEducation\nMechanical Engineering | 2016 - 2020";
  const role = "Senior developer required: 3 years of relevant experience, React, REST APIs and leadership.";
  const payloads = [];
  const mock = t.mock.method(global, "fetch", async (_url, opts) => {
    const req = JSON.parse(opts.body);
    const data = JSON.parse(req.contents[0].parts[0].text);
    payloads.push(data);
    const prompt = req.systemInstruction.parts[0].text;
    assert.match(prompt, /both early-career\/fresher and experienced/i);
    assert.match(prompt, /Never add overlapping spans/);
    assert.match(prompt, /experience not evidenced/);
    assert.match(prompt, /Professional writing \(\/10\)/);
    assert.equal(req.generationConfig.responseJsonSchema.properties.points.minItems, 5);
    const senior = data.resume.some(row => row.text.includes("Senior Software Engineer"));
    const evidence = data.resume.find(row => row.text.includes("Built React services") || row.text.includes("Built a React application"));
    assert.ok(evidence);
    return reply({
      ...output,
      points: senior ? [26, 21, 17, 13, 8] : [19, 19, 13, 9, 8],
      details: [senior ? "Experienced: documented responsibilities and approximate work periods." : "Fresher: internship and relevant projects support entry-level readiness.", "Skills", "Keywords", "Impact", "Writing"],
      edits: [{ id: evidence.id, category: "Clarity", reason: "Use a stronger action verb.", replacement: evidence.text.replace("Built", "Developed") }],
    });
  });
  const a = await assess(early, "", signal, true);
  const b = await assess(experienced, role, signal, true);
  assert.equal(mock.mock.callCount(), 2);
  assert.equal(a.result.score, 68);
  assert.equal(b.result.score, 85);
  for (const report of [a, b]) {
    assert.equal(report.result.breakdown.length, 5);
    assert.equal(report.edits.length, 1);
    assert.equal(report.result.breakdown[0].max, 30);
  }
  assert.match(a.result.breakdown[0].detail, /Fresher/);
  assert.match(b.result.breakdown[0].detail, /Experienced/);
  assert.ok(payloads[0].resume.some(row => row.text.includes("3 month internship")));
  assert.match(payloads[1].role.join(" "), /3 years of relevant experience/);
  const derived = payloads[1].resume.find(row => row.text.includes("48 months"));
  assert.ok(derived);
  assert.equal(derived.editable, false);
  assert.ok(payloads[1].resume.some(row => row.text.includes("Explicitly stated work duration: 4 years")));
  assert.doesNotMatch(JSON.stringify(payloads[1]), /Fictional Company|2020|2024|2016/);
  assert.equal(payloads[1].resume.filter(row => row.text.includes("Listed work-period span")).length, 1);
});
test("date-only hints never become edits and experience is not inferred from education", () => {
  const { projection } = project("Education\n2017 - 2021\nExperience\nSoftware Developer\n2021 - 2023\nImproved API reliability.\nBuilt a dashboard during 2020 - 2022.\nProjects\n2020 - 2021\nBuilt a web app.", "");
  assert.equal(projection.resume.filter(r => r.text.includes("Listed work-period span")).length, 1);
  assert.ok(projection.resume.some(r => r.text === "Software Developer" && !r.editable));
  assert.ok(projection.resume.some(r => r.text.includes("approximately 2 calendar years") && !r.editable));
  assert.doesNotMatch(JSON.stringify(projection), /2017|2021|2023/);
});
