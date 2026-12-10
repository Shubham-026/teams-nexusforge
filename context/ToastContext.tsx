"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "info";

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

interface ToastContextType {
  toast: (title: string, message?: string, type?: ToastType) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextType>({} as ToastContextType);

const toastStyles: Record<ToastType, { border: string; iconBox: string; icon: any }> = {
  success: {
    border: "border-[var(--tone-mint-border)]",
    iconBox: "border-[var(--tone-mint-border)] bg-[var(--tone-mint-bg)] text-[var(--tone-mint-ink)]",
    icon: CheckCircle2,
  },
  error: {
    border: "border-[var(--tone-rose-border)]",
    iconBox: "border-[var(--tone-rose-border)] bg-[var(--tone-rose-bg)] text-[var(--tone-rose-ink)]",
    icon: AlertCircle,
  },
  info: {
    border: "border-[var(--tone-lavender-border)]",
    iconBox: "border-[var(--tone-lavender-border)] bg-[var(--tone-lavender-bg)] text-[var(--tone-lavender-ink)]",
    icon: Info,
  },
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (title: string, message?: string, type: ToastType = "info") => {
      const id = `toast-${Date.now()}-${Math.random()}`;
      const newToast: ToastMessage = { id, title, message, type };

      setToasts((prev) => [...prev.slice(-3), newToast]);

      setTimeout(() => {
        removeToast(id);
      }, 4000);
    },
    [removeToast]
  );

  const success = useCallback((title: string, msg?: string) => addToast(title, msg, "success"), [addToast]);
  const error = useCallback((title: string, msg?: string) => addToast(title, msg, "error"), [addToast]);
  const info = useCallback((title: string, msg?: string) => addToast(title, msg, "info"), [addToast]);

  return (
    <ToastContext.Provider value={{ toast: addToast, success, error, info }}>
      {children}

      <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 z-50 flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none">
        {toasts.map((t) => {
          const style = toastStyles[t.type];
          const Icon = style.icon;

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${style.border} bg-surface-elevated p-3.5 shadow-soft-sm transition-opacity duration-150`}
            >
              <div className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${style.iconBox}`}>
                <Icon className="h-3.5 w-3.5" />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-ink">{t.title}</p>
                {t.message && (
                  <p className="mt-0.5 text-[11px] text-ink-2 leading-relaxed">{t.message}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => removeToast(t.id)}
                aria-label="Dismiss notification"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
