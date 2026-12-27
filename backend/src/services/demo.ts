import { createHash, randomUUID } from "node:crypto";
const sampleHash =
  "2432e1ecaa786478f69c3140892e83ada75a91be07c2f49742efd86ff390ef93";
export const demoJob = "React, TypeScript, Docker";
export function isDemo(text: string, job: string) {
  return (
    ["", demoJob].includes(job.trim()) &&
    createHash("sha256").update(text).digest("hex") === sampleHash
  );
}
export function demoInput(text: string, job: string) {
  if (!isDemo(text, job)) throw new Error("Unknown demo");
  const lines = Array.from(text.matchAll(/[^\r\n]+/g), (m) => ({
    original: m[0],
    value: m[0],
    start: m.index,
    end: m.index + m[0].length,
    editable:
      /^(Built|Responsible|Implemented|Improved|Worked|Automated) /.test(m[0]),
  }));
  const resume = lines.map(({ value, editable }, id) => ({
    text: value,
    id,
    editable,
  }));
  const role = job.trim() ? [job.trim()] : [];
  return {
    lines,
    projection: {
      resume,
      role,
      total: resume.length,
      jobTotal: role.length,
    },
  };
}
let processCalls = 0;
export function trace() {
  const run = randomUUID().slice(0, 8);
  let calls = 0;
  function log(event: string, fields: Record<string, number | string> = {}) {
    if (
      process.env.GEMINI_DEBUG === "true" ||
      (!process.env.GEMINI_DEBUG && process.env.NODE_ENV !== "production")
    )
      console.info(
        "[ResumeAI]",
        JSON.stringify({ run, event, calls, processCalls, ...fields }),
      );
  }
  return {
    log,
    start() {
      calls++;
      processCalls++;
      log("gemini.request", { tasks: "ATS + writing" });
    },
  };
}
