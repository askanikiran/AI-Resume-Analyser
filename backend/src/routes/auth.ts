import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";
import User from "../models/User";
import AuthToken from "../models/authToken";
import { hashPassword, verifyPassword } from "../utils/password";
import { requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { env, allowedDemoEmail } from "../config/env";
import { mailConfigured, sendAuthEmail } from "../services/email";
const router = Router();

// Separate budgets prevent session refreshes from consuming login attempts.
function authLimit(limit: number) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests. Try again in 15 minutes.",
    },
  });
}

const emailSchema = z
  .string()
  .trim()
  .email()
  .max(254)
  .transform((value) => value.toLowerCase());
const passwordSchema = z
  .string()
  .min(12)
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72);
const tokenSchema = z.string().regex(/^[a-f0-9]{64}$/);
const digestOf = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
const dummyHash = hashPassword("not-a-real-user-password");
router.use((req, res, next) => {
  const origin = req.get("origin");
  if (origin && origin !== new URL(env.CLIENT_URL).origin) {
    res.status(403).json({ success: false, message: "Origin not allowed." });
    return;
  }
  if (req.method === "POST" && !req.is("application/json")) {
    res.status(415).json({ success: false, message: "JSON required." });
    return;
  }
  next();
});
async function issueEmail(
  userId: string,
  email: string,
  purpose: "verify" | "reset",
): Promise<void> {
  if (!mailConfigured())
    throw new AppError("Email service is not configured.", 503);
  const raw = randomBytes(32).toString("hex");
  const expiresAt = new Date(
    Date.now() + (purpose === "verify" ? 24 * 60 : 30) * 60 * 1000,
  );
  await AuthToken.create({ userId, digest: digestOf(raw), purpose, expiresAt });
  await sendAuthEmail(email, purpose, raw);
}
router.post("/register", authLimit(5), async (req, res) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(80),
      email: emailSchema,
      password: passwordSchema,
    })
    .safeParse(req.body);
  if (!parsed.success) throw new AppError("Invalid registration details.", 400);
  if (!mailConfigured())
    throw new AppError("Email service is not configured.", 503);
  const { name, email, password } = parsed.data;
  if (!allowedDemoEmail(email)) {
    res.status(202).json({ success: true, message: "If registration is possible, check your email." });
    return;
  }
  const passwordHash = await hashPassword(password);
  const existing = await User.findOne({ email });
  if (!existing) {
    const user = await User.create({ name, email, passwordHash });
    await issueEmail(String(user._id), email, "verify");
  }
  res
    .status(202)
    .json({
      success: true,
      message: "If registration is possible, check your email.",
    });
});
router.post("/verify-email", authLimit(15), async (req, res) => {
  const parsed = tokenSchema.safeParse(req.body?.token);
  if (!parsed.success) throw new AppError("Invalid or expired token.", 400);
  const token = await AuthToken.findOneAndDelete({
    digest: digestOf(parsed.data),
    purpose: "verify",
    expiresAt: { $gt: new Date() },
  });
  if (!token) throw new AppError("Invalid or expired token.", 400);
  await User.updateOne(
    { _id: token.userId },
    { $set: { emailVerified: true } },
  );
  await AuthToken.deleteMany({ userId: token.userId, purpose: "verify" });
  res.json({ success: true, message: "Email verified. Please sign in." });
});
router.post("/resend-verification", authLimit(5), async (req, res) => {
  const parsed = emailSchema.safeParse(req.body?.email);
  if (!parsed.success) throw new AppError("Invalid email.", 400);
  if (!mailConfigured())
    throw new AppError("Email service is not configured.", 503);
  const user = allowedDemoEmail(parsed.data) ? await User.findOne({ email: parsed.data }) : null;
  if (user && !user.emailVerified)
    await issueEmail(String(user._id), user.email, "verify");
  res
    .status(202)
    .json({ success: true, message: "If eligible, check your email." });
});
router.post("/login", authLimit(10), async (req, res) => {
  const parsed = z
    .object({ email: emailSchema, password: z.string().min(1).max(72) })
    .safeParse(req.body);
  if (!parsed.success) throw new AppError("Invalid credentials.", 400);
  const user = await User.findOne({ email: parsed.data.email }).select(
    "+passwordHash",
  );
  const valid = await verifyPassword(
    parsed.data.password,
    user?.passwordHash ?? (await dummyHash),
  );
  if (!user || !valid || !allowedDemoEmail(user.email)) throw new AppError("Invalid credentials.", 401);
  if (!user.emailVerified) throw new AppError("Please verify your email.", 403);
  const raw = randomBytes(32).toString("hex");
  const maxAge = 7 * 24 * 60 * 60 * 1000;
  await AuthToken.create({
    userId: user._id,
    digest: digestOf(raw),
    purpose: "session",
    expiresAt: new Date(Date.now() + maxAge),
  });
  res.cookie("resumeai_session", raw, { ...cookieOptions, maxAge });
  res.json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      targetRole: user.targetRole,
      role: user.role,
      preferences: user.preferences,
      onboardingCompleted: user.onboardingCompleted,
    },
  });
});
router.get("/me", authLimit(120), requireAuth, (req, res) => {
  res.json({ success: true, user: res.locals.user });
});
router.post("/profile", authLimit(15), requireAuth, async (req, res) => {
  if (req.get("origin") !== new URL(env.CLIENT_URL).origin)
    throw new AppError("Origin not allowed.", 403);
  const parsed = z
    .object({
      name: z
        .string()
        .trim()
        .min(2)
        .max(80)
        .regex(/^[^\x00-\x1f\x7f]+$/),
      targetRole: z
        .string()
        .trim()
        .max(100)
        .regex(/^[^\x00-\x1f\x7f]*$/),
    })
    .strict()
    .safeParse(req.body);
  if (!parsed.success)
    throw new AppError("Check the name and target role.", 400);
  const updated = await User.updateOne(
    { _id: res.locals.user._id },
    { $set: parsed.data },
    { runValidators: true },
  );
  if (!updated.matchedCount) throw new AppError("Account unavailable.", 404);
  res.json({ success: true });
});
router.post("/logout", async (req, res) => {
  const raw: unknown = req.cookies?.resumeai_session;
  if (typeof raw === "string" && tokenSchema.safeParse(raw).success)
    await AuthToken.deleteOne({ digest: digestOf(raw), purpose: "session" });
  res.clearCookie("resumeai_session", cookieOptions);
  res.json({ success: true });
});
router.post("/forgot-password", authLimit(5), async (req, res) => {
  const parsed = emailSchema.safeParse(req.body?.email);
  if (!parsed.success) throw new AppError("Invalid email.", 400);
  if (!mailConfigured())
    throw new AppError("Email service is not configured.", 503);
  const user = allowedDemoEmail(parsed.data) ? await User.findOne({ email: parsed.data, emailVerified: true }) : null;
  if (user) await issueEmail(String(user._id), user.email, "reset");
  res
    .status(202)
    .json({ success: true, message: "If eligible, check your email." });
});
router.post("/reset-password", authLimit(10), async (req, res) => {
  const parsed = z
    .object({ token: tokenSchema, password: passwordSchema })
    .safeParse(req.body);
  if (!parsed.success) throw new AppError("Invalid token or password.", 400);
  const token = await AuthToken.findOneAndDelete({
    digest: digestOf(parsed.data.token),
    purpose: "reset",
    expiresAt: { $gt: new Date() },
  });
  if (!token) throw new AppError("Invalid or expired token.", 400);
  const passwordHash = await hashPassword(parsed.data.password);
  await User.updateOne({ _id: token.userId }, { $set: { passwordHash } });
  await AuthToken.deleteMany({
    userId: token.userId,
    purpose: { $in: ["reset", "session"] },
  });
  res.clearCookie("resumeai_session", cookieOptions);
  res.json({ success: true, message: "Password reset. Please sign in." });
});
export default router;
