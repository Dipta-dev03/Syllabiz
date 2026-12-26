import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  HelpCircle,
  Upload,
} from 'lucide-react';
import { formatBytes, MAX_PDF_BYTES } from '../types';
import type { UploadedPdf } from '../types';

interface UploadViewProps {
  pdf: UploadedPdf | null;
  uploadError: string | null;
  hasTopics: boolean;
  hasQuiz: boolean;
  onFileSelected: (file: File) => void;
  onClearError: () => void;
  onGoToSummarize: () => void;
  onGoToQuiz: () => void;
  onRemovePdf: () => void;
}

export function UploadView({
  pdf,
  uploadError,
  hasTopics,
  hasQuiz,
  onFileSelected,
  onClearError,
  onGoToSummarize,
  onGoToQuiz,
  onRemovePdf,
}: UploadViewProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  const openFilePicker = () => {
    onClearError();
    inputRef.current?.click();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Left Column: Editorial intro */}
        <div className="lg:col-span-6 flex flex-col justify-center">
          <div className="space-y-4">
            <p className="text-xs font-medium tracking-wide text-sky-700 dark:text-sky-400">
              Native PDF Study Workspace
            </p>
            <h1
              className="font-display font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.1]"
              style={{ fontSize: 'clamp(2rem, 3.6vw, 3.1rem)' }}
            >
              Turn any syllabus PDF into clear study notes and practice quizzes
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Upload your course syllabus directly—including schedules, multi-column tables, and scanned handouts. Summarize every unit, quiz yourself at any difficulty, and ask the AI Tutor for concise explanations.
            </p>
          </div>
        </div>

        {/* Right Column: Dominant PDF Dropzone & Quick Actions */}
        <div className="lg:col-span-6 flex flex-col gap-5">
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleInputChange}
            className="hidden"
            aria-label="Upload syllabus PDF"
          />

          <div
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`flex-1 min-h-[320px] rounded-xl border border-dashed p-6 sm:p-8 flex flex-col items-center justify-center text-center transition-colors ${
              isDragging
                ? 'border-sky-600 bg-sky-50/70 dark:border-sky-400 dark:bg-sky-950/30'
                : uploadError
                  ? 'border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            {pdf ? (
              <div className="w-full max-w-md space-y-6">
                <div className="mx-auto w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-6 h-6" />
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Syllabus Uploaded
                  </p>
                  <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100 break-words">
                    {pdf.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {formatBytes(pdf.size)} <span aria-hidden="true">·</span> application/pdf <span aria-hidden="true">·</span> Max {formatBytes(MAX_PDF_BYTES)}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onGoToSummarize}
                    className="h-11 px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>{hasTopics ? 'View Summaries' : 'Summarize Topics'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onGoToQuiz}
                    className="h-11 px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white text-white text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    <HelpCircle className="w-4 h-4 shrink-0" />
                    <span>{hasQuiz ? 'Open Quiz' : 'Generate Quiz'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-center gap-5 pt-2 text-xs text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={openFilePicker}
                    className="hover:text-slate-900 dark:hover:text-slate-100 underline underline-offset-4 transition-colors"
                  >
                    Replace PDF
                  </button>
                  <button
                    type="button"
                    onClick={onRemovePdf}
                    className="hover:text-rose-600 dark:hover:text-rose-400 underline underline-offset-4 transition-colors"
                  >
                    Remove file
                  </button>
                </div>
              </div>
            ) : (
              <div className="max-w-sm space-y-5">
                <div
                  className={`mx-auto w-12 h-12 rounded-xl border flex items-center justify-center transition-colors ${
                    isDragging
                      ? 'bg-sky-100 border-sky-300 text-sky-700 dark:bg-sky-900/50 dark:border-sky-700 dark:text-sky-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Upload className="w-6 h-6" />
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                    {isDragging ? 'Drop your syllabus PDF here' : 'Upload your syllabus PDF'}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Drag and drop a file here, or choose a PDF from your device. Reads tables, multi-column layouts, and scanned pages natively.
                  </p>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={openFilePicker}
                    className="h-11 px-6 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>Select PDF File</span>
                  </button>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  PDF only <span aria-hidden="true">·</span> Maximum 4.00 MB
                </p>
              </div>
            )}
          </div>

          {uploadError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 dark:border-rose-900/80 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-3 text-rose-800 dark:text-rose-200"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <div className="text-sm leading-relaxed flex-1">
                <span className="font-semibold">Upload rejected: </span>
                {uploadError}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Horizontal 3-column workflow row below hero split */}
      <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
        <div className="space-y-1.5">
          <p className="font-mono text-xs text-sky-700 dark:text-sky-400 tabular-nums">01.</p>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Native PDF reading
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Processed directly as a document without fragile text scraping, preserving tables, weekly schedules, and scans.
          </p>
        </div>

        <div className="space-y-1.5">
          <p className="font-mono text-xs text-sky-700 dark:text-sky-400 tabular-nums">02.</p>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Topic-by-topic summaries
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Breaks courses into logical chapters with key terms and scannable bullet points ready for quick exam revision.
          </p>
        </div>

        <div className="space-y-1.5">
          <p className="font-mono text-xs text-sky-700 dark:text-sky-400 tabular-nums">03.</p>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Grounded quiz &amp; AI Tutor
            </h3>
            {pdf && (
              <button
                type="button"
                onClick={onGoToQuiz}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>Start</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Generate 5, 10, or 15 MCQs with instant explanations, retry missed items, and ask follow-ups in the tutor drawer.
          </p>
        </div>
      </div>
    </div>
  );
}
