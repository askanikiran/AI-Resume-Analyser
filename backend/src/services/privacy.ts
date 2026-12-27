import { AppError } from "../middleware/errorHandler";

// Defence-in-depth screening for already fictional or anonymous inputs.
// A regex cannot establish that a document is anonymous.
const heading =
  /^(?:(?:professional|technical|work|relevant|personal|academic|core) )?(?:skills|experience|projects|education|summary|profile|certifications|achievements|objective|qualifications|internships|competencies|employment history|work history|career history|internship experience|academic background|educational background|education and certifications|education & certifications|education and training|training and certifications|publications|training|awards|responsibilities|requirements):?$/i;
const restricted =
  /@|https?:|www\.|\b(?:linkedin|github\.com|phone|mobile number|email|address|passport|aadhaar|dob|date of birth|nationality|religion|confidential|medical|patient|private key|secret|university|college|institute|inc|corp|pvt|ltd|llc|employer|client name|references|salary|gender|marital status|postal code|location)\b|(?:\d[\s.()+-]*){7}|\b(?:19|20)\d{2}\b|\b\w+\.(?:com|org|net|edu|in|io)\b|\b(?:worked|interned|employed) (?:at|for)\b|[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/i;
// Only generic, non-identifying job titles may bypass the name-like filter.
const roleTitle = /^(?:(?:junior|senior|lead|staff|principal|associate|graduate|trainee|software|web|front[- ]?end|back[- ]?end|full[- ]?stack|data|mechanical|electrical|civil|design|research|quality|product|project|business|marketing|sales|operations|support|security|cloud|devops|machine learning|systems)\s+){0,5}(?:engineer|developer|analyst|designer|technician|consultant|scientist|specialist|manager|coordinator|assistant|intern|apprentice)(?:\s+intern)?$/i;
const workHeading = /^(?:(?:professional|work|relevant|technical) )?(?:experience|employment history|work history|career history|internship experience|internships):?$/i;
const month = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const months = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
const period = new RegExp(
  "\\b(?:(" + month + ")\\s+)?((?:19|20)\\d{2})\\s*(?:[-–—]|to)\\s*(?:(" + month + ")\\s+)?((?:19|20)\\d{2}|present|current|ongoing)\\b", "i"
);
// Convert an explicit work-section date range into approximate duration only.
// Never send the calendar dates, an employer name, or an inferred total tenure.
// Derived rows cannot generate edits because they are not the original wording.
function durationEvidence(original: string): string | undefined {
  if (/@|https?:|www\.|\b(?:dob|date of birth|passport|aadhaar|medical|patient|confidential|secret|education|graduation|degree)\b/i.test(original))
    return;
  const explicit = original.match(/^(worked|interned|employed) for (\d+(?:\.\d+)?\+?) (years?|months?|weeks?)\b/i);
  if (explicit && Number.parseFloat(explicit[2]!) <= (explicit[3]!.toLowerCase().startsWith("year") ? 60 : explicit[3]!.toLowerCase().startsWith("month") ? 720 : 3200)) {
    return "Explicitly stated " + (explicit[1]!.toLowerCase() === "interned" ? "internship" : "work") + " duration: " + explicit[2] + " " + explicit[3] + ". Role details may be withheld.";
  }
  const range = original.match(period);
  if (!range) return;
  // A date range in a project bullet is not necessarily job tenure.
  const rest = original.replace(range[0], "");
  const remainder = rest.replace(/^[\s|,:;–—-]+|[\s|,:;–—-]+$/g, "");
  const separated = /[|–—]/.test(rest) || /\s-\s*$|^\s*-\s/.test(rest);
  if (remainder && !roleTitle.test(remainder) && !separated) return;
  const now = new Date();
  const first = Number(range[2]);
  const last = /^\d{4}$/.test(range[4]!) ? Number(range[4]) : now.getFullYear();
  if (last < first || last > now.getFullYear() || last - first > 60) return;
  const firstMonth = months.indexOf(range[1]?.slice(0, 3).toLowerCase() ?? "");
  const lastMonth = /^\d{4}$/.test(range[4]!)
    ? months.indexOf(range[3]?.slice(0, 3).toLowerCase() ?? "")
    : now.getMonth();
  let duration: string;
  if (firstMonth >= 0 && lastMonth >= 0) {
    const elapsed = (last - first) * 12 + lastMonth - firstMonth;
    if (elapsed < 0) return;
    duration = elapsed === 0 ? "within a single month" : "approximately " + elapsed + " months";
  } else {
    duration = last === first ? "within a single calendar year (months unspecified)" : "approximately " + (last - first) + " calendar years (months unspecified)";
  }
  const role = roleTitle.test(remainder) ? remainder + ": " : "";
  return role + "Listed work-period span: " + duration + ". Exact relevant tenure is not established.";
}
function select(raw: string, job = false) {
  const lines = [];
  let total = 0;
  let started = job;
  let inWork = false;
  for (const match of raw.matchAll(/[^\r\n]+/g)) {
    const original = match[0].trim().replace(/^[-•▪–*]\s*/u, "");
    if (!original || /^-*\s*\d+ of \d+\s*-*$/i.test(original)) continue;
    total++;
    const title = heading.test(original);
    if (title && !job) inWork = workHeading.test(original);
    if (original.length > 900 || lines.length >= 200) continue;
    const duration = !job && inWork ? durationEvidence(original) : undefined;
    if (duration) {
      const start = match.index + match[0].indexOf(original);
      lines.push({ start, end: start + original.length, original, value: duration, editable: false });
      continue;
    }
    if (restricted.test(original) || !/[\p{L}]/u.test(original)) continue;
    const knownRole = !job && roleTitle.test(original);
    const words = original.split(/\s+/);
    const nameLike = /^(?:\p{Lu}[\p{L}.'’-]*\s+){1,4}\p{Lu}[\p{L}.'’-]*$/u.test(original);
    if (!title && !knownRole && nameLike && !job) continue;
    if (!started && !title && !knownRole && words.length < 3 && !/[:,;]/.test(original))
      continue;
    started = true;
    const start = match.index + match[0].indexOf(original);
    lines.push({
      start,
      end: start + original.length,
      original,
      value: original,
      editable: !title && !knownRole,
    });
  }
  return { lines, total };
}
export function project(text: string, job: string) {
  const r = select(text),
    j = select(job, true);
  const resume = r.lines.map(({ value: text, editable }, id) => ({
    id,
    text,
    editable,
  }));
  const role = j.lines.map((v) => v.value);
  if (!resume.some((v) => v.editable))
    throw new AppError(
      "No reviewable content found. Use a searchable, anonymous document with project or skills text.",
      422,
    );
  if (job.trim() && !role.length)
    throw new AppError(
      "Remove the job description or use anonymous role requirements.",
      422,
    );
  return {
    lines: r.lines,
    projection: { resume, role, total: r.total, jobTotal: j.total },
  };
}
