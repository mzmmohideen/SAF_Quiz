
import React, { useState, useEffect } from 'react';
import { ArrowLeftIcon } from '../constants';
import { storageService } from '../services/storage';
import { geminiService } from '../services/gemini';
import { Language } from '../types';

interface SettingsProps {
  onBack: () => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  language: Language;
}

const Settings: React.FC<SettingsProps> = ({ onBack, darkMode, setDarkMode, language }) => {
  const [breakdown, setBreakdown] = useState<Record<string, Record<Language, number>>>({});
  const [categories, setCategories] = useState<string[]>([]);
  const [serverUrl, setServerUrl] = useState(geminiService.getServerUrl() || '');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved'>('idle');
  const [editingCat, setEditingCat] = useState<{old: string, new: string} | null>(null);

  const fetchData = async () => {
    const [stats, cats] = await Promise.all([
      storageService.getStats(),
      storageService.getCategories()
    ]);
    setBreakdown(stats.languageBreakdown || {});
    setCategories(cats);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredCategories = categories.filter(cat => {
    const langData = breakdown[cat] || { 'English': 0, 'Tamil': 0 };
    return langData[language] > 0;
  });

  const handleSaveUrl = () => {
    geminiService.setServerUrl(serverUrl);
    setSaveStatus('saved');
    setTimeout(() => setSaveStatus('idle'), 2000);
  };

  const handleClearHistory = async () => {
    if (window.confirm("Clear study history? All questions will become 'Fresh' again.")) {
      await storageService.clearHistory();
      await fetchData();
      alert("History cleared.");
    }
  };

  const handleClearData = async (cat: string, lang?: Language) => {
    const msg = lang 
      ? `Delete ALL ${lang} questions for ${cat}?` 
      : `Delete ALL questions for ${cat} (English & Tamil)?`;
      
    if (window.confirm(msg)) {
      await storageService.clearQuestions(cat, lang);
      await fetchData();
    }
  };

  const handleRenameCategory = async () => {
    if (!editingCat || !editingCat.new.trim()) return;
    if (window.confirm(`Rename "${editingCat.old}" to "${editingCat.new}"? This updates all stored questions.`)) {
      await storageService.renameCategory(editingCat.old, editingCat.new.trim());
      setEditingCat(null);
      await fetchData();
    }
  };

  return (
    <div className="p-6 pb-20 dark:bg-slate-900 min-h-full overflow-y-auto">
      <div className="flex items-center gap-2 mb-6">
        <button onClick={onBack} className="p-1 dark:text-white active:scale-90 transition-transform"><ArrowLeftIcon /></button>
        <h2 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">Settings</h2>
      </div>

      <div className="space-y-6">
        <section className="bg-white dark:bg-slate-800 border-2 border-indigo-50 dark:border-slate-700 rounded-3xl p-5 shadow-sm flex items-center justify-between">
           <div>
             <h3 className="text-[10px] font-black uppercase text-indigo-700 dark:text-indigo-400 tracking-widest">Dark Theme</h3>
             <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium">Eye comfort for late sessions</p>
           </div>
           <button 
             onClick={() => setDarkMode(!darkMode)}
             className={`w-14 h-8 rounded-full transition-all relative p-1 ${darkMode ? 'bg-indigo-600' : 'bg-slate-200'}`}
           >
             <div className={`w-6 h-6 bg-white rounded-full shadow-md transition-all transform ${darkMode ? 'translate-x-6' : 'translate-x-0'}`} />
           </button>
        </section>

        <section className="bg-white dark:bg-slate-800 border-2 border-indigo-50 dark:border-slate-700 rounded-[2.5rem] p-6 shadow-sm">
           <h3 className="text-[10px] font-black uppercase text-indigo-700 dark:text-indigo-400 tracking-widest mb-4">Cloud Sync (Sheets)</h3>
           <input 
             type="text" 
             value={serverUrl}
             onChange={(e) => setServerUrl(e.target.value)}
             placeholder="Paste Apps Script URL..."
             className="w-full p-4 bg-slate-50 dark:bg-slate-700 border border-slate-100 dark:border-slate-600 rounded-2xl text-[11px] font-mono mb-3 text-slate-800 dark:text-white outline-none focus:ring-2 ring-indigo-500/20"
           />
           <button onClick={handleSaveUrl} className="w-full py-4 bg-indigo-950 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg active:scale-95 transition-all">
             {saveStatus === 'saved' ? 'URL Saved!' : 'Save Server Link'}
           </button>
        </section>

        <section className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-6 shadow-sm border border-slate-100 dark:border-slate-700">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Subject Library ({language})</h3>
          {filteredCategories.length === 0 ? (
            <p className="text-xs text-slate-400 font-bold text-center py-4 italic uppercase tracking-widest">No subjects for {language}</p>
          ) : (
            <div className="space-y-4">
              {filteredCategories.map(cat => {
                const langData = breakdown[cat] || { 'English': 0, 'Tamil': 0 };
                const hasAny = langData['English'] > 0 || langData['Tamil'] > 0;
                return (
                  <div key={cat} className="space-y-2 pb-4 border-b last:border-0 border-slate-50 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <button 
                        onClick={() => setEditingCat({ old: cat, new: cat })}
                        className="text-xs font-black text-slate-800 dark:text-white truncate max-w-[150px] uppercase hover:text-indigo-600 transition-colors flex items-center gap-1.5"
                      >
                        {cat} <span className="text-[8px] opacity-40">EDIT</span>
                      </button>
                      {hasAny && (
                        <button onClick={() => handleClearData(cat)} className="text-[8px] font-black text-rose-500 bg-rose-50 dark:bg-rose-900/20 px-2 py-1 rounded-md uppercase tracking-widest">Delete</button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <div className={`flex-1 p-2 rounded-xl flex justify-between items-center border ${langData['English'] > 0 ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-100/50 dark:border-indigo-900' : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700'}`}>
                        <span className="text-[9px] font-bold text-indigo-700 dark:text-indigo-400">Eng: {langData['English']}</span>
                        {langData['English'] > 0 && <button onClick={() => handleClearData(cat, 'English')} className="text-rose-400 hover:text-rose-600 px-1 font-black">×</button>}
                      </div>
                      <div className={`flex-1 p-2 rounded-xl flex justify-between items-center border ${langData['Tamil'] > 0 ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-100/50 dark:border-amber-900' : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700'}`}>
                        <span className="text-[9px] font-bold text-amber-700 dark:text-amber-400">Tam: {langData['Tamil']}</span>
                        {langData['Tamil'] > 0 && <button onClick={() => handleClearData(cat, 'Tamil')} className="text-rose-400 hover:text-rose-600 px-1 font-black">×</button>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-3xl p-5 shadow-sm">
           <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">Reset Progress</h3>
           <button onClick={handleClearHistory} className="w-full py-3 bg-amber-600 text-white rounded-xl font-black text-xs uppercase tracking-widest active:scale-95 transition-colors">
             Reset Exam Records
           </button>
        </section>
      </div>

      {editingCat && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-800 w-full max-w-xs rounded-[2.5rem] p-8 shadow-2xl scale-in-center border border-slate-100 dark:border-slate-700">
            <h3 className="text-lg font-black text-slate-800 dark:text-white uppercase tracking-tighter mb-4">Rename Subject</h3>
            <input 
              type="text" 
              value={editingCat.new}
              onChange={(e) => setEditingCat({...editingCat, new: e.target.value})}
              className="w-full p-4 bg-slate-50 dark:bg-slate-700 border-2 border-indigo-50 dark:border-slate-600 rounded-2xl font-bold mb-6 text-slate-800 dark:text-white outline-none focus:border-indigo-500"
              autoFocus
            />
            <div className="flex flex-col gap-2">
              <button 
                onClick={handleRenameCategory}
                className="w-full py-4 bg-indigo-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg active:scale-95 transition-all"
              >
                Apply Change
              </button>
              <button 
                onClick={() => setEditingCat(null)}
                className="w-full py-3 text-slate-400 dark:text-slate-500 font-black text-[10px] uppercase tracking-widest active:scale-95 transition-all"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
