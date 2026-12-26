import { useMemo } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  HelpCircle,
  Loader2,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { QuizCount, QuizDifficulty, QuizQuestion, UploadedPdf } from '../types';
import { ActivePdfBar } from './ActivePdfBar';

const COUNT_OPTIONS: QuizCount[] = [5, 10, 15];
const DIFFICULTY_OPTIONS: QuizDifficulty[] = ['Easy', 'Medium', 'Hard'];
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

interface QuizViewProps {
  pdf: UploadedPdf;
  numQuestions: QuizCount;
  difficulty: QuizDifficulty;
  onChangeNumQuestions: (count: QuizCount) => void;
  onChangeDifficulty: (difficulty: QuizDifficulty) => void;
  questions: QuizQuestion[];
  answers: Record<string, number>;
  currentIndex: number;
  showSummary: boolean;
  isRetryRound: boolean;
  isLoading: boolean;
  error: string | null;
  onGenerateQuiz: () => void;
  onSelectOption: (questionId: string, optionIndex: number) => void;
  onGoToIndex: (index: number) => void;
  onFinishQuiz: () => void;
  onRetryMissed: () => void;
  onRetakeFull: () => void;
  onExplainQuestion: (question: QuizQuestion, userSelectedIndex: number | null) => void;
  onReplacePdf: () => void;
  onRemovePdf: () => void;
}

