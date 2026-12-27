import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { ZodError } from "zod";

import { env } from "../config/env";

class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500
  ) {
    super(message);
    this.name = "AppError";
  }
}

function notFound(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  next(
    new AppError(
      `Route not found: ${req.method} ${req.path}`,
      404
    )
  );
}

function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });

    return;
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });

    return;
  }

  if (env.NODE_ENV !== "production") {
    console.error(error);
  }

  res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
}

export { AppError, notFound, errorHandler };