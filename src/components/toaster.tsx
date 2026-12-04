"use client";

import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export type ToastType = "success" | "error" | "info";
export type ToastInput = {
  type?: ToastType;
  title: string;
  description?: string;
};
type Toast = ToastInput & { id: number; type: ToastType; leaving?: boolean };

const ToastContext = createContext<((toast: ToastInput) => void) | null>(null);

const FLASH_COOKIE = "eco_flash";
const DURATION = { success: 4500, info: 4500, error: 7000 };

/** Shows a toast. Use inside <ToastProvider>. */
export function useToast() {
  const toast = useContext(ToastContext);
  if (!toast) throw new Error("useToast must be used inside <ToastProvider>");
  return toast;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((all) =>
      all.map((t) => (t.id === id ? { ...t, leaving: true } : t)),
    );
    setTimeout(() => setToasts((all) => all.filter((t) => t.id !== id)), 200);
  }, []);

  const toast = useCallback(
    (input: ToastInput) => {
      const id = nextId.current++;
      const type = input.type ?? "info";
      setToasts((all) => [...all.slice(-3), { ...input, type, id }]);
      setTimeout(() => dismiss(id), DURATION[type]);
    },
    [dismiss],
  );

  return (
    <ToastContext value={toast}>
      {children}
      <Suspense fallback={null}>
        <FlashReader onFlash={toast} />
      </Suspense>
      <section
        aria-label="Notifications"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[1000] flex flex-col items-center gap-2 p-4 sm:items-end"
      >
        {toasts.map((t) => (
          <ToastView key={t.id} toast={t} onClose={() => dismiss(t.id)} />
        ))}
      </section>
    </ToastContext>
  );
}

const STYLES: Record<ToastType, { icon: ReactNode; ring: string }> = {
  success: {
    icon: <CircleCheck className="size-5 text-emerald-600" />,
    ring: "border-emerald-200",
  },
  error: {
    icon: <CircleAlert className="size-5 text-red-600" />,
    ring: "border-red-200",
  },
  info: {
    icon: <Info className="size-5 text-sky-600" />,
    ring: "border-sky-200",
  },
};

function ToastView({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const style = STYLES[toast.type];
  return (
    <div
      role={toast.type === "error" ? "alert" : "status"}
      className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-white p-4 shadow-lg shadow-stone-900/10 ${style.ring} ${
        toast.leaving ? "animate-toast-out" : "animate-toast-in"
      }`}
    >
      <span className="mt-0.5 shrink-0">{style.icon}</span>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-stone-900">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-sm text-stone-600">{toast.description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="-m-1 rounded-md p-1 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

function readFlash(): ToastInput | null {
  const raw = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${FLASH_COOKIE}=`))
    ?.slice(FLASH_COOKIE.length + 1);
  if (!raw) return null;
  // biome-ignore lint/suspicious/noDocumentCookie: one-shot delete of the flash cookie
  document.cookie = `${FLASH_COOKIE}=; path=/; max-age=0`;
  try {
    const value = JSON.parse(decodeURIComponent(raw)) as ToastInput;
    return typeof value.title === "string" ? value : null;
  } catch {
    return null;
  }
}

/**
 * Shows messages that server actions queue before a redirect ("Signed in",
 * "Ride published"). Checks on every navigation, and briefly polls to catch
 * redirects that land on the same URL.
 */
function FlashReader({ onFlash }: { onFlash: (toast: ToastInput) => void }) {
  const pathname = usePathname();
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-check on each navigation
  useEffect(() => {
    const check = () => {
      const flash = readFlash();
      if (flash) onFlash(flash);
    };
    check();
    const timer = setInterval(check, 800);
    return () => clearInterval(timer);
  }, [pathname, onFlash]);
  return null;
}

/** Turns a server action's { ok, message, error } result into a toast. */
export function useActionToast(state: {
  error?: string;
  message?: string;
  at?: number;
}) {
  const toast = useToast();
  const shown = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!state.at || state.at === shown.current) return;
    shown.current = state.at;
    if (state.error)
      toast({
        type: "error",
        title: "Couldn't do that",
        description: state.error,
      });
    else if (state.message) toast({ type: "success", title: state.message });
  }, [state, toast]);
}
