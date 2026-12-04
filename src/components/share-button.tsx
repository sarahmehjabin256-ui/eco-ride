"use client";

import { Share2 } from "lucide-react";
import { useToast } from "./toaster.tsx";

/** Shares the current page with the system share sheet, or copies its link. */
export function ShareButton({ title }: { title: string }) {
  const toast = useToast();
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast({
        type: "success",
        title: "Link copied",
        description: "Paste it anywhere to share this ride.",
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return; // closed the share sheet
      toast({
        type: "error",
        title: "Couldn't share",
        description: "Copy the address from your browser instead.",
      });
    }
  }
  return (
    <button
      type="button"
      onClick={share}
      className="flex items-center justify-center gap-2 text-sm text-stone-600 transition hover:text-stone-900"
    >
      <Share2 className="size-4" /> Share this ride
    </button>
  );
}
