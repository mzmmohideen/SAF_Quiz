
import React, { useEffect, useState } from 'react';
import { ArrowLeftIcon, ChevronDownIcon } from '../constants';
import { Language, AppScreen } from '../types';
import { storageService } from '../services/storage';

interface CategorySelectProps {
  selectedLanguage: Language;
  onLanguageChange: (lang: Language) => void;
  onSelect: (cat: string) => void;
  onBack: () => void;
  onNavigate: (screen: AppScreen) => void;
}

const CategorySelect: React.FC<CategorySelectProps> = ({ 
  selectedLanguage, 
  onLanguageChange, 
  onSelect, 
  onBack,
  onNavigate
}) => {
  const [stats, setStats] = useState<Record<string, { total: number; fresh: number }>>({});
  const [lastUpdated, setLastUpdated] = useState<Record<string, number>>({});
  const [categories, setCategories] = useState<string[]>([]);
  const [totalFresh, setTotalFresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showLangDropdown, setShowLangDropdown] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const [data, cats] = await Promise.all([
        storageService.getStats(selectedLanguage),
        storageService.getCategories()
      ]);
      
      // Filter categories to only show those that have questions in the currently selected language
      const activeCategories = cats.filter(cat => (data.categoryCounts[cat]?.total || 0) > 0);
      
      setStats(data.categoryCounts);
      setTotalFresh(data.totalFresh);
      setLastUpdated(data.lastUpdated || {});
      setCategories(activeCategories);
      setLoading(false);
    };
    fetchData();
  }, [selectedLanguage]);

  const isNew = (cat: string) => {
    const ts = lastUpdated[cat];
    if (!ts) return false;
    return (Date.now() - ts) < (1000 * 60 * 30);
  };

  return (
    <div className="p-6 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-full dark:bg-slate-900 min-h-full overflow-y-auto">
      <div className="flex flex-col gap-6 mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-2 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-full shadow-sm active:scale-90 transition-transform">
              <ArrowLeftIcon />
            </button>
            <h2 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">Subjects</h2>
          </div>

          <div className="relative">
            <button 
              onClick={() => setShowLangDropdown(!showLangDropdown)}
              className="flex items-center gap-2 px-3 py-2 bg-indigo-950 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all"
            >
              {selectedLanguage}
              <ChevronDownIcon />
            </button>
            
            {showLangDropdown && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowLangDropdown(false)}></div>
                <div className="absolute right-0 mt-2 w-32 bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-100 dark:border-slate-700 z-20 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                  {(['English', 'Tamil'] as Language[]).map(lang => (
                    <button
                      key={lang}
                      onClick={() => {
                        onLanguageChange(lang);
                        setShowLangDropdown(false);
                      }}
                      className={`w-full text-left px-4 py-3 text-[10px] font-black uppercase tracking-widest transition-colors ${
                        selectedLanguage === lang 
                        ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400' 
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
           <div className="flex-1 h-[2px] bg-indigo-50 dark:bg-indigo-900/30"></div>
           <span className="text-[10px] bg-indigo-50 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 px-4 py-1.5 rounded-full font-black uppercase tracking-widest whitespace-nowrap shadow-sm border border-indigo-100/50">
             {totalFresh} Unattempted Qs
           </span>
           <div className="flex-1 h-[2px] bg-indigo-50 dark:bg-indigo-900/30"></div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center p-12">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Library Refreshing...</p>
        </div>
      ) : categories.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-6 px-6 animate-in fade-in duration-500">
          <div className="w-24 h-24 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center text-5xl shadow-inner grayscale opacity-60">📚</div>
          <div>
            <h3 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tight">Library Empty</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-2 leading-relaxed">
              You haven't added any {selectedLanguage} questions yet. Start by scanning your notes!
            </p>
          </div>
          <button 
            onClick={() => onNavigate('Prepare')}
            className="px-8 py-4 bg-indigo-950 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl active:scale-95 transition-all"
          >
            Prepare Quiz Now
          </button>
        </div>
      ) : (
        <div className="grid gap-4">
          {categories.map(cat => {
            const catStat = stats[cat] || { total: 0, fresh: 0 };
            const hasQuiz = catStat.total > 0;
            const recentlyAdded = isNew(cat);
            const isCompleted = hasQuiz && catStat.fresh === 0;
            
            return (
              <button
                key={cat}
                disabled={!hasQuiz}
                onClick={() => onSelect(cat)}
                className={`w-full p-5 rounded-[1.8rem] shadow-sm text-left font-bold transition-all flex items-center justify-between group border-2 relative ${
                  hasQuiz 
                    ? isCompleted 
                      ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-400'
                      : recentlyAdded 
                        ? 'bg-indigo-50/50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-700 text-slate-800 dark:text-white ring-2 ring-indigo-500/10'
                        : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-800 dark:text-white hover:border-indigo-400'
                    : 'hidden'
                }`}
              >
                {recentlyAdded && (
                  <div className="absolute -top-2 -right-1 bg-indigo-600 text-white text-[8px] font-black px-2 py-0.5 rounded-full animate-pulse shadow-lg">
                    ✨ NEW
                  </div>
                )}
                <div className="flex flex-col flex-1 overflow-hidden mr-2">
                  <span className="text-base uppercase tracking-tight truncate">{cat}</span>
                  <span className={`text-[10px] font-black uppercase mt-1 tracking-widest ${isCompleted ? 'text-emerald-600' : 'text-indigo-500'}`}>
                    {catStat.fresh} Fresh / {catStat.total} Total
                  </span>
                </div>
                <div className={`w-10 h-10 shrink-0 rounded-2xl flex items-center justify-center transition-all shadow-sm ${
                  isCompleted ? 'bg-emerald-500 text-white' : 'bg-indigo-50 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400'
                }`}>
                  {isCompleted ? '✓' : '→'}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CategorySelect;
