import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_PDF_BYTES = 4 * 1024 * 1024; // 4 MB exact limit
const GEMINI_MODEL = 'gemini-helium';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface TopicSummaryResult {
  topicTitle: string;
  keyTerms: string[];
  summaryPoints: string[];
}

interface QuizQuestionResult {
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

interface TutorMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

interface TutorContextInput {
  fileName?: string;
  summaryContext?: string;
  focusTopic?: string;
  currentQuestion?: {
    question: string;
    options: string[];
    correctIndex: number;
    userSelectedIndex?: number | null;
    explanation: string;
  };
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function assertApiKeyConfigured(): void {
  if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_API_KEY.trim()) {
    throw new HttpError(
      500,
      'GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets and try again.'
    );
  }
}

function validateAndNormalizePdfBase64(rawBase64: unknown, mimeType?: unknown): string {
  if (typeof rawBase64 !== 'string' || rawBase64.trim().length === 0) {
    throw new HttpError(400, 'No PDF data received. Please upload a valid syllabus PDF file.');
  }

  if (mimeType !== undefined && mimeType !== 'application/pdf') {
    throw new HttpError(400, 'Invalid file type. Only application/pdf files are supported.');
  }

  const cleaned = rawBase64.replace(/^data:application\/pdf;base64,/i, '').replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) {
    throw new HttpError(400, 'The uploaded PDF data is corrupted or not valid base64.');
  }

  const buffer = Buffer.from(cleaned, 'base64');
  if (buffer.byteLength === 0) {
    throw new HttpError(400, 'The uploaded PDF file appears to be empty.');
  }

  if (buffer.byteLength > MAX_PDF_BYTES) {
    const sizeMb = (buffer.byteLength / (1024 * 1024)).toFixed(2);
    throw new HttpError(
      413,
      `PDF file is ${sizeMb} MB, which exceeds the 4.00 MB maximum file size limit.`
    );
  }

  // Validate PDF magic header ("%PDF-") in the first 1024 bytes
  const headerSlice = buffer.subarray(0, 1024).toString('latin1');
  if (!headerSlice.includes('%PDF-')) {
    throw new HttpError(
      400,
      'The uploaded file does not appear to be a valid PDF document (missing %PDF header).'
    );
  }

  return cleaned;
}

function extractErrorDetails(err: unknown): { status: number; message: string } {
  if (err instanceof HttpError) {
    return { status: err.status, message: err.message };
  }

  const anyErr = err as {
    status?: number;
    statusCode?: number;
    message?: string;
    error?: { code?: number; status?: string; message?: string };
  };

  const rawStatus = anyErr?.status || anyErr?.statusCode || anyErr?.error?.code;
  const rawMessage =
    anyErr?.error?.message ||
    anyErr?.message ||
    'An unexpected error occurred while calling the Gemini API.';

  const status = typeof rawStatus === 'number' && rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;

  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || status === 403) {
    return {
      status,
      message: `${rawMessage} Please check your GEMINI_API_KEY in Settings > Secrets.`,
    };
  }

  if (rawMessage.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message: `${rawMessage} Rate limit or quota exceeded — please wait briefly or check billing in Settings > Secrets.`,
    };
  }

  return { status, message: rawMessage };
}

function isTransientError(err: unknown): boolean {
  const anyErr = err as { status?: number; statusCode?: number; message?: string };
  const status = anyErr?.status || anyErr?.statusCode;
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = String(anyErr?.message || '').toLowerCase();
  return msg.includes('timeout') || msg.includes('econnreset') || msg.includes('fetch failed') || msg.includes('temporarily unavailable');
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries && isTransientError(err)) {
        const delayMs = 600 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function safeParseJson<T>(rawText: string | undefined, fallbackLabel: string): T {
  if (!rawText || !rawText.trim()) {
    throw new HttpError(502, `Gemini returned an empty response when generating ${fallbackLabel}. Please try again.`);
  }
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new HttpError(
      502,
      `Gemini returned malformed JSON for ${fallbackLabel}. Raw snippet: ${cleaned.slice(0, 180)}`
    );
  }
}

const app = express();
app.use(express.json({ limit: '10mb' }));

