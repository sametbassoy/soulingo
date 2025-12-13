export enum Screen {
  HOME = 'HOME',
  PRACTICE = 'PRACTICE',
  LESSON = 'LESSON',
  CHAT = 'CHAT',
  VOCAB = 'VOCAB'
}

export interface PronunciationResult {
  score: number;
  correct: string[];
  errors: string[];
  tips: string[];
  feedback: string;
}

export interface Lesson {
  title: string;
  content: string;
  vocabulary: { word: string; definition: string }[];
  examples: string[];
  exercises: string[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

export interface VocabCard {
  word: string;
  definition: string;
  example: string;
}

export interface GeminiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}