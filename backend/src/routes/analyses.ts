import { trace, isDemo } from "../services/demo";
import { exportDraft } from "../services/export";
import {
  Router,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { rateLimit } from "express-rate-limit";
import multer from "multer";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { env } from "../config/env";
import { requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import Analysis from "../models/Analysis";
import { extractResume } from "../services/extractResume";
import { assess, mode, RUBRIC_VERSION } from "../services/assessment";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import path from "node:path";
const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 2, fieldSize: 20000 },
});
const receive = (req: Request, res: Response, next: NextFunction) => {
  upload.single("resume")(req, res, (error: unknown) => {
    if (error) next(new AppError("Invalid or oversized upload.", 400));
    else next();
  });
};
router.use(requireAuth);
router.use((req, _res, next) => {
  if (
    ["POST", "DELETE"].includes(req.method) &&
    req.get("Origin") !== new URL(env.CLIENT_URL).origin
  ) {
    next(new AppError("Origin not allowed.", 403));
    return;
  }
  next();
});
const createLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});
const input = z
  .object({
    confirmedEligible: z.literal("true").optional(),
    jobDescription: z.string().max(20000).optional().default(""),
  })
  .strict();
router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
const owner = (id: unknown, res: Response) => ({
  _id: isValidObjectId(id) ? id : null,
  userId: res.locals.user._id,
});
const pending = new Set<string>();
async function run(
  req: Request,
  res: Response,
  text: string,
  job: string,
  fileName: string,
  confirmedEligible: boolean,
  previous?: { score: number; original: string; rubricVersion?: number | null },
) {
  const userId = res.locals.user._id;
  const demo = isDemo(text, job);
  const debug = trace();
  if (!demo && !confirmedEligible)
    throw new AppError("Confirm that your resume and job description are fictional or fully anonymous before analysing.", 400);
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([demo ? "demo-" + mode() : mode(), text, job, fileName]))
    .digest("hex");
  const task = String(userId) + ":" + fingerprint;
  if (pending.has(task))
    throw new AppError(
      "This analysis is already running. Check My reports shortly.",
      409,
    );
  pending.add(task);
  try {
    const cached = await Analysis.findOne({ userId, fingerprint });
    if (cached) {
      debug.log("cache.hit", {
        atsScore: cached.result.score,
        writingSuggestions: cached.edits?.length ?? 0,
      });
      res.json({ id: cached.id, cached: true });
      return;
    }
    if (res.destroyed) return;
    const controller = new AbortController();
    res.on("close", () => controller.abort());
    const report = await assess(
      text,
      job,
      controller.signal,
      confirmedEligible,
      debug,
    );
    if (controller.signal.aborted || res.destroyed) return;
    const doc = await Analysis.create({
      userId,
      fileName,
      jobDescription: job,
      documentText: text,
      previousScore: previous?.rubricVersion === RUBRIC_VERSION ? previous.score : undefined,
      originalText: previous?.original,
      fingerprint,
      ...report,
    });
    debug.log("report.saved");
    res.status(201).json({ id: doc.id });
  } finally {
    pending.delete(task);
  }
}
router.post("/", createLimit, receive, async (req, res) => {
  const data = input.safeParse(req.body);
  if (!data.success || !req.file)
    throw new AppError("Choose a valid resume.", 400);
  await run(
    req,
    res,
    await extractResume(req.file.buffer, req.file.originalname),
    data.data.jobDescription,
    req.file.originalname.slice(0, 255),
    data.data.confirmedEligible === "true",
  );
});
router.post("/:id/rescore", createLimit, async (req, res) => {
  const doc = await Analysis.findOne(owner(req.params.id, res)).select(
    "+documentText +originalText",
  );
  const { text, confirmedEligible } = z.object({
    text: z.string().max(40000).trim().min(1),
    confirmedEligible: z.literal(true).optional(),
  }).strict().parse(req.body);
  if (!doc) throw new AppError("Report not found.", 404);
  await run(req, res, text, doc.jobDescription || "", doc.fileName, confirmedEligible === true, {
    score: doc.result.score,
    rubricVersion: doc.result.rubricVersion,
    original: doc.originalText || doc.documentText || text,
  });
});
router.post("/:id/rename", async (req,res)=>{
 const parsed=z.string().trim().min(1).max(100).regex(/^[^\x00-\x1f\x7f]+$/).safeParse(req.body?.title)
 if(!parsed.success)throw new AppError("Use a report name of 1 to 100 characters.",400)
 const update=await Analysis.updateOne(owner(req.params.id,res),{$set:{title:parsed.data}},{runValidators:true})
 if(!update.matchedCount)throw new AppError("Report not found.",404)
 res.sendStatus(204)
})
router.post("/:id/versions", async (req, res) => {
  const doc = await Analysis.findOne(owner(req.params.id, res));
  if (!doc) throw new AppError("Report not found.", 404);
  const body = z
    .object({
      text: z.string().min(1).max(40000),
      accepted: z.array(z.number().int().min(0).max(49)).max(50),
    })
    .parse(req.body);
  if (body.accepted.some((i) => !doc.edits?.[i]))
    throw new AppError("Invalid suggestion.", 400);
  const update = await Analysis.updateOne(
    { ...owner(req.params.id, res), "drafts.19": { $exists: false } },
    { $push: { drafts: { ...body, date: new Date() } } },
  );
  if (!update.modifiedCount)
    throw new AppError("Maximum 20 saved versions per report.", 409);
  res.sendStatus(204);
});
router.get("/:id/pdf", async (req, res) => {
  const doc = await Analysis.findOne(owner(req.params.id, res)).lean();
  if (!doc) throw new AppError("Report not found.", 404);
  await new Promise<void>((resolve, reject) => {
    const proc = execFile(
      process.env.PYTHON_BIN ||
        (process.platform === "win32" ? "python" : "python3"),
      [path.resolve(__dirname, "../../scripts/report.py")],
      { encoding: "buffer", maxBuffer: 12000000, timeout: 20000 },
      (err, buf) => {
        if (err)
          return reject(
            new AppError("Check Python and reportlab installation.", 503),
          );
        res.type("application/pdf").send(buf);
        resolve();
      },
    );
    proc.stdin?.on("error", () => {}).end(JSON.stringify(doc));
  });
});
router.post(
  "/export",
  rateLimit({ windowMs: 60000, limit: 6 }),
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5242880, files: 1, fields: 2, fieldSize: 160000 },
  }).single("resume"),
  async (req, res) => {
    const text = z
      .string()
      .max(40000)
      .refine((s) => !!s.trim())
      .safeParse(req.body?.text);
    if (!req.file || !text.success)
      throw new AppError("Provide a draft and original document.", 400);
    const original = await extractResume(
      req.file.buffer,
      req.file.originalname,
    );
    if (req.body.report) {
      const parent = await Analysis.findOne(owner(req.body.report, res)).select(
        "+documentText +originalText",
      );
      if (!parent || original !== (parent.originalText || parent.documentText))
        throw new AppError("Select the matching source document.", 422);
    }
    const output = await exportDraft(req.file, original, text.data);
    res
      .set("Cache-Control", "no-store")
      .type(
        req.file.originalname.toLowerCase().endsWith(".pdf")
          ? "application/pdf"
          : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      )
      .send(output);
  },
);
router
  .route("/:id/correction")
  .all(async (req, res, next) => {
    if (!isValidObjectId(req.params.id))
      throw new AppError("Report not found.", 404);
    const doc = await Analysis.findOne({
      _id: req.params.id,
      userId: res.locals.user._id,
    }).select("+correctedText");
    if (!doc) throw new AppError("Report not found.", 404);
    res.locals.report = doc;
    res.set("Cache-Control", "no-store");
    next();
  })
  .post(async (req, res) => {
    const text = z
      .string()
      .max(40000)
      .refine((v) => !!v.trim())
      .safeParse(req.body?.text);
    if (!text.success) throw new AppError("Invalid draft.", 400);
    const doc = res.locals.report;
    doc.correctedText = text.data;
    doc.correctedScore = undefined;
    doc.correctedAt = new Date();
    await doc.save();
    res.json({ saved: true });
  })
  .get((_req, res) => {
    const doc = res.locals.report;
    if (!doc.correctedText) throw new AppError("No saved draft.", 404);
    res.json({ text: doc.correctedText, job: doc.jobDescription });
  })
  .delete(async (_req, res) => {
    const doc = res.locals.report;
    doc.correctedAt = doc.correctedScore = doc.correctedText = undefined;
    await doc.save();
    res.sendStatus(204);
  });
router.get("/", async (_req, res, next) => {
  try {
    const analyses = await Analysis.find({ userId: res.locals.user._id })
      .select("-edits -drafts.text -jobDescription")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ analyses });
  } catch (error) {
    next(error);
  }
});
router.get("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id))
      throw new AppError("Analysis not found.", 404);
    const analysis = await Analysis.findOne({
      _id: req.params.id,
      userId: res.locals.user._id,
    })
      .select("+documentText +correctedText")
      .lean();
    if (!analysis) throw new AppError("Analysis not found.", 404);
    res.json({ analysis });
  } catch (error) {
    next(error);
  }
});
router.delete("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id))
      throw new AppError("Analysis not found.", 404);
    const analysis = await Analysis.findOneAndDelete({
      _id: req.params.id,
      userId: res.locals.user._id,
    });
    if (!analysis) throw new AppError("Analysis not found.", 404);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});
export default router;
