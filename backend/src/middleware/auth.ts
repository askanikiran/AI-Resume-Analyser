import type { Request, Response, NextFunction } from "express";
import { createHash } from "node:crypto";
import AuthToken from "../models/authToken";
import User from "../models/User";
import { AppError } from "./errorHandler";
import { allowedDemoEmail } from "../config/env";
async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
    const raw: unknown = req.cookies?.resumeai_session;
    if (typeof raw !== "string" || !/^[a-f0-9]{64}$/.test(raw)) { next(new AppError("Please sign in.", 401)); return; }
    const digest = createHash("sha256").update(raw).digest("hex");
    const session = await AuthToken.findOne({ digest, purpose: "session", expiresAt: { $gt: new Date() } });
    if (!session) { next(new AppError("Session expired. Please sign in.", 401)); return; }
    const user = await User.findById(session.userId);
    if (!user || !user.emailVerified || !allowedDemoEmail(user.email)) { next(new AppError("Please verify your email and sign in.", 401)); return; }
    res.locals.user = user;
    res.locals.sessionDigest = digest;
    next();
}
export { requireAuth };