
import React, { useState, useEffect, useMemo } from 'react';
import { AppScreen, Language, Level } from '../types';
import { ChevronDownIcon, AddQuestionIcon, QuizBankIcon } from '../constants';
import { storageService } from '../services/storage';

interface HomeProps {
  onNavigate: (screen: AppScreen, extra?: any) => void;
}

const Home: React.FC<HomeProps> = ({ onNavigate }) => {
  const [showConfig, setShowConfig] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [categoryStats, setCategoryStats] = useState<Record<string, Record<Language, number>>>({});
  const [config, setConfig] = useState({
    language: 'English' as Language,
    selectedCategories: [] as string[],
    level: Level.EASY,
    count: 10
  });
  const [availableCount, setAvailableCount] = useState(0);
  const [totalInSelection, setTotalInSelection] = useState(0);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      const [cats, stats] = await Promise.all([
        storageService.getCategories(),
        storageService.getStats()
      ]);
      setCategories(cats);
      setCategoryStats(stats.languageBreakdown || {});
    };
    loadData();
  }, []);

  // Filter categories based on selected language
  const filteredCategories = useMemo(() => {
    return categories.filter(cat => {
      const breakdown = categoryStats[cat];
      return breakdown && breakdown[config.language] > 0;
    });
  }, [categories, categoryStats, config.language]);

  // Reset selected categories if they don't exist in the new language
  useEffect(() => {
    setConfig(prev => ({
      ...prev,
      selectedCategories: prev.selectedCategories.filter(cat => 
        filteredCategories.includes(cat)
      )
    }));
  }, [config.language, filteredCategories]);

  // Recalculate available aggregate count when filters change
  useEffect(() => {
    const updateCount = async () => {
      if (config.selectedCategories.length === 0) {
        setAvailableCount(0);
        setTotalInSelection(0);
        return;
      }

      let freshTotal = 0;
      let absoluteTotal = 0;
      for (const cat of config.selectedCategories) {
        const freshQs = await storageService.getQuestions(cat, config.level, config.language);
        freshTotal += freshQs.length;
        
        // Also check total across all levels for this language
        const allLevels = [Level.EASY, Level.MEDIUM, Level.HARD];
        for (const lvl of allLevels) {
          const qs = await storageService.getAllQuestionsByCriteria(cat, lvl, config.language);
          absoluteTotal += qs.length;
        }
      }
      setAvailableCount(freshTotal);
      setTotalInSelection(absoluteTotal);

      // Auto-adjust count if current selection is invalid
      if (freshTotal > 0 && freshTotal < config.count) {
        setConfig(prev => ({ ...prev, count: freshTotal }));
      } else if (freshTotal >= 10 && config.count < 10) {
        setConfig(prev => ({ ...prev, count: 10 }));
      }
    };
    updateCount();
  }, [config.selectedCategories, config.level, config.language]);

  const handleStart = () => {
    if (config.selectedCategories.length === 0 || availableCount === 0) return;
    onNavigate('Quiz', {
      selectedLanguage: config.language,
      selectedCategories: config.selectedCategories,
      selectedLevel: config.level,
      selectedCount: config.count
    });
  };

  const toggleCategory = (cat: string) => {
    setConfig(prev => {
      const isSelected = prev.selectedCategories.includes(cat);
      const next = isSelected 
        ? prev.selectedCategories.filter(c => c !== cat)
        : [...prev.selectedCategories, cat];
      return { ...prev, selectedCategories: next };
    });
  };

  const renderCountOptions = () => {
    if (availableCount === 0) return <option disabled>No fresh questions</option>;
    
    if (availableCount < 10) {
      return <option value={availableCount}>{availableCount} Questions (Available)</option>;
    }

    return (
      <>
        <option value={10}>10 Questions</option>
        {availableCount >= 20 && <option value={20}>20 Questions</option>}
        {availableCount >= 30 && <option value={30}>30 Questions</option>}
        <option value={availableCount}>Max ({availableCount})</option>
      </>
    );
  };

  return (
    <div className="relative flex flex-col h-full items-center dark:bg-slate-900 overflow-y-auto select-none px-6">
      <div className="absolute top-0 left-0 w-80 h-80 bg-indigo-500/[0.03] rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2"></div>
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-indigo-400/[0.03] rounded-full blur-3xl translate-x-1/2 translate-y-1/2"></div>

      <div className="w-full flex justify-between items-center pt-8 z-20 animate-in fade-in slide-in-from-top-4 duration-700">
        <button onClick={() => onNavigate('Prepare')} className="flex flex-col items-center group space-y-2 active:scale-90 transition-transform">
          <div className="w-16 h-16 bg-white dark:bg-slate-800 rounded-[1.5rem] border-2 border-indigo-50/50 dark:border-slate-700 shadow-md flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/30 transition-all">
            <AddQuestionIcon />
          </div>
          <span className="text-[9px] font-black uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">Add Quiz</span>
        </button>

        <button onClick={() => onNavigate('QuizBank')} className="flex flex-col items-center group space-y-2 active:scale-90 transition-transform">
          <div className="w-16 h-16 bg-white dark:bg-slate-800 rounded-[1.5rem] border-2 border-slate-100 dark:border-slate-700 shadow-md flex items-center justify-center text-slate-400 dark:text-slate-500 group-hover:bg-slate-50 dark:group-hover:bg-slate-700 transition-all">
            <QuizBankIcon />
          </div>
          <span className="text-[9px] font-black uppercase tracking-[0.15em] text-slate-400 dark:text-slate-500">Quiz Bank</span>
        </button>
      </div>

      <div className="flex-1 w-full flex flex-col items-center justify-center pt-12 animate-in fade-in zoom-in duration-1000">
        <button 
          onClick={() => setShowConfig(true)}
          className="group relative w-72 h-72 bg-white dark:bg-slate-800 rounded-full flex flex-col items-center justify-center space-y-4 border border-indigo-50/20 dark:border-slate-700/20 transition-all active:scale-[0.92]"
          style={{ boxShadow: '0 30px 80px -20px rgba(67,56,202,0.18), inset 0 2px 4px rgba(255,255,255,0.8)' }}
        >
          <div className="absolute inset-0 border-4 border-indigo-100/30 dark:border-indigo-900/20 rounded-full animate-[ping_4s_infinite] pointer-events-none"></div>
          <div className="w-24 h-24 bg-indigo-950 dark:bg-indigo-900 rounded-[2.5rem] flex items-center justify-center shadow-2xl transform group-hover:scale-110 transition-all duration-500">
            <span className="text-white text-5xl">🧠</span>
          </div>
          <div className="text-center z-10 px-4 flex flex-col items-center">
            <h3 className="text-3xl font-black text-slate-800 dark:text-white leading-none tracking-tighter uppercase">Start</h3>
            <p className="text-xl font-black text-indigo-700 dark:text-indigo-400 tracking-tighter mt-1 uppercase">Quiz</p>
            <div className="mt-4 text-indigo-500 dark:text-indigo-400 animate-bounce"><ChevronDownIcon /></div>
          </div>
        </button>
      </div>

      {showConfig && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 w-full max-w-sm rounded-[3rem] p-8 shadow-2xl scale-in-center border border-slate-100 dark:border-slate-700 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-center mb-6 sticky top-0 bg-white dark:bg-slate-800 z-10 py-1">
              <h3 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">Quiz Settings</h3>
              <button onClick={() => setShowConfig(false)} className="text-slate-400 hover:text-slate-600 transition-colors p-2">✕</button>
            </div>

            <div className="space-y-6">
              {/* Language Selection */}
              <div className="flex gap-2">
                {(['English', 'Tamil'] as Language[]).map(lang => (
                  <button
                    key={lang}
                    onClick={() => setConfig(prev => ({ ...prev, language: lang }))}
                    className={`flex-1 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border transition-all ${config.language === lang ? 'bg-indigo-950 text-white border-transparent shadow-md' : 'bg-slate-50 dark:bg-slate-700 text-slate-500 border-slate-100 dark:border-slate-600'}`}
                  >
                    {lang}
                  </button>
                ))}
              </div>

              {/* Multi-Select Subject Display */}
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase text-indigo-500 tracking-widest px-1">Subjects ({config.selectedCategories.length})</label>
                <div 
                  onClick={() => setShowCategoryPicker(!showCategoryPicker)}
                  className="w-full bg-slate-50 dark:bg-slate-700 p-4 rounded-2xl border border-slate-100 dark:border-slate-600 cursor-pointer min-h-[56px] flex flex-wrap gap-2 items-center"
                >
                  {config.selectedCategories.length === 0 ? (
                    <span className="text-xs font-bold text-slate-300">Select one or more subjects...</span>
                  ) : (
                    config.selectedCategories.map(cat => (
                      <span key={cat} className="bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 text-[10px] font-black px-2 py-1 rounded-lg flex items-center gap-1">
                        {cat}
                        <button onClick={(e) => { e.stopPropagation(); toggleCategory(cat); }} className="hover:text-rose-500">✕</button>
                      </span>
                    ))
                  )}
                  <div className="ml-auto text-slate-400"><ChevronDownIcon /></div>
                </div>

                {showCategoryPicker && (
                  <div className="bg-slate-50 dark:bg-slate-700/50 border border-slate-100 dark:border-slate-600 rounded-2xl p-2 max-h-48 overflow-y-auto custom-scrollbar animate-in slide-in-from-top-2 duration-200">
                    {filteredCategories.length === 0 ? (
                      <p className="p-4 text-center text-[10px] font-bold text-slate-400 uppercase">No subjects found for {config.language}</p>
                    ) : (
                      filteredCategories.map(cat => (
                        <div 
                          key={cat} 
                          onClick={() => toggleCategory(cat)}
                          className="flex items-center gap-3 p-3 hover:bg-white dark:hover:bg-slate-600 rounded-xl cursor-pointer transition-colors"
                        >
                          <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${config.selectedCategories.includes(cat) ? 'bg-indigo-600 border-indigo-600' : 'border-slate-200 dark:border-slate-500'}`}>
                            {config.selectedCategories.includes(cat) && <span className="text-white text-[10px]">✓</span>}
                          </div>
                          <span className={`text-xs font-bold ${config.selectedCategories.includes(cat) ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400'}`}>{cat}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Difficulty Level */}
              <div className="flex gap-2">
                {[Level.EASY, Level.MEDIUM, Level.HARD].map(lvl => (
                  <button
                    key={lvl}
                    onClick={() => setConfig(prev => ({ ...prev, level: lvl }))}
                    className={`flex-1 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border transition-all ${config.level === lvl ? 'bg-indigo-600 text-white border-transparent shadow-md' : 'bg-slate-50 dark:bg-slate-700 text-slate-500 border-slate-100 dark:border-slate-600'}`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>

              {/* Question Quantity */}
              <div className="space-y-1.5">
                <label className="text-[9px] font-black uppercase text-indigo-500 tracking-widest px-1">Total Questions</label>
                <div className="relative">
                  <select
                    value={config.count}
                    onChange={(e) => setConfig(prev => ({ ...prev, count: parseInt(e.target.value) }))}
                    className="w-full bg-slate-50 dark:bg-slate-700 p-4 rounded-2xl text-xs font-bold text-slate-800 dark:text-white border border-slate-100 dark:border-slate-600 appearance-none outline-none shadow-inner"
                  >
                    {renderCountOptions()}
                  </select>
                  <div className="absolute right-4 top-4 pointer-events-none text-slate-400"><ChevronDownIcon /></div>
                </div>
                {availableCount > 0 ? (
                  <p className="text-[8px] font-black text-indigo-400 uppercase tracking-widest px-1 mt-1">
                    {availableCount} fresh items in selection
                  </p>
                ) : totalInSelection > 0 ? (
                  <p className="text-[8px] font-black text-amber-500 uppercase tracking-widest px-1 mt-1 animate-pulse">
                    Items exist in other levels or history. Try changing difficulty or resetting history.
                  </p>
                ) : config.selectedCategories.length > 0 && (
                  <p className="text-[8px] font-black text-rose-400 uppercase tracking-widest px-1 mt-1">
                    No questions found for this language.
                  </p>
                )}
              </div>
            </div>

            <button
              disabled={availableCount === 0 || config.selectedCategories.length === 0}
              onClick={handleStart}
              className={`w-full py-5 rounded-[1.8rem] font-black text-xs uppercase tracking-[0.2em] mt-10 shadow-xl transition-all active:scale-95 ${availableCount === 0 || config.selectedCategories.length === 0 ? 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-50' : 'bg-indigo-950 text-white'}`}
            >
              Go to Quiz
            </button>
          </div>
        </div>
      )}

      <div className="h-12 w-full"></div>
    </div>
  );
};

export default Home;
