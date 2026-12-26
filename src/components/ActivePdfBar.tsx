import { FileText, RefreshCw, Trash2 } from 'lucide-react';
import type { UploadedPdf } from '../types';
import { formatBytes } from '../types';

interface ActivePdfBarProps {
  pdf: UploadedPdf;
  onReplace: () => void;
  onRemove: () => void;
}

export function ActivePdfBar({ pdf, onReplace, onRemove }: ActivePdfBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-slate-200 dark:border-slate-800 mb-6 sm:mb-8">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/60 flex items-center justify-center shrink-0 text-sky-700 dark:text-sky-400">
          <FileText className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate max-w-[260px] sm:max-w-md">
            {pdf.name}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            PDF <span aria-hidden="true">·</span> {formatBytes(pdf.size)} <span aria-hidden="true">·</span> Ready for native reading
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onReplace}
          className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Replace PDF</span>
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove uploaded PDF"
          className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/40 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Remove</span>
        </button>
      </div>
    </div>
  );
}
