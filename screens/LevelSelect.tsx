
import React, { useEffect, useState } from 'react';
import { Level, Language } from '../types';
import { ArrowLeftIcon } from '../constants';
import { storageService } from '../services/storage';

interface LevelSelectProps {
  category: string;
  language: Language;
  onSelect: (lvl: Level) => void;
  onBack: () => void;
}

const LevelSelect: React.FC<LevelSelectProps> = ({ category, language, onSelect, onBack }) => {
  const [levelStats, setLevelStats] = useState<Record<Level, { total: number; fresh: number }>>({
    [Level.EASY]: { total: 0, fresh: 0 },
    [Level.MEDIUM]: { total: 0, fresh: 0 },
    [Level.HARD]: { total: 0, fresh: 0 },
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCounts = async () => {
      setLoading(true);
      const stats: Record<Level, { total: number; fresh: number }> = {
        [Level.EASY]: { total: 0, fresh: 0 },
        [Level.MEDIUM]: { total: 0, fresh: 0 },
        [Level.HARD]: { total: 0, fresh: 0 },
      };

      const attemptedIds = await storageService.getAttemptedQuestionIds();

      const levelsToFetch = [Level.EASY, Level.MEDIUM, Level.HARD];
      for (const lvl of levelsToFetch) {
        const allLvlQs = await storageService.getAllQuestionsByCriteria(category, lvl, language);
        stats[lvl].total = allLvlQs.length;
        stats[lvl].fresh = allLvlQs.filter(q => !attemptedIds.has(q.id)).length;
      }

      setLevelStats(stats);
      setLoading(false);
    };
    fetchCounts();
  }, [category, language]);

  const levels = [
    { type: Level.EASY, color: 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100' },
    { type: Level.MEDIUM, color: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100' },
    { type: Level.HARD, color: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100' },
  ];

  return (
    <div className="p-6 h-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-500 overflow-y-auto">
      <div className="flex items-center gap-3 mb-2">
        <button 
          onClick={onBack} 
          className="w-10 h-10 flex items-center justify-center bg-white border border-slate-100 text-slate-600 rounded-full shadow-sm hover:bg-slate-50 transition-all active:scale-90"
        >
          <ArrowLeftIcon />
        </button>
        <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Difficulty</h2>
      </div>
      
      <div className="ml-1 px-4 py-2 bg-indigo-50 border-l-4 border-indigo-500 rounded-r-2xl mb-8 mt-2">
        <p className="text-[10px] text-indigo-400 font-black uppercase tracking-widest mb-0.5">Selected Subject</p>
        <p className="text-sm font-bold text-indigo-900">{category} ({language})</p>
      </div>

      <div className="flex-1 space-y-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-12">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-[10px] font-black text-slate-400 mt-4 uppercase tracking-widest">Loading Levels...</p>
          </div>
        ) : (
          <>
            {levels.map(lvl => {
              const stat = levelStats[lvl.type];
              const isDisabled = stat.total === 0;
              const isCompleted = stat.total > 0 && stat.fresh === 0;
              
              return (
                <button
                  key={lvl.type}
                  disabled={isDisabled}
                  onClick={() => onSelect(lvl.type)}
                  className={`w-full p-6 border-2 rounded-[2rem] font-bold transition-all flex items-center justify-between text-left group ${
                    isDisabled 
                    ? 'bg-slate-50 text-slate-300 border-slate-100 opacity-60 cursor-not-allowed' 
                    : isCompleted 
                      ? 'bg-slate-100 text-slate-500 border-slate-200 border-dashed'
                      : `${lvl.color} active:scale-[0.98] shadow-sm hover:shadow-md`
                  }`}
                >
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="text-xl font-black uppercase tracking-tighter">{lvl.type}</span>
                      {isCompleted && <span className="text-[8px] bg-slate-500 text-white px-2 py-0.5 rounded uppercase font-black">Finished</span>}
                    </div>
                    {!isDisabled && (
                      <span className="text-[10px] uppercase font-black opacity-60 mt-1 tracking-widest">
                        {stat.fresh} / {stat.total} Qs Available
                      </span>
                    )}
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-white/50 border border-current/20 flex items-center justify-center text-lg transition-transform group-hover:translate-x-1">
                    {isDisabled ? '∅' : isCompleted ? '✓' : '→'}
                  </div>
                </button>
              );
            })}
          </>
        )}
      </div>

      {!loading && (
        <div className="mt-8 pt-6 border-t border-slate-100">
           <button 
             onClick={onBack}
             className="w-full py-4 bg-white border border-slate-200 text-slate-500 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] active:scale-95 transition-all shadow-sm"
           >
             Change Category
           </button>
        </div>
      )}
    </div>
  );
};

export default LevelSelect;
