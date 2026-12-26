import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { TopicSummary, UploadedPdf } from '../types';
import { ActivePdfBar } from './ActivePdfBar';

interface SummarizeViewProps {
  pdf: UploadedPdf;
  topics: TopicSummary[];
  isLoading: boolean;
  error: string | null;
  onGenerateSummary: () => void;
  onAskTutorAboutTopic: (topic: TopicSummary, prompt?: string) => void;
  onGoToQuiz: () => void;
  onReplacePdf: () => void;
  onRemovePdf: () => void;
}

export function SummarizeView({
  pdf,
  topics,
  isLoading,
  error,
  onGenerateSummary,
  onAskTutorAboutTopic,
  onGoToQuiz,
  onReplacePdf,
  onRemovePdf,
}: SummarizeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return topics;
    return topics.filter(
      (topic) =>
        topic.topicTitle.toLowerCase().includes(q) ||
        topic.keyTerms.some((term) => term.toLowerCase().includes(q)) ||
        topic.summaryPoints.some((point) => point.toLowerCase().includes(q))
    );
  }, [topics, searchQuery]);

  const totalKeyTerms = useMemo(
    () => topics.reduce((sum, topic) => sum + topic.keyTerms.length, 0),
    [topics]
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <ActivePdfBar pdf={pdf} onReplace={onReplacePdf} onRemove={onRemovePdf} />

      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Topic-by-Topic Summary
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {topics.length > 0 ? (
              <>
                <span className="font-mono tabular-nums">{topics.length}</span> units extracted{' '}
                <span aria-hidden="true">·</span>{' '}
                <span className="font-mono tabular-nums">{totalKeyTerms}</span> key terms{' '}
                <span aria-hidden="true">·</span> Click any term to ask the AI Tutor
              </>
            ) : (
              'Break the uploaded syllabus PDF into structured units, key terms, and exam-ready bullet points.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {topics.length > 0 && (
            <button
              type="button"
              onClick={onGenerateSummary}
              disabled={isLoading}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
          )}
          {topics.length > 0 && (
            <button
              type="button"
              onClick={onGoToQuiz}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <span>Create Quiz</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Error Banner */}
      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-rose-200 dark:border-rose-900/80 bg-rose-50 dark:bg-rose-950/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3 text-rose-800 dark:text-rose-200">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <div className="text-sm leading-relaxed">
              <p className="font-semibold">Failed to summarize PDF</p>
              <p className="mt-0.5 break-words">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGenerateSummary}
            disabled={isLoading}
            className="h-9 px-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-medium shrink-0 self-start sm:self-center transition-colors disabled:opacity-60"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-6" aria-busy="true" aria-live="polite">
          <div className="rounded-xl border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 p-4 flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-sky-600 dark:text-sky-400 animate-spin shrink-0" />
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Reading and analyzing syllabus PDF...
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Analyzing chapters, schedules, tables, and key concepts. This usually takes 5 to 15 seconds.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 animate-pulse"
              >
                <div className="h-3 w-12 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-6 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="flex flex-wrap gap-2">
                  <div className="h-6 w-20 rounded-md bg-slate-100 dark:bg-slate-800/70" />
                  <div className="h-6 w-24 rounded-md bg-slate-100 dark:bg-slate-800/70" />
                  <div className="h-6 w-16 rounded-md bg-slate-100 dark:bg-slate-800/70" />
                  <div className="h-6 w-20 rounded-md bg-slate-100 dark:bg-slate-800/70" />
                </div>
                <div className="space-y-2.5 pt-2">
                  <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
                  <div className="h-4 w-11/12 rounded bg-slate-100 dark:bg-slate-800/70" />
                  <div className="h-4 w-4/5 rounded bg-slate-100 dark:bg-slate-800/70" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State (before first summary run) */}
      {!isLoading && topics.length === 0 && !error && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 sm:p-14 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/60 flex items-center justify-center text-sky-700 dark:text-sky-400 mb-4">
            <BookOpen className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            Ready to summarize your syllabus
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Syllabiz will read <span className="font-medium text-slate-800 dark:text-slate-200">{pdf.name}</span> directly and organize every logical unit into study cards with key terms and bullet points.
          </p>
          <button
            type="button"
            onClick={onGenerateSummary}
            className="mt-6 h-11 px-6 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <BookOpen className="w-4 h-4" />
            <span>Summarize Topics</span>
          </button>
        </div>
      )}

      {/* Results View */}
      {!isLoading && topics.length > 0 && (
        <div className="space-y-6">
          {/* Search filter */}
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter topics, key terms, or notes..."
              aria-label="Filter syllabus topics"
              className="w-full h-10 pl-10 pr-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {filteredTopics.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No topics match <span className="font-medium text-slate-900 dark:text-slate-100">"{searchQuery}"</span>.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-3 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredTopics.map((topic, idx) => {
                const originalIndex = topics.indexOf(topic);
                const unitNum = String((originalIndex >= 0 ? originalIndex : idx) + 1).padStart(2, '0');

                return (
                  <article
                    key={`${unitNum}-${topic.topicTitle}`}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="space-y-4">
                      {/* Card Header */}
                      <div className="space-y-1">
                        <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          Unit {unitNum}
                        </p>
                        <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                          {topic.topicTitle}
                        </h2>
                      </div>

                      {/* Key Terms as crisp interactive tags */}
                      {topic.keyTerms.length > 0 && (
                        <div className="flex flex-wrap gap-1.5" aria-label="Key terms">
                          {topic.keyTerms.map((term) => (
                            <button
                              key={term}
                              type="button"
                              onClick={() =>
                                onAskTutorAboutTopic(
                                  topic,
                                  `Briefly explain the key term "${term}" in the context of "${topic.topicTitle}".`
                                )
                              }
                              title={`Ask AI Tutor about "${term}"`}
                              className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 hover:bg-sky-50 hover:text-sky-800 dark:hover:bg-sky-950/70 dark:hover:text-sky-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Summary Bullet Points */}
                      <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-5 marker:text-slate-400 dark:marker:text-slate-500">
                        {topic.summaryPoints.map((point, pIdx) => (
                          <li key={pIdx}>{point}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {topic.keyTerms.length} terms <span aria-hidden="true">·</span> {topic.summaryPoints.length} points
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onAskTutorAboutTopic(
                            topic,
                            `Give me a concise 2-3 sentence exam takeaway for "${topic.topicTitle}".`
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Ask AI Tutor</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