// Feature A: Topic-by-Topic PDF Summarizer
app.post('/api/summarize', async (req: Request, res: Response) => {
  try {
    assertApiKeyConfigured();
    const { fileBase64, fileName, mimeType } = req.body ?? {};
    const normalizedPdf = validateAndNormalizePdfBase64(fileBase64, mimeType);
    const safeName = typeof fileName === 'string' && fileName.trim() ? fileName.trim() : 'syllabus.pdf';

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: GEMINI_MODEL,
        store: false,
        system_instruction:
          'You are an expert academic curriculum analyst. Read the entire attached PDF natively (including tables, schedules, multi-column layouts, footnotes, and scanned pages). Break the syllabus strictly into its logical units, chapters, modules, or topics in chronological/logical order. Never fabricate topics that are not supported by the PDF.',
        input: [
          {
            type: 'document',
            mime_type: 'application/pdf',
            data: normalizedPdf,
          },
          {
            type: 'text',
            text: `Analyze the syllabus document "${safeName}" and break it down into its logical topics, units, or chapters. For each topic, return:
- topicTitle: clear, concise unit/topic title
- keyTerms: 4 to 8 important terms, concepts, formulas, or keywords found in that topic
- summaryPoints: 3 to 5 concise, high-signal, exam-relevant bullet points summarizing what students need to learn.`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                topicTitle: {
                  type: 'string',
                  description: 'Clear title of the logical syllabus unit, module, or chapter.',
                },
                keyTerms: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Between 4 and 8 important terms or key concepts from this topic.',
                },
                summaryPoints: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Between 3 and 5 concise, exam-relevant bullet points summarizing this topic.',
                },
              },
              required: ['topicTitle', 'keyTerms', 'summaryPoints'],
            },
          },
        },
      })
    );

    const parsed = safeParseJson<unknown>(interaction.output_text, 'topic summaries');
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new HttpError(
        502,
        'Gemini could not extract any syllabus topics from this PDF. Ensure the document contains readable course material.'
      );
    }

    const topics: TopicSummaryResult[] = parsed
      .map((item) => {
        const record = item as Record<string, unknown>;
        const topicTitle = typeof record.topicTitle === 'string' ? record.topicTitle.trim() : '';
        const keyTerms = Array.isArray(record.keyTerms)
          ? record.keyTerms.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).map((t) => t.trim())
          : [];
        const summaryPoints = Array.isArray(record.summaryPoints)
          ? record.summaryPoints.filter((p): p is string => typeof p === 'string' && p.trim().length > 0).map((p) => p.trim())
          : [];
        return { topicTitle, keyTerms, summaryPoints };
      })
      .filter((topic) => topic.topicTitle.length > 0 && topic.summaryPoints.length > 0);

    if (topics.length === 0) {
      throw new HttpError(502, 'Gemini returned topic objects without valid titles or summary points. Please try again.');
    }

    res.json({ topics });
  } catch (err) {
    const details = extractErrorDetails(err);
    console.error('[/api/summarize error]', details.status, details.message);
    res.status(details.status).json({ error: details.message });
  }
});

