import "server-only";
import { cookies } from "next/headers";

export type Flash = {
  type: "success" | "error" | "info";
  title: string;
  description?: string;
};

export const FLASH_COOKIE = "eco_flash";

/** Queues a toast for the next page the browser shows (survives a redirect). */
export async function setFlash(flash: Flash): Promise<void> {
  // Next URL-encodes the value itself; the toaster decodes it once.
  (await cookies()).set(FLASH_COOKIE, JSON.stringify(flash), {
    path: "/",
    maxAge: 30,
    sameSite: "lax",
    httpOnly: false, // read once by the toaster in the browser, then deleted
  });
}
