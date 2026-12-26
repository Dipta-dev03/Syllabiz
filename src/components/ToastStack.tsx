import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastNotice } from '../types';

interface ToastStackProps {
  toasts: ToastNotice[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="assertive"
      className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 flex flex-col gap-2.5 sm:w-full sm:max-w-md pointer-events-none"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isSuccess = toast.type === 'success';

        const containerClass = isError
          ? 'border-rose-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
          : isSuccess
            ? 'border-emerald-200 dark:border-emerald-900/70 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
            : 'border-sky-200 dark:border-sky-900/70 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100';

        const iconClass = isError
          ? 'text-rose-600 dark:text-rose-400'
          : isSuccess
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-sky-600 dark:text-sky-400';

        return (
          <div
            key={toast.id}
            role={isError ? 'alert' : 'status'}
            className={`pointer-events-auto animate-fade-in-up rounded-xl border p-4 shadow-lg flex items-start gap-3 ${containerClass}`}
          >
            <div className={`mt-0.5 shrink-0 ${iconClass}`}>
              {isError ? (
                <AlertCircle className="w-5 h-5" />
              ) : isSuccess ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <Info className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 p-1 -m-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
