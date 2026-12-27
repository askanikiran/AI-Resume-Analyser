import app from "./app";
import { env } from "./config/env";

import {
  connectDatabase,
  disconnectDatabase,
} from "./config/database";

async function startServer(): Promise<void> {
  try {
    await connectDatabase();

    const server = app.listen(env.PORT, () => {
      console.log("");
      console.log("ResumeAI Backend");
      console.log("----------------------------");
      console.log(`Port: ${env.PORT}`);
      console.log(`Environment: ${env.NODE_ENV}`);
      console.log(`API: http://localhost:${env.PORT}`);
      console.log(
        `Health: http://localhost:${env.PORT}/api/health`
      );
      console.log("----------------------------");
    });

    server.on("error", (error: Error) => {
      console.error("Server error:", error);
      process.exit(1);
    });

    function shutdown(): void {
      console.log("Shutting down server...");

      server.close(() => {
        disconnectDatabase()
          .then(() => process.exit(0))
          .catch(() => process.exit(1));
      });
    }

    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

void startServer();
