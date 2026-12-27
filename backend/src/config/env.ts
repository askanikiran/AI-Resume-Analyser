import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();
// Load optional local secrets outside synced folders.
if (process.env.LOCAL_SECRETS_PATH) dotenv.config({ path: process.env.LOCAL_SECRETS_PATH });

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),

  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  CLIENT_URL: z.url().default(process.env.RENDER_EXTERNAL_URL || "http://localhost:5173").transform((value) => new URL(value).origin),
  PORTFOLIO_MODE: z.enum(["true", "false"]).default("false"),
  DEMO_ALLOWED_EMAILS: z.string().default("").transform((value) =>
    value.split(",").map((email) => email.trim().toLowerCase()).filter(Boolean)
  ).pipe(z.array(z.email())),

  MONGODB_URI: z.string().default(""),

  JWT_SECRET: z.string().min(64),

  JWT_EXPIRES_IN: z.string().default("7d"),
});

const result = envSchema.superRefine((value, ctx) => {
  if (value.PORTFOLIO_MODE === "true" && value.DEMO_ALLOWED_EMAILS.length === 0) {
    ctx.addIssue({ code: "custom", path: ["DEMO_ALLOWED_EMAILS"], message: "List at least one invited demo account." });
  }
  if (value.NODE_ENV === "production" && !value.CLIENT_URL.startsWith("https://")) {
    ctx.addIssue({ code: "custom", path: ["CLIENT_URL"], message: "Production requires the HTTPS public app origin." });
  }
}).safeParse(process.env);

if (!result.success) {
  console.error("Invalid environment configuration:");

  for (const issue of result.error.issues) {
    console.error(
      `${issue.path.join(".")}: ${issue.message}`
    );
  }

  process.exit(1);
}

const env = result.data;

// This is an account allowlist, not proof of age, location or anonymity.
function allowedDemoEmail(email: string): boolean {
  return env.PORTFOLIO_MODE !== "true" || env.DEMO_ALLOWED_EMAILS.includes(email.trim().toLowerCase());
}

export { env, allowedDemoEmail };