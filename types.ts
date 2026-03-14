
export enum Level {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard'
}

export type Language = 'Tamil' | 'English';

export interface Question {
  id: string;
  question: string;
  options: string[];
  answer: number; // index of correct option
  category: string;
  level: Level;
  language: Language;
  explanation?: string;
}

export interface QuizResult {
  id: string;
  score: number;
  total: number;
  timeSpent: number;
  category: string;
  level: Level;
  language: Language;
  date: string;
  questions: Question[];
  userAnswers: Record<number, number>;
}

export type AppScreen = 'Home' | 'CategorySelect' | 'LevelSelect' | 'Quiz' | 'Prepare' | 'Results' | 'Settings' | 'History' | 'QuizBank';

export interface AppState {
  currentScreen: AppScreen;
  selectedLanguage: Language;
  selectedCategories?: string[];
  selectedLevel?: Level;
  selectedCount?: number;
  currentQuestions: Question[];
  lastResult?: QuizResult;
}
