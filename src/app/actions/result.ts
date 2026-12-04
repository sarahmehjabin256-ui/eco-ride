import "server-only";
import { unstable_rethrow } from "next/navigation";
import { errorRef, logger } from "@/lib/logger.ts";
import { TripError } from "@/lib/trips.ts";

export type ActionResult = {
  ok?: boolean;
  error?: string;
  message?: string;
  at?: number;
};

/**
 * Runs a server action body, turning failures into a message for the user:
 * broken booking rules are shown as they are; anything unexpected is logged
 * with a reference id the user can quote. Redirects and notFound pass through.
 */
export async function guard(
  event: string,
  fields: Record<string, unknown>,
  fn: () => Promise<ActionResult> | ActionResult,
): Promise<ActionResult> {
  try {
    return { ...(await fn()), at: Date.now() };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof TripError) {
      logger.info(`${event}.rejected`, { ...fields, reason: error.message });
      return { error: error.message, at: Date.now() };
    }
    const ref = errorRef();
    logger.error(`${event}.failed`, { ...fields, ref, error });
    return {
      error: `Something went wrong on our side. Please try again. (ref ${ref})`,
      at: Date.now(),
    };
  }
}
