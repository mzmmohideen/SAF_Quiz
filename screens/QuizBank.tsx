
import React, { useState, useEffect, useMemo } from 'react';
import { Question, Language } from '../types';
import { storageService } from '../services/storage';
import { ArrowLeftIcon, ChevronDownIcon } from '../constants';

interface QuizBankProps {
  onBack: () => void;
}

const QuizBank: React.FC<QuizBankProps> = ({ onBack }) => {
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<Language>('English');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [showLangDropdown, setShowLangDropdown] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const data = await storageService.getAllQuestions();
      setAllQuestions(data);
      setLoading(false);
    };
    loadData();
  }, []);

  // Filter questions by language first
  const questionsByLanguage = useMemo(() => {
    return allQuestions.filter(q => {
      const qLangRaw = (q.language || '').toString().trim().toLowerCase();
      const qLang = qLangRaw === 'tamil' ? 'Tamil' : 'English';
      return qLang === selectedLanguage;
    });
  }, [allQuestions, selectedLanguage]);

  // Derived categories for the current language
  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    questionsByLanguage.forEach(q => cats.add(q.category));
    return ['All', ...Array.from(cats)];
  }, [questionsByLanguage]);

  // Reset category if it's not available in the new language
  useEffect(() => {
    if (selectedCategory !== 'All' && !availableCategories.includes(selectedCategory)) {
      setSelectedCategory('All');
    }
  }, [availableCategories, selectedCategory]);

  const filteredQuestions = useMemo(() => {
    return questionsByLanguage.filter(q => {
      const matchesCategory = selectedCategory === 'All' || q.category === selectedCategory;
      const matchesSearch = q.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            q.options.some(opt => opt.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesSearch;
    });
  }, [questionsByLanguage, selectedCategory, searchQuery]);

  const handleToggleSearch = () => {
    setShowSearchBar(!showSearchBar);
    if (showSearchBar) setSearchQuery('');
  };

  return (
    <div className="flex flex-col h-full bg-[#F8FAFC] dark:bg-slate-900 overflow-hidden">
      {/* Fixed Header */}
      <div className="bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 z-30 shadow-sm transition-all duration-300">
        
        {/* Main Header Row */}
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors active:scale-90">
              <ArrowLeftIcon />
            </button>
            <div>
              <h2 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tighter leading-none">Quiz Bank</h2>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Reference Library</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Language Selection Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setShowLangDropdown(!showLangDropdown)}
                className="flex items-center gap-2 px-3 py-2 bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all border border-indigo-100/50 dark:border-indigo-800"
              >
                {selectedLanguage}
                <ChevronDownIcon />
              </button>
              
              {showLangDropdown && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowLangDropdown(false)}></div>
                  <div className="absolute right-0 mt-2 w-32 bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-100 dark:border-slate-700 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                    {(['English', 'Tamil'] as Language[]).map(lang => (
                      <button
                        key={lang}
                        onClick={() => {
                          setSelectedLanguage(lang);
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

            {/* Search Icon */}
            <button 
              onClick={handleToggleSearch}
              className={`p-2 rounded-xl transition-all active:scale-90 ${showSearchBar ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            </button>
          </div>
        </div>

        {/* Search Bar - Animated Slide Down */}
        {showSearchBar && (
          <div className="px-4 pb-4 animate-in slide-in-from-top-2 duration-200">
            <div className="relative">
              <input
                type="text"
                autoFocus
                placeholder="Search questions or keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full p-3 pl-10 bg-slate-50 dark:bg-slate-700 rounded-2xl border border-slate-100 dark:border-slate-600 text-xs font-bold text-slate-800 dark:text-white focus:ring-2 ring-indigo-500/20 outline-none transition-all shadow-inner"
              />
              <span className="absolute left-3.5 top-3.5 text-slate-400">🔍</span>
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        )}

        {/* Category Scroller */}
        <div className="px-4 pb-3 flex gap-2 overflow-x-auto custom-scrollbar">
          {availableCategories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all border ${
                selectedCategory === cat 
                ? 'bg-indigo-950 dark:bg-indigo-600 text-white border-transparent shadow-md' 
                : 'bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-100 dark:border-slate-600'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main List Area - Scrollable */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-48">
            <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Accessing Bank...</p>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="text-center py-24 opacity-60 flex flex-col items-center animate-in fade-in duration-500">
            <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-4xl mb-4 grayscale">📖</div>
            <h3 className="text-sm font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">No matching questions</h3>
            <p className="text-[10px] text-slate-400 mt-1 font-bold">Try adjusting filters or searching for something else</p>
          </div>
        ) : (
          filteredQuestions.map((q, idx) => (
            <div key={q.id} className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-700 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-500 group">
              <div className="flex justify-between items-start mb-4">
                <div className="flex flex-wrap gap-2">
                  <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 text-[8px] font-black rounded-md uppercase tracking-widest border border-indigo-100/50 dark:border-indigo-800">
                    {q.category}
                  </span>
                  <span className={`px-2 py-0.5 text-[8px] font-black rounded-md uppercase tracking-widest border ${
                    q.level === 'Easy' ? 'bg-green-50 text-green-600 border-green-100 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800' :
                    q.level === 'Medium' ? 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800' :
                    'bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800'
                  }`}>
                    {q.level}
                  </span>
                </div>
                <span className="text-[10px] font-black text-slate-200 dark:text-slate-600">#{idx + 1}</span>
              </div>

              <h3 className="text-base font-bold text-slate-800 dark:text-white mb-5 leading-relaxed">
                {q.question}
              </h3>

              <div className="grid gap-2.5 mb-5">
                {q.options.map((opt, oIdx) => {
                  const isCorrect = oIdx === q.answer;
                  return (
                    <div 
                      key={oIdx} 
                      className={`p-3.5 rounded-2xl border flex items-start gap-3 text-xs transition-all ${
                        isCorrect 
                        ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-400 font-bold shadow-sm' 
                        : 'bg-slate-50 dark:bg-slate-700/50 border-slate-50 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <div className={`w-5 h-5 shrink-0 rounded-full border flex items-center justify-center text-[10px] font-black mt-0.5 ${
                        isCorrect ? 'border-emerald-500' : 'border-slate-300 dark:border-slate-600'
                      }`}>
                        {String.fromCharCode(65 + oIdx)}
                      </div>
                      <span className="flex-1 pt-0.5">{opt}</span>
                      {isCorrect && <span className="text-emerald-500 text-base">✓</span>}
                    </div>
                  );
                })}
              </div>

              {q.explanation && (
                <div className="p-4 bg-indigo-50/50 dark:bg-indigo-900/20 rounded-[1.5rem] border border-indigo-100/50 dark:border-indigo-900/50">
                  <p className="text-[9px] font-black text-indigo-500 dark:text-indigo-400 uppercase tracking-[0.15em] mb-1.5 flex items-center gap-1.5">
                    <span className="text-xs">💡</span> Reference Note
                  </p>
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-300 leading-relaxed font-medium italic">{q.explanation}</p>
                </div>
              )}
            </div>
          ))
        )}
        
        {/* Safe padding at the bottom for footer */}
        <div className="h-12"></div>
      </div>
    </div>
  );
};

export default QuizBank;
