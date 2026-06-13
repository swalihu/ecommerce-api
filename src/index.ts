import { loadEnv } from "./config/env";
import { logger } from "./config/logger";
import { createApp } from "./app";

/**
 * Start the HTTP server.
 *
 * Required configuration is validated up front; if it is missing or invalid
 * the process exits with a clear error instead of starting in a degraded
 * state. Listen failures (for example a port already in use) are logged and
 * surface a non-zero exit code.
 */
function start(): void {
  let config;
  try {
    config = loadEnv();
  } catch (error) {
    logger.error({ error: String(error) }, "failed to validate configuration");
    process.exit(1);
    return;
  }

  const app = createApp({ env: config });
  const port = config.PORT;

  const server = app.listen(port, () => {
    logger.info({ port, env: config.NODE_ENV }, "ecommerce-api server started");
  });

  server.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      logger.error({ port, error: error.message }, "port already in use");
    } else {
      logger.error({ error }, "server failed to start");
    }
    process.exit(1);
  });

  process.on("unhandledRejection", (reason: unknown) => {
    logger.error({ reason }, "unhandled rejection");
    process.exit(1);
  });
}

start();