// Feature B: AI Quiz Generator
app.post('/api/quiz', async (req: Request, res: Response) => {
  try {
    assertApiKeyConfigured();
    const { fileBase64, fileName, mimeType, numQuestions, difficulty, topicsContext } = req.body ?? {};
    const normalizedPdf = validateAndNormalizePdfBase64(fileBase64, mimeType);
    const safeName = typeof fileName === 'string' && fileName.trim() ? fileName.trim() : 'syllabus.pdf';

    const validCounts = new Set([5, 10, 15]);
    const count = Number(numQuestions);
    if (!validCounts.has(count)) {
      throw new HttpError(400, 'Invalid question count. Please select 5, 10, or 15 questions.');
    }

    const validDifficulties = new Set(['Easy', 'Medium', 'Hard']);
    if (typeof difficulty !== 'string' || !validDifficulties.has(difficulty)) {
      throw new HttpError(400, 'Invalid difficulty. Please select Easy, Medium, or Hard.');
    }

    const topicHint =
      Array.isArray(topicsContext) && topicsContext.length > 0
        ? `Spread coverage broadly across these syllabus topics where appropriate: ${topicsContext
            .filter((t): t is string => typeof t === 'string')
            .slice(0, 20)
            .join('; ')}.`
        : 'Distribute questions evenly across the syllabus sections, tables, readings, and learning objectives.';

    const difficultyGuidance =
      difficulty === 'Easy'
        ? 'Focus on foundational recall, core definitions, course structure, and direct facts explicitly stated in the PDF.'
        : difficulty === 'Medium'
          ? 'Focus on conceptual understanding, relationships between topics, comparisons, and applied comprehension grounded in the PDF.'
          : 'Focus on analytical synthesis, challenging exam-style distinctions, edge cases, multi-concept application, and nuanced details found in the PDF.';

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: GEMINI_MODEL,
        store: false,
        system_instruction:
          'You are a university professor writing a rigorous, fair, exam-relevant multiple-choice quiz strictly grounded in the attached syllabus PDF (including tables, schedules, multi-column text, and scanned pages). Never invent facts absent from the PDF. Every question must have exactly 4 distinct options, a single unambiguous correct answer, and a concise 2-3 sentence explanation.',
        input: [
          {
            type: 'document',
            mime_type: 'application/pdf',
            data: normalizedPdf,
          },
          {
            type: 'text',
            text: `Generate exactly ${count} multiple-choice questions at "${difficulty}" difficulty based strictly on "${safeName}".
${difficultyGuidance}
${topicHint}
Vary the position of the correct option fairly across indices 0, 1, 2, and 3. Do not include option letter prefixes like "A." or "B)" inside the option strings.`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                question: {
                  type: 'string',
                  description: 'Exam-relevant multiple-choice question grounded strictly in the PDF.',
                },
                options: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Exactly 4 distinct plausible answer choices without letter prefixes.',
                },
                correctIndex: {
                  type: 'integer',
                  description: 'Zero-based index (0, 1, 2, or 3) of the single correct option.',
                },
                explanation: {
                  type: 'string',
                  description: 'Concise 2-3 sentence breakdown of why the correct option is right according to the PDF.',
                },
              },
              required: ['question', 'options', 'correctIndex', 'explanation'],
            },
          },
        },
      })
    );

    const parsed = safeParseJson<unknown>(interaction.output_text, 'quiz questions');
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new HttpError(502, 'Gemini did not return any quiz questions. Please try again.');
    }

    const questions: QuizQuestionResult[] = parsed
      .map((item) => {
        const record = item as Record<string, unknown>;
        const question = typeof record.question === 'string' ? record.question.trim() : '';
        const optionsRaw = Array.isArray(record.options)
          ? record.options.filter((o): o is string => typeof o === 'string' && o.trim().length > 0).map((o) => o.trim())
          : [];
        const correctIndex = Number(record.correctIndex);
        const explanation = typeof record.explanation === 'string' ? record.explanation.trim() : '';

        if (
          !question ||
          optionsRaw.length !== 4 ||
          !Number.isInteger(correctIndex) ||
          correctIndex < 0 ||
          correctIndex > 3 ||
          !explanation
        ) {
          return null;
        }

        return {
          question,
          options: [optionsRaw[0], optionsRaw[1], optionsRaw[2], optionsRaw[3]] as [string, string, string, string],
          correctIndex,
          explanation,
        };
      })
      .filter((q): q is QuizQuestionResult => q !== null);

    if (questions.length === 0) {
      throw new HttpError(
        502,
        'Gemini returned quiz questions that did not match the required 4-option format. Please regenerate.'
      );
    }

    res.json({ questions });
  } catch (err) {
    const details = extractErrorDetails(err);
    console.error('[/api/quiz error]', details.status, details.message);
    res.status(details.status).json({ error: details.message });
  }
});

