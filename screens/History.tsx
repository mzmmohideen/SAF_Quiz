
import React, { useState, useEffect } from 'react';
import { QuizResult } from '../types';
import { storageService } from '../services/storage';
import { ArrowLeftIcon } from '../constants';
import Results from './Results';

interface HistoryProps {
  onBack: () => void;
}

const History: React.FC<HistoryProps> = ({ onBack }) => {
  const [history, setHistory] = useState<QuizResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAttempt, setSelectedAttempt] = useState<QuizResult | null>(null);

  useEffect(() => {
    const loadHistory = async () => {
      const data = await storageService.getHistory();
      setHistory(data);
      setLoading(false);
    };
    loadHistory();
  }, []);

  if (selectedAttempt) {
    return (
      <Results 
        result={selectedAttempt} 
        onGoBack={() => setSelectedAttempt(null)}
        onRestart={() => setSelectedAttempt(null)}
        onHome={onBack}
        isHistoryView={true}
      />
    );
  }

  return (
    <div className="p-6 pb-24 h-full overflow-y-auto">
      <div className="flex items-center gap-2 mb-8">
        <button onClick={onBack} className="p-1 hover:bg-slate-100 rounded-full transition-colors"><ArrowLeftIcon /></button>
        <h2 className="text-2xl font-black text-slate-800">Quiz History</h2>
      </div>

      {loading ? (
        <div className="flex justify-center p-12"><div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div></div>
      ) : history.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-2xl">⏳</div>
          <div>
            <h3 className="font-bold text-slate-700">No History Yet</h3>
            <p className="text-xs text-slate-400 max-w-[200px] mx-auto">Complete your first quiz to see your performance logs here.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((item) => {
            const percentage = Math.round((item.score / item.total) * 100);
            return (
              <button
                key={item.id}
                onClick={() => setSelectedAttempt(item)}
                className="w-full bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between text-left group active:scale-[0.98] transition-all"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest ${
                      percentage >= 80 ? 'bg-green-100 text-green-700' : 
                      percentage >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'
                    }`}>
                      {item.level}
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold">{new Date(item.date).toLocaleDateString()}</span>
                  </div>
                  <h4 className="font-black text-slate-800 text-sm truncate">{item.category}</h4>
                  <p className="text-[10px] text-slate-500 font-bold">{item.total} Questions • {item.language}</p>
                </div>
                <div className="text-right">
                  <div className={`text-xl font-black ${
                    percentage >= 80 ? 'text-green-600' : 
                    percentage >= 40 ? 'text-amber-500' : 'text-rose-500'
                  }`}>
                    {percentage}%
                  </div>
                  <div className="text-[10px] text-slate-300 font-bold uppercase">View Report</div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default History;
