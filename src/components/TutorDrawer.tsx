import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import {
  AlertCircle,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { TutorContextPayload, TutorMessage } from '../types';

interface TutorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  messages: TutorMessage[];
  isLoading: boolean;
  error: string | null;
  context: TutorContextPayload;
  onSendMessage: (content: string) => void;
  onRetryLast: () => void;
  onClearChat: () => void;
}

const STARTER_PROMPTS = [
  'Summarize the core idea in plain English.',
  'Give me a quick memory trick for this.',
  'Why are the other options less accurate?',
];

const GENERAL_PROMPTS = [
  'How should I prioritize studying this syllabus?',
  'Explain the hardest concept likely to appear on an exam.',
  'Quiz me with one rapid warm-up question.',
];

export function TutorDrawer({
  isOpen,
  onClose,
  messages,
  isLoading,
  error,
  context,
  onSendMessage,
  onRetryLast,
  onClearChat,
}: TutorDrawerProps) {
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [isOpen, messages.length, isLoading]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setDraft('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const trimmed = draft.trim();
      if (!trimmed || isLoading) return;
      onSendMessage(trimmed);
      setDraft('');
    }
  };

  const suggestions = context.currentQuestion ? STARTER_PROMPTS : GENERAL_PROMPTS;

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label="AI Tutor">
      {/* Subtle backdrop */}
      <button
        type="button"
        aria-label="Close AI Tutor drawer"
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/30 dark:bg-slate-950/60 backdrop-blur-[1px] cursor-default"
      />

      {/* Drawer Panel */}
      <aside className="relative w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/70 border border-sky-200/80 dark:border-sky-800/70 flex items-center justify-center text-sky-700 dark:text-sky-400 shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                AI Tutor
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Concise 2–4 sentence study answers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={onClearChat}
                aria-label="Clear tutor conversation"
                title="Clear conversation"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Tutor"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Grounding Context Strip */}
        {(context.fileName || context.currentQuestion || context.focusTopic) && (
          <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 space-y-1 shrink-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              Context{context.fileName ? ` · ${context.fileName}` : ''}
            </p>
            {context.currentQuestion ? (
              <p className="text-xs text-slate-800 dark:text-slate-200 line-clamp-2 leading-relaxed">
                {context.currentQuestion.question}
              </p>
            ) : context.focusTopic ? (
              <p className="text-xs text-slate-800 dark:text-slate-200 truncate">
                Topic: {context.focusTopic}
              </p>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {context.summaryContext
                  ? 'Grounded in your summarized syllabus units.'
                  : 'Ask any study question about your syllabus.'}
              </p>
            )}
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col justify-center space-y-5">
              <div className="space-y-1.5">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Ask anything about your syllabus
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Get clear, bite-sized explanations grounded in your summary notes and the current quiz question.
                </p>
              </div>

              <div className="space-y-2">
                {suggestions.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendMessage(prompt)}
                    disabled={isLoading}
                    className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 hover:border-sky-300 hover:bg-sky-50/50 dark:hover:border-sky-800 dark:hover:bg-sky-950/30 text-xs sm:text-sm text-slate-700 dark:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}
                >
                  {msg.contextLabel && isUser && (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 px-1 truncate max-w-[85%]">
                      {msg.contextLabel}
                    </span>
                  )}
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      isUser
                        ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950 font-medium'
                        : 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100 border border-slate-200/70 dark:border-slate-700/60'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })
          )}

          {isLoading && (
            <div className="flex items-start">
              <div className="rounded-xl px-4 py-3 bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/60 inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-sky-600 dark:text-sky-400" />
                <span>Thinking...</span>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 dark:border-rose-900/80 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-xs sm:text-sm text-rose-800 dark:text-rose-200 space-y-2"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <p className="leading-relaxed break-words">{error}</p>
              </div>
              <button
                type="button"
                onClick={onRetryLast}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry last question</span>
              </button>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0"
        >
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              placeholder="Ask a follow-up question..."
              aria-label="Message AI Tutor"
              className="flex-1 resize-none rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={!draft.trim() || isLoading}
              aria-label="Send message"
              className="h-11 w-11 inline-flex items-center justify-center rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            Press Enter to send · Shift+Enter for a new line
          </p>
        </form>
      </aside>
    </div>
  );
}