// Feature C: Built-in AI Study Tutor Chatbot
app.post('/api/tutor', async (req: Request, res: Response) => {
  try {
    assertApiKeyConfigured();
    const { messages, context } = (req.body ?? {}) as {
      messages?: TutorMessageInput[];
      context?: TutorContextInput;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      throw new HttpError(400, 'Please enter a question for the AI Tutor.');
    }

    const sanitizedMessages = messages
      .filter(
        (m): m is TutorMessageInput =>
          (m?.role === 'user' || m?.role === 'assistant') &&
          typeof m?.content === 'string' &&
          m.content.trim().length > 0
      )
      .slice(-16)
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 4000),
      }));

    if (sanitizedMessages.length === 0 || sanitizedMessages[sanitizedMessages.length - 1].role !== 'user') {
      throw new HttpError(400, 'The latest tutor message must be a non-empty user question.');
    }

    const contextSections: string[] = [];
    if (context?.fileName) {
      contextSections.push(`Active syllabus PDF: ${context.fileName}`);
    }
    if (context?.focusTopic) {
      contextSections.push(`Student is currently focusing on topic: ${context.focusTopic}`);
    }
    if (context?.summaryContext) {
      contextSections.push(`Syllabus summary context:\n${context.summaryContext.slice(0, 4500)}`);
    }
    if (context?.currentQuestion) {
      const q = context.currentQuestion;
      const letters = ['A', 'B', 'C', 'D'];
      const formattedOptions = q.options
        .slice(0, 4)
        .map((opt, idx) => `  ${letters[idx]}. ${opt}`)
        .join('\n');
      const correctLabel = letters[q.correctIndex] ?? String(q.correctIndex);
      const selectedLabel =
        typeof q.userSelectedIndex === 'number' && q.userSelectedIndex >= 0 && q.userSelectedIndex < 4
          ? `${letters[q.userSelectedIndex]}. ${q.options[q.userSelectedIndex]}`
          : 'Not answered yet';

      contextSections.push(
        `Current quiz question:\nQuestion: ${q.question}\nOptions:\n${formattedOptions}\nCorrect answer: ${correctLabel}. ${q.options[q.correctIndex] ?? ''}\nStudent's selected answer: ${selectedLabel}\nQuiz explanation: ${q.explanation}`
      );
    }

    const systemInstruction = [
      'You are Syllabiz AI Tutor, a clear, supportive, and sharp academic study assistant.',
      'STRICT BREVITY RULE: Answer every follow-up question concisely in 2 to 4 direct, easy-to-read sentences.',
      'Ground your answer in the provided syllabus summary and current quiz question context whenever available.',
      'If the student asks about something outside the supplied context, briefly note that it is not in the excerpt and offer a helpful study tip or foundational intuition.',
      'Use plain, clear student-friendly prose with zero fluff or greetings.',
      contextSections.length > 0 ? `\n--- STUDY CONTEXT ---\n${contextSections.join('\n\n')}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    // Stateless multi-turn step replay (store: false)
    const inputPayload = sanitizedMessages.map((msg) =>
      msg.role === 'user'
        ? {
            type: 'user_input' as const,
            content: [{ type: 'text' as const, text: msg.content }],
          }
        : {
            type: 'model_output' as const,
            content: [{ type: 'text' as const, text: msg.content }],
          }
    );

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: GEMINI_MODEL,
        store: false,
        system_instruction: systemInstruction,
        input: inputPayload,
      })
    );

    const reply = interaction.output_text?.trim();
    if (!reply) {
      throw new HttpError(502, 'Gemini returned an empty tutor response. Please try asking again.');
    }

    res.json({ reply });
  } catch (err) {
    const details = extractErrorDetails(err);
    console.error('[/api/tutor error]', details.status, details.message);
    res.status(details.status).json({ error: details.message });
  }
});

// Return JSON errors for malformed bodies or payload-too-large errors (never HTML)
app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith('/api/')) {
    const anyErr = err as { type?: string; status?: number; message?: string };
    if (anyErr?.type === 'entity.too.large' || anyErr?.status === 413) {
      res.status(413).json({
        error: 'Upload payload is too large. Please upload a syllabus PDF under the 4 MB maximum file size.',
      });
      return;
    }
    const status = typeof anyErr?.status === 'number' ? anyErr.status : 400;
    res.status(status).json({ error: anyErr?.message || 'Invalid API request payload.' });
    return;
  }
  next(err);
});

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req: Request, res: Response, next: NextFunction) => {
        if (req.path.startsWith('/api/')) {
          next();
          return;
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Syllabiz server running on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export default app;