export function QuizView({
  pdf,
  numQuestions,
  difficulty,
  onChangeNumQuestions,
  onChangeDifficulty,
  questions,
  answers,
  currentIndex,
  showSummary,
  isRetryRound,
  isLoading,
  error,
  onGenerateQuiz,
  onSelectOption,
  onGoToIndex,
  onFinishQuiz,
  onRetryMissed,
  onRetakeFull,
  onExplainQuestion,
  onReplacePdf,
  onRemovePdf,
}: QuizViewProps) {
  const stats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    const missed: QuizQuestion[] = [];
    for (const q of questions) {
      const selected = answers[q.id];
      if (typeof selected === 'number') {
        answered += 1;
        if (selected === q.correctIndex) {
          correct += 1;
        } else {
          missed.push(q);
        }
      } else {
        missed.push(q);
      }
    }
    const percent = questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;
    return { answered, correct, missed, percent };
  }, [questions, answers]);

  const activeQuestion = questions[currentIndex];
  const selectedForActive = activeQuestion ? answers[activeQuestion.id] : undefined;
  const isAnsweredActive = typeof selectedForActive === 'number';
  const progressPct = questions.length > 0 ? (stats.answered / questions.length) * 100 : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <ActivePdfBar pdf={pdf} onReplace={onReplacePdf} onRemove={onRemovePdf} />

      {/* Header + Quiz Configuration Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-6 sm:mb-8">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Practice Quiz
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Exam-relevant multiple-choice questions grounded strictly in your uploaded syllabus PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Question Count Selector */}
          <div className="inline-flex items-center p-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900">
            <span className="sr-only">Number of questions</span>
            {COUNT_OPTIONS.map((count) => {
              const active = numQuestions === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => onChangeNumQuestions(count)}
                  disabled={isLoading}
                  className={`h-8 px-3 rounded-md text-xs font-medium font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                    active
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {count} Qs
                </button>
              );
            })}
          </div>

          {/* Difficulty Selector */}
          <div className="inline-flex items-center p-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900">
            <span className="sr-only">Quiz difficulty</span>
            {DIFFICULTY_OPTIONS.map((level) => {
              const active = difficulty === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => onChangeDifficulty(level)}
                  disabled={isLoading}
                  className={`h-8 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                    active
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onGenerateQuiz}
            disabled={isLoading}
            className="h-10 px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : questions.length > 0 ? (
              <RefreshCw className="w-4 h-4" />
            ) : (
              <HelpCircle className="w-4 h-4" />
            )}
            <span>{questions.length > 0 ? 'New Quiz' : 'Generate Quiz'}</span>
          </button>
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
              <p className="font-semibold">Failed to generate quiz</p>
              <p className="mt-0.5 break-words">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGenerateQuiz}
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
        <div className="space-y-5" aria-busy="true" aria-live="polite">
          <div className="rounded-xl border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 p-4 flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-sky-600 dark:text-sky-400 animate-spin shrink-0" />
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Generating {numQuestions} {difficulty.toLowerCase()} exam questions...
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Reading syllabus tables, readings, and learning objectives directly from your PDF.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 animate-pulse">
            <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="space-y-2">
              <div className="h-6 w-full rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-6 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="space-y-3 pt-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-14 w-full rounded-xl bg-slate-100 dark:bg-slate-800/70" />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && questions.length === 0 && !error && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 sm:p-14 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/60 flex items-center justify-center text-sky-700 dark:text-sky-400 mb-4">
            <HelpCircle className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            Configure your practice quiz
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Currently set to{' '}
            <span className="font-medium text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {numQuestions}
            </span>{' '}
            questions at{' '}
            <span className="font-medium text-slate-900 dark:text-slate-100">{difficulty}</span>{' '}
            difficulty based on <span className="font-medium text-slate-800 dark:text-slate-200">{pdf.name}</span>.
          </p>
          <button
            type="button"
            onClick={onGenerateQuiz}
            className="mt-6 h-11 px-6 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Generate {numQuestions}-Question Quiz</span>
          </button>
        </div>
      )}

      {/* Final Score Summary Screen */}
      {!isLoading && questions.length > 0 && showSummary && (
        <div className="space-y-6 animate-fade-in-up">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800/70 flex items-center justify-center text-sky-700 dark:text-sky-400 shrink-0">
                  <Award className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {isRetryRound ? 'Retry Round Complete' : 'Quiz Complete'} <span aria-hidden="true">·</span> {difficulty}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                    {stats.percent}%{' '}
                    <span className="text-lg font-medium text-slate-500 dark:text-slate-400 font-mono">
                      ({stats.correct}/{questions.length} correct)
                    </span>
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {stats.missed.length === 0
                      ? 'Perfect score. You mastered every question in this set.'
                      : stats.percent >= 80
                        ? `Strong recall. Review the ${stats.missed.length} missed ${stats.missed.length === 1 ? 'question' : 'questions'} below to lock it in.`
                        : `Good practice run. Retry the ${stats.missed.length} missed ${stats.missed.length === 1 ? 'question' : 'questions'} or ask the AI Tutor for quick breakdowns.`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {stats.missed.length > 0 && (
                  <button
                    type="button"
                    onClick={onRetryMissed}
                    className="h-11 px-5 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Retry Missed Questions ({stats.missed.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRetakeFull}
                  className="h-11 px-4 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Retake Full Quiz</span>
                </button>
              </div>
            </div>
          </div>

          {/* Review Breakdown List */}
          <div className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Question Review
            </h3>

            <div className="space-y-3">
              {questions.map((q, idx) => {
                const userSelected = answers[q.id];
                const isCorrect = userSelected === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-medium">
                        <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          Question {idx + 1}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                        {isCorrect ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Correct
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400">
                            <XCircle className="w-3.5 h-3.5" />
                            {typeof userSelected === 'number' ? 'Incorrect' : 'Unanswered'}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onExplainQuestion(q, typeof userSelected === 'number' ? userSelected : null)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Explain this question</span>
                      </button>
                    </div>

                    <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 leading-snug">
                      {q.question}
                    </p>

                    <div className="text-xs sm:text-sm space-y-1">
                      {typeof userSelected === 'number' && !isCorrect && (
                        <p className="text-rose-700 dark:text-rose-400">
                          <span className="font-medium">Your answer: </span>
                          {OPTION_LETTERS[userSelected]}. {q.options[userSelected]}
                        </p>
                      )}
                      <p className="text-emerald-700 dark:text-emerald-400">
                        <span className="font-medium">Correct answer: </span>
                        {OPTION_LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
                      </p>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
                      {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Active Interactive Quiz Stage */}
      {!isLoading && questions.length > 0 && !showSummary && activeQuestion && (
        <div className="space-y-6 animate-fade-in-up">
          {/* Progress Bar & Question Meta */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-2 font-mono tabular-nums">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{isRetryRound ? 'Retry Missed' : difficulty}</span>
              </div>
              <div className="font-mono tabular-nums">
                {stats.answered}/{questions.length} answered <span aria-hidden="true">·</span>{' '}
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                  {stats.correct} correct
                </span>
              </div>
            </div>

            <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-sky-600 dark:bg-sky-400 transition-all duration-300 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Jump Navigator */}
            <div className="flex flex-wrap gap-1.5" role="navigation" aria-label="Question navigator">
              {questions.map((q, idx) => {
                const sel = answers[q.id];
                const answered = typeof sel === 'number';
                const correct = answered && sel === q.correctIndex;
                const isCurrent = idx === currentIndex;

                let btnStyle =
                  'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-600';
                if (answered && correct) {
                  btnStyle =
                    'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300';
                } else if (answered && !correct) {
                  btnStyle =
                    'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onGoToIndex(idx)}
                    aria-label={`Go to question ${idx + 1}${answered ? (correct ? ', correct' : ', incorrect') : ''}`}
                    className={`w-9 h-9 rounded-lg border text-xs font-mono font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${btnStyle} ${
                      isCurrent ? 'ring-2 ring-sky-600 dark:ring-sky-400 ring-offset-1 ring-offset-slate-50 dark:ring-offset-slate-950' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question Card */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-50 leading-snug">
                {activeQuestion.question}
              </h2>

              <button
                type="button"
                onClick={() =>
                  onExplainQuestion(activeQuestion, isAnsweredActive ? selectedForActive : null)
                }
                className="h-9 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-800 dark:hover:bg-sky-950/60 dark:hover:border-sky-800 dark:hover:text-sky-300 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Explain this question</span>
              </button>
            </div>

            {/* 4 Option Buttons */}
            <div className="space-y-3" role="radiogroup" aria-label="Answer options">
              {activeQuestion.options.map((option, optIdx) => {
                const isSelected = selectedForActive === optIdx;
                const isCorrectOption = optIdx === activeQuestion.correctIndex;

                let optionClasses =
                  'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-slate-100 hover:border-sky-400 dark:hover:border-sky-600 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 cursor-pointer';
                let badgeClasses =
                  'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300';
                let statusTag: 'correct' | 'incorrect' | null = null;

                if (isAnsweredActive) {
                  if (isCorrectOption) {
                    optionClasses =
                      'border-emerald-500 dark:border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40 text-slate-900 dark:text-slate-100';
                    badgeClasses =
                      'border-emerald-600 bg-emerald-600 text-white dark:bg-emerald-500 dark:border-emerald-500 dark:text-slate-950';
                    statusTag = 'correct';
                  } else if (isSelected && !isCorrectOption) {
                    optionClasses =
                      'border-rose-500 dark:border-rose-600 bg-rose-50/80 dark:bg-rose-950/40 text-slate-900 dark:text-slate-100';
                    badgeClasses =
                      'border-rose-600 bg-rose-600 text-white dark:bg-rose-500 dark:border-rose-500 dark:text-slate-950';
                    statusTag = 'incorrect';
                  } else {
                    optionClasses =
                      'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 opacity-75';
                    badgeClasses =
                      'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400';
                  }
                }

                return (
                  <button
                    key={optIdx}
                    type="button"
                    disabled={isAnsweredActive}
                    onClick={() => onSelectOption(activeQuestion.id, optIdx)}
                    role="radio"
                    aria-checked={isSelected}
                    className={`w-full min-h-[56px] p-4 rounded-xl border text-left flex items-center justify-between gap-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${optionClasses}`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-md border flex items-center justify-center text-xs font-mono font-semibold shrink-0 mt-0.5 ${badgeClasses}`}
                      >
                        {OPTION_LETTERS[optIdx]}
                      </span>
                      <span className="text-sm sm:text-base leading-relaxed">{option}</span>
                    </div>

                    {statusTag === 'correct' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        <span className="hidden sm:inline">Correct</span>
                      </span>
                    )}
                    {statusTag === 'incorrect' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-400 shrink-0">
                        <XCircle className="w-4 h-4" />
                        <span className="hidden sm:inline">Incorrect</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Feedback & Explanation */}
            {isAnsweredActive && (
              <div
                className={`animate-fade-in-up rounded-xl border p-5 space-y-2 ${
                  selectedForActive === activeQuestion.correctIndex
                    ? 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30'
                    : 'border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/30'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {selectedForActive === activeQuestion.correctIndex ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      <span className="text-emerald-800 dark:text-emerald-300">Correct answer</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-rose-700 dark:text-rose-400" />
                      <span className="text-rose-800 dark:text-rose-300">
                        Incorrect — the right answer is {OPTION_LETTERS[activeQuestion.correctIndex]}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {activeQuestion.explanation}
                </p>
              </div>
            )}

            {/* Navigation Footer */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onGoToIndex(Math.max(0, currentIndex - 1))}
                disabled={currentIndex === 0}
                className="h-10 px-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => onGoToIndex(currentIndex + 1)}
                  className="h-10 px-5 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white text-white text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <span>Next Question</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onFinishQuiz}
                  className="h-10 px-5 inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <span>View Score Summary</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
