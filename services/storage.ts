
import { Question, Level, Language, QuizResult } from '../types';

const DB_KEY = 'saf_quiz_local_v1';
const HISTORY_KEY = 'saf_quiz_history_v1';
const UPDATES_KEY = 'saf_quiz_updates_v1';
const CATEGORIES_KEY = 'saf_quiz_categories_v1';

const normalize = (str: any) => (str || '').toString().trim().toLowerCase();

const getQuestionLevel = (q: Question): Level => {
  const lvl = normalize(q.level);
  if (lvl.includes('easy') || lvl.includes('simple') || lvl.includes('basic')) return Level.EASY;
  if (lvl.includes('hard') || lvl.includes('difficult') || lvl.includes('adv')) return Level.HARD;
  return Level.MEDIUM;
};

const getQuestionLanguage = (q: Question): Language => {
  const lang = normalize(q.language);
  return lang === 'tamil' ? 'Tamil' : 'English';
};

export const storageService = {
  async getCategories(): Promise<string[]> {
    const data = localStorage.getItem(CATEGORIES_KEY);
    // Removed preset categories. If empty, return an empty array.
    return data ? JSON.parse(data) : [];
  },

  async saveCategories(categories: string[]): Promise<void> {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
  },

  async renameCategory(oldName: string, newName: string): Promise<void> {
    const cats = await this.getCategories();
    const index = cats.indexOf(oldName);
    if (index !== -1) {
      cats[index] = newName;
      await this.saveCategories(cats);
    }

    // Update questions
    const questions = await this.getAllQuestions();
    let changed = false;
    questions.forEach(q => {
      if (q.category === oldName) {
        q.category = newName;
        changed = true;
      }
    });
    if (changed) localStorage.setItem(DB_KEY, JSON.stringify(questions));

    // Update results
    const results = await this.getHistory();
    let resChanged = false;
    results.forEach(r => {
      if (r.category === oldName) {
        r.category = newName;
        resChanged = true;
      }
    });
    if (resChanged) localStorage.setItem(HISTORY_KEY, JSON.stringify(results));

    // Update updates log
    const updates = JSON.parse(localStorage.getItem(UPDATES_KEY) || '{}');
    if (updates[oldName]) {
      updates[newName] = updates[oldName];
      delete updates[oldName];
      localStorage.setItem(UPDATES_KEY, JSON.stringify(updates));
    }
  },

  async addCategory(name: string): Promise<void> {
    const cats = await this.getCategories();
    if (!cats.includes(name)) {
      cats.push(name);
      await this.saveCategories(cats);
    }
  },

  async saveQuestions(questions: Question[]): Promise<number> {
    const existing = await this.getAllQuestions();
    const newQuestions = questions.filter(nq => 
      !existing.some(eq => normalize(eq.question) === normalize(nq.question))
    );

    if (newQuestions.length === 0) return 0;

    const questionsWithIds = newQuestions.map(q => {
      // Normalize level to Easy, Medium, or Hard
      let lvl = normalize(q.level);
      if (lvl.includes('easy') || lvl.includes('simple') || lvl.includes('basic')) lvl = 'Easy';
      else if (lvl.includes('hard') || lvl.includes('difficult') || lvl.includes('adv')) lvl = 'Hard';
      else lvl = 'Medium';

      // Normalize language
      const lang = normalize(q.language) === 'tamil' ? 'Tamil' : 'English';

      return {
        ...q,
        level: lvl,
        language: lang,
        id: q.id || `q-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`
      };
    });

    const updated = [...existing, ...questionsWithIds];
    localStorage.setItem(DB_KEY, JSON.stringify(updated));

    // Ensure categories exist
    const cats = await this.getCategories();
    let catsAdded = false;
    questionsWithIds.forEach(q => {
      if (!cats.includes(q.category)) {
        cats.push(q.category);
        catsAdded = true;
      }
    });
    if (catsAdded) await this.saveCategories(cats);

    // Update 'Recently Added' timestamps
    const updateLog: Record<string, number> = JSON.parse(localStorage.getItem(UPDATES_KEY) || '{}');
    questionsWithIds.forEach(q => {
      updateLog[q.category] = Date.now();
    });
    localStorage.setItem(UPDATES_KEY, JSON.stringify(updateLog));

    return questionsWithIds.length;
  },

  async getAllQuestions(): Promise<Question[]> {
    const data = localStorage.getItem(DB_KEY);
    return data ? JSON.parse(data) : [];
  },

  async getAttemptedQuestionIds(): Promise<Set<string>> {
    const history = await this.getHistory();
    const ids = new Set<string>();
    history.forEach(attempt => {
      attempt.questions.forEach(q => ids.add(q.id));
    });
    return ids;
  },

  async getQuestions(category: string, level: Level, language: Language): Promise<Question[]> {
    const all = await this.getAllQuestions();
    const attemptedIds = await this.getAttemptedQuestionIds();
    const targetLang = normalize(language);
    const targetLevel = normalize(level);

    return all.filter(q => 
      normalize(q.category) === normalize(category) && 
      normalize(getQuestionLevel(q)) === targetLevel && 
      normalize(getQuestionLanguage(q)) === targetLang &&
      !attemptedIds.has(q.id)
    );
  },

  async getAllQuestionsByCriteria(category: string, level: Level, language: Language): Promise<Question[]> {
    const all = await this.getAllQuestions();
    const targetLang = normalize(language);
    const targetLevel = normalize(level);
    
    return all.filter(q => 
      normalize(q.category) === normalize(category) && 
      normalize(getQuestionLevel(q)) === targetLevel && 
      normalize(getQuestionLanguage(q)) === targetLang
    );
  },

  async saveAttempt(result: QuizResult): Promise<void> {
    const history = await this.getHistory();
    localStorage.setItem(HISTORY_KEY, JSON.stringify([result, ...history]));
  },

  async getHistory(): Promise<QuizResult[]> {
    const data = localStorage.getItem(HISTORY_KEY);
    return data ? JSON.parse(data) : [];
  },

  async clearHistory(): Promise<void> {
    localStorage.removeItem(HISTORY_KEY);
  },

  async getStats(language?: Language): Promise<{
    categoryCounts: Record<string, { total: number; fresh: number }>;
    totalFresh: number;
    lastUpdated: Record<string, number>;
    languageBreakdown: Record<string, Record<Language, number>>;
  }> {
    const all = await this.getAllQuestions();
    const attemptedIds = await this.getAttemptedQuestionIds();
    const targetLang = language ? normalize(language) : null;
    const lastUpdated = JSON.parse(localStorage.getItem(UPDATES_KEY) || '{}');
    const categories = await this.getCategories();
    
    const stats: Record<string, { total: number; fresh: number }> = {};
    const breakdown: Record<string, Record<Language, number>> = {};
    let totalFresh = 0;

    categories.forEach(cat => {
      stats[cat] = { total: 0, fresh: 0 };
      breakdown[cat] = { 'English': 0, 'Tamil': 0 };
    });

    all.forEach(q => {
      const qLang = getQuestionLanguage(q);
      const cat = q.category;
      
      if (!breakdown[cat]) breakdown[cat] = { 'English': 0, 'Tamil': 0 };
      breakdown[cat][qLang]++;

      if (!targetLang || normalize(qLang) === targetLang) {
        if (!stats[cat]) stats[cat] = { total: 0, fresh: 0 };
        stats[cat].total++;
        if (!attemptedIds.has(q.id)) {
          stats[cat].fresh++;
          totalFresh++;
        }
      }
    });

    return { categoryCounts: stats, totalFresh, lastUpdated, languageBreakdown: breakdown };
  },

  async clearQuestions(category: string, language?: Language): Promise<void> {
    const all = await this.getAllQuestions();
    const targetLang = language ? normalize(language) : null;

    const filtered = all.filter(q => {
      const isCat = normalize(q.category) === normalize(category);
      const qLang = getQuestionLanguage(q);
      const isLang = targetLang ? normalize(qLang) === targetLang : true;
      return !(isCat && isLang);
    });
    localStorage.setItem(DB_KEY, JSON.stringify(filtered));

    // If category is now empty across all languages, remove it from categories list
    const remainingInCat = filtered.filter(q => normalize(q.category) === normalize(category));
    if (remainingInCat.length === 0) {
      const cats = await this.getCategories();
      const updatedCats = cats.filter(c => normalize(c) !== normalize(category));
      await this.saveCategories(updatedCats);
      
      // Also clean up update log
      const updates = JSON.parse(localStorage.getItem(UPDATES_KEY) || '{}');
      if (updates[category]) {
        delete updates[category];
        localStorage.setItem(UPDATES_KEY, JSON.stringify(updates));
      }
    }
  },

  shuffle<T>(array: T[]): T[] {
    return [...array].sort(() => Math.random() - 0.5);
  }
};
