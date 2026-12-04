import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { logger } = await import("./lib/logger.ts");
    logger.info("server.start", { env: process.env.NODE_ENV });
  }
}

/** Logs every unhandled server error with its digest, which the error page shows as a reference. */
export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context,
) => {
  const { logger } = await import("./lib/logger.ts");
  logger.error("request.failed", {
    method: request.method,
    path: request.path.split("?")[0],
    routePath: context.routePath,
    routeType: context.routeType,
    error: err,
  });
};
