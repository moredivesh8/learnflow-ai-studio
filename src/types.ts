export type Difficulty = 'Foundational' | 'Intermediate' | 'Advanced';

export interface QuizQuestion {
  id: string;
  difficulty: Difficulty;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  conceptTag: string;
}

export interface LessonModule {
  id: string;
  title: string;
  subtitle: string;
  progress: number;
  lastStudied: string;
  mentorNote: string;
  durationMins: number;
  sm2IntervalDays: number;
  contentMarkdown: string[];
  codeExample: string;
  questions: QuizQuestion[];
}

export interface CalendarSession {
  id: string;
  dayKey: string;
  timeRange: string;
  topOffsetPct: number;
  title: string;
  topicId: string;
  participants: string[];
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}
