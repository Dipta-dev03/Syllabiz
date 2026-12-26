export const MAX_PDF_BYTES = 4 * 1024 * 1024; // 4 MB

export type QuizDifficulty = 'Easy' | 'Medium' | 'Hard';
export type QuizCount = 5 | 10 | 15;
export type ActiveTab = 'syllabus' | 'summarize' | 'quiz';

export interface UploadedPdf {
  name: string;
  size: number;
  base64: string;
  mimeType: 'application/pdf';
  uploadedAt: number;
}

export interface TopicSummary {
  topicTitle: string;
  keyTerms: string[];
  summaryPoints: string[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  contextLabel?: string;
}

export interface TutorContextPayload {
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

export interface ToastNotice {
  id: string;
  type: 'error' | 'info' | 'success';
  title: string;
  message: string;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
