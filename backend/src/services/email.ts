import { env } from "../config/env";
import { AppError } from "../middleware/errorHandler";
export function mailConfigured(): boolean { return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM); }
export async function sendAuthEmail(to: string, purpose: "verify" | "reset", token: string): Promise<void> {
    if (!mailConfigured()) throw new AppError("Email service is not configured.", 503);
    const link = new URL(purpose === "verify" ? "/verify-email" : "/reset-password", env.CLIENT_URL);
    link.hash = token;
    const subject = purpose === "verify" ? "Verify your email" : "Reset your password";
    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text: subject + ": " + link.toString() + "\nIf you did not request this, ignore this email." }),
        signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    if (!response?.ok) throw new AppError("Email delivery failed.", 503);
}