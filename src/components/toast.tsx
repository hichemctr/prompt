"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AlertCircle, Check } from "lucide-react";

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

type NotifyFn = (message: string, tone?: ToastTone) => void;

const ToastContext = createContext<NotifyFn>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const notify = useCallback<NotifyFn>((message, tone = "success") => {
    counter.current += 1;
    const id = counter.current;
    setItems((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 2400);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-28 z-[70] flex flex-col items-center gap-2 px-4 md:bottom-8"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className="toast-enter pointer-events-auto flex max-w-full items-center gap-2.5 rounded-full border border-white/10 bg-zinc-900/90 px-4 py-2.5 text-sm font-medium text-zinc-100 shadow-2xl shadow-black/50 backdrop-blur-xl"
          >
            {item.tone === "success" && (
              <span className="grid h-5 w-5 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-fg)]">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
            )}
            {item.tone === "error" && <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />}
            <span className="min-w-0 break-words">{item.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): NotifyFn {
  return useContext(ToastContext);
}
