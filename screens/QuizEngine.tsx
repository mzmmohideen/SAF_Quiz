
import React, { useState, useEffect, useRef } from 'react';
import { Level, Question, QuizResult, Language } from '../types';
import { TimerIcon, ArrowLeftIcon } from '../constants';
import { storageService } from '../services/storage';

interface QuizEngineProps {
  categories: string[];
  level: Level;
  language: Language;
  requestedCount?: number;
  onComplete: (result: QuizResult) => void;
  onBack: () => void;
}

const QuizEngine: React.FC<QuizEngineProps> = ({ categories, level, language, requestedCount = 10, onComplete, onBack }) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [timeLeft, setTimeLeft] = useState(10 * 60); 
  const [loading, setLoading] = useState(true);
  
  const timerId = useRef<any>(null);

  useEffect(() => {
    const load = async () => {
      let allUnattempted: Question[] = [];
      
      for (const cat of categories) {
        const qs = await storageService.getQuestions(cat, level, language);
        allUnattempted = [...allUnattempted, ...qs];
      }
      
      if (allUnattempted.length === 0) {
        setQuestions([]);
      } else {
        const shuffled = storageService.shuffle(allUnattempted).slice(0, requestedCount);
        setQuestions(shuffled);
        // Default time: 1 min per question, max 40 min
        setTimeLeft(Math.min(shuffled.length * 60, 2400));
      }
      setLoading(false);
    };
    load();

    timerId.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerId.current);
          handleFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerId.current);
  }, []);

  const handleFinish = async () => {
    if (loading || questions.length === 0) return;
    
    clearInterval(timerId.current);
    let score = 0;
    questions.forEach((q, i) => {
      if (userAnswers[i] === q.answer) score++;
    });

    const result: QuizResult = {
      id: `res-${Date.now()}`,
      score,
      total: questions.length,
      timeSpent: (questions.length * 60) - timeLeft,
      category: categories.length > 1 ? `Mixed (${categories.join(', ')})` : categories[0],
      level,
      language,
      date: new Date().toISOString(),
      questions,
      userAnswers
    };
    
    await storageService.saveAttempt(result);
    onComplete(result);
  };

  const handleSubmit = () => {
    if (loading || questions.length === 0) return;
    
    if (answeredCount < questions.length) {
      const confirmMsg = `${answeredCount} out of ${questions.length} questions answered. Are you sure you want to submit?`;
      if (window.confirm(confirmMsg)) {
        handleFinish();
      }
    } else {
      handleFinish();
    }
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-full space-y-4 bg-[#F8FAFC] dark:bg-slate-900">
      <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="font-bold text-slate-500 uppercase text-[10px] tracking-widest">Compiling Multi-Subject Quiz...</p>
    </div>
  );

  if (questions.length === 0) return (
    <div className="p-10 text-center flex flex-col items-center justify-center h-full space-y-6 bg-[#F8FAFC] dark:bg-slate-900">
      <div className="w-20 h-20 bg-amber-50 dark:bg-amber-900/30 text-amber-500 rounded-full flex items-center justify-center text-4xl">🏆</div>
      <div className="space-y-2">
        <h2 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">Pool Depleted</h2>
        <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed max-w-[200px] mx-auto">No fresh questions available for the selected subjects. Try different levels or clear history.</p>
      </div>
      <button onClick={onBack} className="w-full py-4 bg-indigo-950 text-white rounded-2xl font-black shadow-lg uppercase tracking-widest text-[10px] active:scale-95 transition-all">Go Home</button>
    </div>
  );

  const answeredCount = Object.keys(userAnswers).length;

  return (
    <div className="flex flex-col h-full bg-[#F8FAFC] dark:bg-slate-900 overflow-hidden relative">
      {/* Quiz Header - Fixed */}
      <div className="p-4 flex items-center justify-between border-b bg-white dark:bg-slate-800 sticky top-0 z-40 shadow-sm border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-2 overflow-hidden">
          <button onClick={onBack} className="p-2 text-slate-400 hover:text-slate-600 transition-colors active:scale-90"><ArrowLeftIcon /></button>
          <div className="overflow-hidden">
            <p className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest leading-none mb-1 truncate max-w-[100px]">
              {categories.join(' + ')}
            </p>
            <p className="text-sm font-black text-slate-800 dark:text-white leading-none tracking-tighter uppercase">{answeredCount}/{questions.length}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-xl font-mono font-black text-[10px] border border-rose-100 dark:border-rose-900/50 shadow-sm whitespace-nowrap">
            <TimerIcon />
            {formatTime(timeLeft)}
          </div>
          <button 
            onClick={handleSubmit}
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg active:scale-95 transition-all flex items-center gap-2"
          >
            Submit
          </button>
        </div>
      </div>

      {/* Questions Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar scroll-smooth">
        <div className="pb-4">
           <div className="bg-indigo-50/50 dark:bg-indigo-900/20 p-4 rounded-2xl border border-indigo-100/50 dark:border-indigo-900/50 flex items-center justify-between">
             <span className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Level: {level}</span>
             <span className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">{language}</span>
           </div>
        </div>

        {questions.map((q, qIdx) => (
          <div key={q.id} id={`question-${qIdx}`} className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-700 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <span className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs border transition-all ${userAnswers[qIdx] !== undefined ? 'bg-indigo-600 text-white border-transparent shadow-lg' : 'bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-800'}`}>
                  {qIdx + 1}
                </span>
                <span className="text-[9px] font-black text-slate-300 dark:text-slate-500 uppercase tracking-widest">{q.category}</span>
              </div>
              <div className="h-[1px] flex-1 bg-slate-50 dark:bg-slate-700 ml-4"></div>
            </div>

            <h3 className="text-base font-bold text-slate-800 dark:text-white mb-6 leading-relaxed">
              {q.question}
            </h3>
            
            <div className="space-y-3">
              {q.options.map((opt, oIdx) => (
                <button
                  key={oIdx}
                  onClick={() => setUserAnswers(prev => ({...prev, [qIdx]: oIdx}))}
                  className={`w-full p-4 text-left rounded-2xl border-2 transition-all flex items-start gap-4 active:scale-[0.98] ${
                    userAnswers[qIdx] === oIdx 
                    ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-600 dark:border-indigo-500 text-indigo-700 dark:text-indigo-300 shadow-sm' 
                    : 'bg-slate-50 dark:bg-slate-700/50 border-transparent text-slate-600 dark:text-slate-400 hover:border-slate-200 dark:hover:border-slate-600'
                  }`}
                >
                  <div className={`w-6 h-6 shrink-0 rounded-full border flex items-center justify-center text-[10px] font-black mt-0.5 transition-colors ${
                    userAnswers[qIdx] === oIdx ? 'bg-indigo-600 border-transparent text-white' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600'
                  }`}>
                    {String.fromCharCode(65 + oIdx)}
                  </div>
                  <span className="flex-1 font-medium text-xs leading-relaxed">{opt}</span>
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="h-12"></div>
      </div>
    </div>
  );
};

export default QuizEngine;
