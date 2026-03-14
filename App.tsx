
import React, { useState, useEffect, useRef } from 'react';
import { AppScreen, AppState } from './types.ts';
import { HomeIcon, HistoryIcon, SettingsIcon, QuizLogo } from './constants.tsx';
import Home from './screens/Home.tsx';
import PrepareQuiz from './screens/PrepareQuiz.tsx';
import QuizEngine from './screens/QuizEngine.tsx';
import Results from './screens/Results.tsx';
import Settings from './screens/Settings.tsx';
import History from './screens/History.tsx';
import QuizBank from './screens/QuizBank.tsx';
// @ts-ignore
import { App as CapacitorApp } from '@capacitor/app';

const WatermarkBackground: React.FC = () => (
  <div className="absolute inset-0 pointer-events-none opacity-[0.06] dark:opacity-[0.2] text-slate-900 dark:text-indigo-300 overflow-hidden z-0">
    {/* Book */}
    <div className="absolute top-10 left-10 rotate-12">
      <svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20v2.5a2.5 2.5 0 0 1-2.5 2.5H6.5A2.5 2.5 0 0 1 4 19.5z"/><path d="M6.5 2H20v15H6.5A2.5 2.5 0 0 1 4 14.5v-10A2.5 2.5 0 0 1 6.5 2z"/></svg>
    </div>
    {/* Brain / Thinking */}
    <div className="absolute top-40 right-10 -rotate-12">
      <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.54-2.44V4.5A2.5 2.5 0 0 1 7 2h2.5z"/><path d="M14.5 2A2.5 2.5 0 0 1 17 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.54-2.44V4.5A2.5 2.5 0 0 1 12 2h2.5z"/></svg>
    </div>
    {/* AI / Tech */}
    <div className="absolute top-[60%] right-5 rotate-12">
      <svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>
    </div>
    {/* TNPSC / Government Badge */}
    <div className="absolute top-24 left-1/2 -translate-x-1/2 opacity-20 dark:opacity-40">
      <div className="text-5xl font-black tracking-tighter border-8 border-current p-4 rounded-[2rem] -rotate-6 flex flex-col items-center">
        <span>TNPSC</span>
        <span className="text-[10px] tracking-[0.5em] mt-1">EXAM PREP</span>
      </div>
    </div>
    {/* Sports (Ball) */}
    <div className="absolute bottom-40 left-5 rotate-45">
      <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="m12 2 3.5 3.5L12 9 8.5 5.5 12 2z"/><path d="m12 22-3.5-3.5L12 15l3.5 3.5L12 22z"/><path d="m22 12-3.5-3.5L15 12l3.5 3.5L22 12z"/><path d="m2 12 3.5 3.5L9 12 5.5 8.5 2 12z"/></svg>
    </div>
    {/* Knowledge (Shield) */}
    <div className="absolute bottom-10 right-5 -rotate-12">
      <svg width="110" height="110" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
    </div>
    {/* Thinking / Idea */}
    <div className="absolute top-[30%] left-5 -rotate-12">
      <svg width="70" height="70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v4"/><path d="m4.93 4.93 2.83 2.83"/><path d="M2 12h4"/><path d="m4.93 19.07 2.83-2.83"/><path d="M12 22v-4"/><path d="m19.07 19.07-2.83-2.83"/><path d="M22 12h-4"/><path d="m19.07 4.93-2.83 2.83"/></svg>
    </div>
    {/* Large Center Brain */}
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-20">
      <svg width="200" height="200" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.54-2.44V4.5A2.5 2.5 0 0 1 7 2h2.5z"/><path d="M14.5 2A2.5 2.5 0 0 1 17 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.54-2.44V4.5A2.5 2.5 0 0 1 12 2h2.5z"/></svg>
    </div>
  </div>
);

