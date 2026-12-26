import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Header } from './components/Header';
import { QuizView } from './components/QuizView';
import { SummarizeView } from './components/SummarizeView';
import { ToastStack } from './components/ToastStack';
import { TutorDrawer } from './components/TutorDrawer';
import { UploadView } from './components/UploadView';
import { formatBytes, MAX_PDF_BYTES } from './types';
import type {
  ActiveTab,
  QuizCount,
  QuizDifficulty,
  QuizQuestion,
  ToastNotice,
  TopicSummary,
  TutorContextPayload,
  TutorMessage,
  UploadedPdf,
} from './types';

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

async function parseErrorResponse(res: Response, fallback: string): Promise<string> {
  const text = await res.text().catch(() => '');
  if (text) {
    try {
      const json = JSON.parse(text) as { error?: string; message?: string };
      if (json?.error && typeof json.error === 'string') return json.error;
      if (json?.message && typeof json.message === 'string') return json.message;
    } catch {
      return text.slice(0, 260);
    }
  }
  return `${fallback} (HTTP ${res.status})`;
}

export default function App() {
  const replaceInputRef = useRef<HTMLInputElement>(null);

  // Theme state synced with <html class="dark">
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('syllabi-theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('syllabi-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [isDark]);

  // Core app state
  const [activeTab, setActiveTab] = useState<ActiveTab>('syllabus');
  const [pdf, setPdf] = useState<UploadedPdf | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Feature A: Summaries state
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summarizeError, setSummarizeError] = useState<string | null>(null);

  // Feature B: Quiz state
  const [numQuestions, setNumQuestions] = useState<QuizCount>(10);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('Medium');
  const [fullQuizQuestions, setFullQuizQuestions] = useState<QuizQuestion[]>([]);
  const [activeQuizQuestions, setActiveQuizQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [showQuizSummary, setShowQuizSummary] = useState(false);
  const [isRetryRound, setIsRetryRound] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  // Feature C: AI Tutor state
  const [isTutorOpen, setIsTutorOpen] = useState(false);
  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>([]);
  const [isTutorLoading, setIsTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [focusTopic, setFocusTopic] = useState<string | undefined>(undefined);
  const [explicitQuestionContext, setExplicitQuestionContext] = useState<{
    question: QuizQuestion;
    userSelectedIndex: number | null;
  } | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const pushToast = useCallback((type: ToastNotice['type'], title: string, message: string) => {
    const id = makeId();
    setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
    if (type !== 'error') {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    }
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Build concise summary context string for the AI Tutor
  const summaryContextText = useMemo(() => {
    if (topics.length === 0) return '';
    return topics
      .slice(0, 12)
      .map(
        (t, idx) =>
          `${idx + 1}. ${t.topicTitle} (Terms: ${t.keyTerms.join(', ')}): ${t.summaryPoints.slice(0, 3).join(' ')}`
      )
      .join('\n');
  }, [topics]);

  // Determine active tutor context automatically from view/selection
  const activeTutorContext: TutorContextPayload = useMemo(() => {
    const base: TutorContextPayload = {
      fileName: pdf?.name,
      summaryContext: summaryContextText || undefined,
      focusTopic,
    };

    if (explicitQuestionContext) {
      return {
        ...base,
        currentQuestion: {
          question: explicitQuestionContext.question.question,
          options: explicitQuestionContext.question.options,
          correctIndex: explicitQuestionContext.question.correctIndex,
          userSelectedIndex: explicitQuestionContext.userSelectedIndex,
          explanation: explicitQuestionContext.question.explanation,
        },
      };
    }

    if (activeTab === 'quiz' && !showQuizSummary && activeQuizQuestions[currentQuizIndex]) {
      const q = activeQuizQuestions[currentQuizIndex];
      const sel = answers[q.id];
      return {
        ...base,
        currentQuestion: {
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          userSelectedIndex: typeof sel === 'number' ? sel : null,
          explanation: q.explanation,
        },
      };
    }

    return base;
  }, [
    pdf?.name,
    summaryContextText,
    focusTopic,
    explicitQuestionContext,
    activeTab,
    showQuizSummary,
    activeQuizQuestions,
    currentQuizIndex,
    answers,
  ]);

  // Reset derived study states when PDF changes
  const resetStudyData = useCallback(() => {
    setTopics([]);
    setSummarizeError(null);
    setFullQuizQuestions([]);
    setActiveQuizQuestions([]);
    setAnswers({});
    setCurrentQuizIndex(0);
    setShowQuizSummary(false);
    setIsRetryRound(false);
    setQuizError(null);
    setTutorMessages([]);
    setTutorError(null);
    setFocusTopic(undefined);
    setExplicitQuestionContext(null);
  }, []);

  const handleFileSelected = useCallback(
    (file: File) => {
      setUploadError(null);

      const isPdfMime = file.type === 'application/pdf';
      const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
      if (!isPdfMime && !isPdfExt) {
        const msg = `"${file.name}" is not a PDF file. Please upload a valid .pdf syllabus document.`;
        setUploadError(msg);
        pushToast('error', 'Unsupported file format', msg);
        return;
      }

      if (file.size === 0) {
        const msg = `"${file.name}" appears to be empty (0 bytes). Please choose a valid syllabus PDF.`;
        setUploadError(msg);
        pushToast('error', 'Empty file', msg);
        return;
      }

      if (file.size > MAX_PDF_BYTES) {
        const msg = `"${file.name}" is ${formatBytes(file.size)}, which exceeds the 4.00 MB maximum file size limit. Please compress or split the PDF and try again.`;
        setUploadError(msg);
        pushToast('error', 'File exceeds 4 MB limit', msg);
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => {
        const msg = `Could not read "${file.name}" from your device. Please try uploading it again.`;
        setUploadError(msg);
        pushToast('error', 'File read error', msg);
      };
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const commaIdx = result.indexOf(',');
        const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;

        if (!base64) {
          const msg = `Failed to encode "${file.name}". Please try another PDF file.`;
          setUploadError(msg);
          pushToast('error', 'Encoding error', msg);
          return;
        }

        resetStudyData();
        setPdf({
          name: file.name,
          size: file.size,
          base64,
          mimeType: 'application/pdf',
          uploadedAt: Date.now(),
        });
        pushToast('success', 'Syllabus uploaded', `${file.name} (${formatBytes(file.size)}) is ready.`);
      };
      reader.readAsDataURL(file);
    },
    [pushToast, resetStudyData]
  );

  const handleReplaceInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelected(file);
    }
    e.target.value = '';
  };

  const handleRemovePdf = useCallback(() => {
    setPdf(null);
    setUploadError(null);
    resetStudyData();
    setActiveTab('syllabus');
  }, [resetStudyData]);

  const handleSelectTab = useCallback(
    (tab: ActiveTab) => {
      if (tab !== 'syllabus' && !pdf) {
        pushToast('info', 'Upload a syllabus first', 'Add a PDF file (up to 4 MB) to unlock summaries and quizzes.');
        setActiveTab('syllabus');
        return;
      }
      setActiveTab(tab);
    },
    [pdf, pushToast]
  );

  // Feature A API Call
  const handleGenerateSummary = useCallback(async () => {
    if (!pdf || isSummarizing) return;
    setIsSummarizing(true);
    setSummarizeError(null);

    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64: pdf.base64,
          fileName: pdf.name,
          mimeType: pdf.mimeType,
        }),
      });

      if (!res.ok) {
        const message = await parseErrorResponse(res, 'Failed to summarize syllabus PDF');
        throw new Error(message);
      }

      const data = (await res.json()) as { topics?: TopicSummary[] };
      if (!Array.isArray(data.topics) || data.topics.length === 0) {
        throw new Error('No syllabus topics were returned by the server.');
      }

      setTopics(data.topics);
      pushToast('success', 'Summary complete', `Extracted ${data.topics.length} syllabus units.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected error while summarizing the PDF.';
      setSummarizeError(message);
      pushToast('error', 'Summarization failed', message);
    } finally {
      setIsSummarizing(false);
    }
  }, [pdf, isSummarizing, pushToast]);

  // Feature B API Call
  const handleGenerateQuiz = useCallback(async () => {
    if (!pdf || isGeneratingQuiz) return;
    setIsGeneratingQuiz(true);
    setQuizError(null);
    setShowQuizSummary(false);
    setExplicitQuestionContext(null);

    try {
      const res = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64: pdf.base64,
          fileName: pdf.name,
          mimeType: pdf.mimeType,
          numQuestions,
          difficulty,
          topicsContext: topics.map((t) => t.topicTitle),
        }),
      });

      if (!res.ok) {
        const message = await parseErrorResponse(res, 'Failed to generate quiz');
        throw new Error(message);
      }

      const data = (await res.json()) as {
        questions?: Array<{
          question: string;
          options: [string, string, string, string];
          correctIndex: number;
          explanation: string;
        }>;
      };

      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error('No quiz questions were returned by the server.');
      }

      const withIds: QuizQuestion[] = data.questions.map((q, idx) => ({
        ...q,
        id: `q-${Date.now()}-${idx}`,
      }));

      setFullQuizQuestions(withIds);
      setActiveQuizQuestions(withIds);
      setAnswers({});
      setCurrentQuizIndex(0);
      setIsRetryRound(false);
      pushToast('success', 'Quiz ready', `Generated ${withIds.length} ${difficulty.toLowerCase()} questions.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected error while generating the quiz.';
      setQuizError(message);
      pushToast('error', 'Quiz generation failed', message);
    } finally {
      setIsGeneratingQuiz(false);
    }
  }, [pdf, isGeneratingQuiz, numQuestions, difficulty, topics, pushToast]);

  const handleSelectOption = useCallback((questionId: string, optionIndex: number) => {
    setAnswers((prev) => {
      if (typeof prev[questionId] === 'number') return prev;
      return { ...prev, [questionId]: optionIndex };
    });
  }, []);

  const handleRetryMissed = useCallback(() => {
    const missed = activeQuizQuestions.filter((q) => answers[q.id] !== q.correctIndex);
    if (missed.length === 0) return;
    setActiveQuizQuestions(missed);
    setAnswers({});
    setCurrentQuizIndex(0);
    setShowQuizSummary(false);
    setIsRetryRound(true);
    setExplicitQuestionContext(null);
  }, [activeQuizQuestions, answers]);

  const handleRetakeFull = useCallback(() => {
    setActiveQuizQuestions(fullQuizQuestions);
    setAnswers({});
    setCurrentQuizIndex(0);
    setShowQuizSummary(false);
    setIsRetryRound(false);
    setExplicitQuestionContext(null);
  }, [fullQuizQuestions]);

  // Feature C API Call
  const sendTutorRequest = useCallback(
    async (historyToSend: TutorMessage[], contextOverride?: TutorContextPayload) => {
      setIsTutorLoading(true);
      setTutorError(null);

      try {
        const res = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: historyToSend.map((m) => ({ role: m.role, content: m.content })),
            context: contextOverride ?? activeTutorContext,
          }),
        });

        if (!res.ok) {
          const message = await parseErrorResponse(res, 'AI Tutor request failed');
          throw new Error(message);
        }

        const data = (await res.json()) as { reply?: string };
        if (!data.reply || !data.reply.trim()) {
          throw new Error('The AI Tutor returned an empty response.');
        }

        const assistantMsg: TutorMessage = {
          id: makeId(),
          role: 'assistant',
          content: data.reply.trim(),
          timestamp: Date.now(),
        };
        setTutorMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to reach AI Tutor right now.';
        setTutorError(message);
        pushToast('error', 'AI Tutor error', message);
      } finally {
        setIsTutorLoading(false);
      }
    },
    [activeTutorContext, pushToast]
  );

  const handleSendTutorMessage = useCallback(
    (content: string, contextLabel?: string, contextOverride?: TutorContextPayload) => {
      const userMsg: TutorMessage = {
        id: makeId(),
        role: 'user',
        content,
        timestamp: Date.now(),
        contextLabel,
      };
      const nextHistory = [...tutorMessages, userMsg];
      setTutorMessages(nextHistory);
      void sendTutorRequest(nextHistory, contextOverride);
    },
    [tutorMessages, sendTutorRequest]
  );

  const handleRetryLastTutor = useCallback(() => {
    if (tutorMessages.length === 0 || isTutorLoading) return;
    void sendTutorRequest(tutorMessages);
  }, [tutorMessages, isTutorLoading, sendTutorRequest]);

  const handleExplainQuestion = useCallback(
    (question: QuizQuestion, userSelectedIndex: number | null) => {
      setExplicitQuestionContext({ question, userSelectedIndex });
      setFocusTopic(undefined);
      setIsTutorOpen(true);

      const contextOverride: TutorContextPayload = {
        fileName: pdf?.name,
        summaryContext: summaryContextText || undefined,
        currentQuestion: {
          question: question.question,
          options: question.options,
          correctIndex: question.correctIndex,
          userSelectedIndex,
          explanation: question.explanation,
        },
      };

      const prompt =
        typeof userSelectedIndex === 'number' && userSelectedIndex !== question.correctIndex
          ? 'Explain clearly why my choice is incorrect and why the correct answer is right.'
          : 'Explain why this answer is correct and the key concept to remember for an exam.';

      const shortQ = question.question.length > 56 ? `${question.question.slice(0, 56)}…` : question.question;
      handleSendTutorMessage(prompt, `Re: ${shortQ}`, contextOverride);
    },
    [pdf?.name, summaryContextText, handleSendTutorMessage]
  );

  const handleAskTutorAboutTopic = useCallback(
    (topic: TopicSummary, prompt?: string) => {
      setExplicitQuestionContext(null);
      setFocusTopic(topic.topicTitle);
      setIsTutorOpen(true);

      if (prompt) {
        const contextOverride: TutorContextPayload = {
          fileName: pdf?.name,
          summaryContext: summaryContextText || undefined,
          focusTopic: topic.topicTitle,
        };
        handleSendTutorMessage(prompt, `Topic: ${topic.topicTitle}`, contextOverride);
      }
    },
    [pdf?.name, summaryContextText, handleSendTutorMessage]
  );

  const handleGoToSummarize = useCallback(() => {
    setActiveTab('summarize');
    if (topics.length === 0 && pdf && !isSummarizing) {
      void handleGenerateSummary();
    }
  }, [topics.length, pdf, isSummarizing, handleGenerateSummary]);

  const handleGoToQuiz = useCallback(() => {
    setActiveTab('quiz');
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <input
        ref={replaceInputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleReplaceInputChange}
        className="hidden"
        aria-label="Replace syllabus PDF"
      />

      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        hasPdf={Boolean(pdf)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        isTutorOpen={isTutorOpen}
        onToggleTutor={() => setIsTutorOpen((prev) => !prev)}
      />

      <main className="flex-1">
        {activeTab === 'syllabus' && (
          <UploadView
            pdf={pdf}
            uploadError={uploadError}
            hasTopics={topics.length > 0}
            hasQuiz={fullQuizQuestions.length > 0}
            onFileSelected={handleFileSelected}
            onClearError={() => setUploadError(null)}
            onGoToSummarize={handleGoToSummarize}
            onGoToQuiz={handleGoToQuiz}
            onRemovePdf={handleRemovePdf}
          />
        )}

        {activeTab === 'summarize' && pdf && (
          <SummarizeView
            pdf={pdf}
            topics={topics}
            isLoading={isSummarizing}
            error={summarizeError}
            onGenerateSummary={() => void handleGenerateSummary()}
            onAskTutorAboutTopic={handleAskTutorAboutTopic}
            onGoToQuiz={handleGoToQuiz}
            onReplacePdf={() => replaceInputRef.current?.click()}
            onRemovePdf={handleRemovePdf}
          />
        )}

        {activeTab === 'quiz' && pdf && (
          <QuizView
            pdf={pdf}
            numQuestions={numQuestions}
            difficulty={difficulty}
            onChangeNumQuestions={setNumQuestions}
            onChangeDifficulty={setDifficulty}
            questions={activeQuizQuestions}
            answers={answers}
            currentIndex={currentQuizIndex}
            showSummary={showQuizSummary}
            isRetryRound={isRetryRound}
            isLoading={isGeneratingQuiz}
            error={quizError}
            onGenerateQuiz={() => void handleGenerateQuiz()}
            onSelectOption={handleSelectOption}
            onGoToIndex={setCurrentQuizIndex}
            onFinishQuiz={() => setShowQuizSummary(true)}
            onRetryMissed={handleRetryMissed}
            onRetakeFull={handleRetakeFull}
            onExplainQuestion={handleExplainQuestion}
            onReplacePdf={() => replaceInputRef.current?.click()}
            onRemovePdf={handleRemovePdf}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800/80 py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>
            <span className="font-medium text-slate-700 dark:text-slate-300">Syllabiz</span>
            <span className="md:hidden"> · Developed by Dipta</span>
          </span>
          <span>Maximum upload size: 4.00 MB</span>
        </div>
      </footer>

      <TutorDrawer
        isOpen={isTutorOpen}
        onClose={() => setIsTutorOpen(false)}
        messages={tutorMessages}
        isLoading={isTutorLoading}
        error={tutorError}
        context={activeTutorContext}
        onSendMessage={(content) => handleSendTutorMessage(content)}
        onRetryLast={handleRetryLastTutor}
        onClearChat={() => {
          setTutorMessages([]);
          setTutorError(null);
        }}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