const App: React.FC = () => {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [showSplash, setShowSplash] = useState(true);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('saf_quiz_theme');
    return saved === 'dark';
  });
  const [state, setState] = useState<AppState>({
    currentScreen: 'Home',
    selectedLanguage: 'English',
    currentQuestions: [],
  });

  const backButtonHandleRef = useRef<any>(null);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('saf_quiz_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('saf_quiz_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    const splashTimer = setTimeout(() => setShowSplash(false), 2200);

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    const setupBackButton = async () => {
      try {
        if (backButtonHandleRef.current) {
          await backButtonHandleRef.current.remove();
        }
        backButtonHandleRef.current = await CapacitorApp.addListener('backButton', () => {
          if (showAboutModal) {
            setShowAboutModal(false);
            return;
          }
          setState(prev => {
            if (prev.currentScreen === 'Home') {
              CapacitorApp.exitApp();
              return prev;
            }
            return { ...prev, currentScreen: 'Home' };
          });
        });
      } catch (e) {
        console.warn("Capacitor Back Button listener not available");
      }
    };
    setupBackButton();

    return () => {
      clearTimeout(splashTimer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (backButtonHandleRef.current) {
        backButtonHandleRef.current.remove();
      }
    };
  }, [showAboutModal]);

  const navigateTo = (screen: AppScreen, extra?: Partial<AppState>) => {
    setState(prev => ({ 
      ...prev, 
      currentScreen: screen, 
      ...(extra || {}) 
    }));
  };

  const goHome = () => setState({
    currentScreen: 'Home',
    selectedLanguage: state.selectedLanguage,
    currentQuestions: [],
    lastResult: undefined
  });

  const renderScreen = () => {
    switch (state.currentScreen) {
      case 'Home':
        return <Home onNavigate={navigateTo} />;
      case 'Quiz':
        return (
          <QuizEngine 
            categories={state.selectedCategories!} 
            level={state.selectedLevel!} 
            language={state.selectedLanguage}
            requestedCount={state.selectedCount}
            onComplete={(res) => navigateTo('Results', { lastResult: res })}
            onBack={goHome}
          />
        );
      case 'Prepare':
        return <PrepareQuiz onBack={goHome} onNavigate={navigateTo} selectedLanguage={state.selectedLanguage} />;
      case 'Results':
        return state.lastResult ? (
          <Results 
            result={state.lastResult} 
            onGoBack={goHome}
            onRestart={() => navigateTo('Quiz', { 
              selectedCategories: state.selectedCategories, 
              selectedLevel: state.selectedLevel, 
              selectedCount: state.selectedCount 
            })}
            onHome={goHome}
          />
        ) : (
          <div className="p-10 text-center">
            <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="dark:text-slate-300">Processing results...</p>
          </div>
        );
      case 'History':
        return <History onBack={goHome} />;
      case 'QuizBank':
        return <QuizBank onBack={goHome} />;
      case 'Settings':
        return <Settings onBack={goHome} darkMode={darkMode} setDarkMode={setDarkMode} language={state.selectedLanguage} />;
      default:
        return <Home onNavigate={navigateTo} />;
    }
  };

  if (showSplash) {
    return (
      <div className="min-h-screen bg-indigo-950 flex flex-col items-center justify-center max-w-md mx-auto relative overflow-hidden">
        <div className="relative flex flex-col items-center animate-[pop_0.8s_ease-out_forwards]">
          <div className="animate-[rotate_1.5s_ease-in-out_infinite_alternate]">
            <QuizLogo className="w-48 h-48 border-4 border-indigo-400 shadow-2xl" />
          </div>
          <div className="mt-8 text-center animate-[fade-in_0.6s_ease-out_0.6s_both]">
            <h1 className="text-4xl font-black text-white tracking-tight">SAF Quiz</h1>
            <p className="text-indigo-400 font-bold text-sm mt-1 italic">Your virtual AI quiz master</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#F8FAFC] dark:bg-slate-900 flex flex-col max-w-md mx-auto relative shadow-2xl overflow-hidden border-x border-slate-200 dark:border-slate-800 animate-in fade-in duration-700">
      <WatermarkBackground />
      <header className="bg-indigo-950 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-50 shadow-lg border-b border-indigo-900">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowAboutModal(true)} 
            className="flex items-center gap-3 group transition-all active:scale-95 text-left"
          >
            <QuizLogo className="w-10 h-10 group-hover:rotate-12 transition-transform duration-300 border-indigo-400/50" />
            <div className="flex flex-col">
              <h1 className="text-lg font-black tracking-tight leading-none">SAF Quiz</h1>
              <p className="text-[9px] font-bold text-indigo-400 mt-0.5 leading-none italic">Your virtual AI quiz master</p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1">
           {state.currentScreen !== 'Home' && (
             <button onClick={goHome} className="p-2 hover:bg-indigo-900 text-white rounded-lg transition-all"><HomeIcon /></button>
           )}
           <button onClick={() => navigateTo('History')} className="p-2 hover:bg-indigo-900 text-white rounded-lg transition-all"><HistoryIcon /></button>
           <button onClick={() => navigateTo('Settings')} className="p-2 hover:bg-indigo-900 text-white rounded-lg transition-all"><SettingsIcon /></button>
        </div>
      </header>

      <main className="flex-1 flex flex-col overflow-hidden">
        {renderScreen()}
      </main>

      <footer className="bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 py-6 text-center">
        <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">
          TNPSC Prep • Version 2.0
        </p>
        <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1">
          Copyright © Made with <span className="text-rose-500 animate-pulse">❤️</span> Mohi
        </p>
      </footer>

      {showAboutModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 w-full max-w-xs rounded-[2.5rem] p-8 shadow-2xl scale-in-center border border-slate-100 dark:border-slate-700 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-indigo-600"></div>
            <div className="text-center">
              <div className="w-24 h-24 bg-indigo-50 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-indigo-100 dark:border-slate-600 overflow-hidden shadow-inner">
                <img src="/images/saf_logo.jpeg" alt="Syed Ali Fathima J" className="w-full h-full object-cover" />
              </div>
              <h3 className="text-2xl font-black text-slate-800 dark:text-white tracking-tighter">Syed Ali Fathima J</h3>
              <div className="inline-block px-4 py-1.5 bg-indigo-950 text-white text-[10px] font-black uppercase tracking-widest rounded-full mt-3 shadow-lg shadow-indigo-100 dark:shadow-none">
                TNPSC Aspirant
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-6 leading-relaxed">
                Dedicated to simplifying competitive exam preparation through AI innovation.
              </p>
            </div>
            
            <button 
              onClick={() => setShowAboutModal(false)}
              className="w-full py-4 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all mt-8 active:scale-95"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {isOffline && (
        <div className="fixed bottom-0 left-0 right-0 bg-amber-600 text-white text-[10px] font-black py-1 text-center z-[100] animate-pulse">
          OFFLINE MODE ACTIVE
        </div>
      )}
    </div>
  );
};

export default App;
