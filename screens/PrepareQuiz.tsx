
import React, { useState, useEffect, useMemo } from 'react';
import { CameraIcon, UploadIcon, ArrowLeftIcon, CheckCircleIcon, ChevronDownIcon } from '../constants';
import { AppScreen, Language } from '../types';
import { geminiService, GeminiResponse } from '../services/gemini';
import { storageService } from '../services/storage';
// @ts-ignore
import * as pdfjsLib from 'pdfjs-dist';
// @ts-ignore
import Tesseract from 'tesseract.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://esm.sh/pdfjs-dist@4.10.38/build/pdf.worker.mjs';

interface PrepareQuizProps {
  onBack: () => void;
  onNavigate: (screen: AppScreen) => void;
  selectedLanguage: Language;
}

const PrepareQuiz: React.FC<PrepareQuizProps> = ({ onBack, onNavigate, selectedLanguage }) => {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{count: number} | null>(null);
  
  const [pendingResponse, setPendingResponse] = useState<GeminiResponse | null>(null);
  const [existingCategories, setExistingCategories] = useState<string[]>([]);
  const [categoryStats, setCategoryStats] = useState<Record<string, Record<string, number>>>({});
  const [chosenCategory, setChosenCategory] = useState('');

  useEffect(() => {
    const loadCats = async () => {
      const [cats, stats] = await Promise.all([
        storageService.getCategories(),
        storageService.getStats()
      ]);
      setExistingCategories(cats);
      setCategoryStats(stats.languageBreakdown || {});
    };
    loadCats();
  }, []);

  // Sync chosenCategory when gemini returns a result
  useEffect(() => {
    if (pendingResponse) {
      setChosenCategory(pendingResponse.predictedCategory);
    }
  }, [pendingResponse]);

  // Filter categories that match the language of the detected questions
  const filteredExistingCategories = useMemo(() => {
    const targetLang = pendingResponse && pendingResponse.questions.length > 0 
      ? pendingResponse.questions[0].language 
      : selectedLanguage;

    return existingCategories.filter(cat => {
      const stats = categoryStats[cat];
      return !stats || stats[targetLang] > 0;
    });
  }, [existingCategories, categoryStats, pendingResponse, selectedLanguage]);

  const isActuallyNew = chosenCategory.trim().length > 0 && 
    !existingCategories.some(c => c.trim().toLowerCase() === chosenCategory.trim().toLowerCase());

  const preprocessImage = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d')!;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    for (let i = 0; i < data.length; i += 4) {
      const avg = (data[i] * 0.299 + data[i+1] * 0.587 + data[i+2] * 0.114);
      const threshold = 120;
      const v = avg > threshold ? 255 : 0;
      data[i] = v; data[i+1] = v; data[i+2] = v;
    }
    ctx.putImageData(imageData, 0, 0);
  };

  const handleProcess = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (loading) return;
    if (!navigator.onLine) {
      setError("Active Internet required for AI analysis.");
      return;
    }

    const files = Array.from(e.target.files || []) as File[];
    if (files.length === 0) return;

    setLoading(true);
    setError(null);
    setSuccessData(null);
    setPendingResponse(null);
    let text = '';

    try {
      for (const file of files) {
        if (file.type === 'application/pdf') {
          setStatus('Analyzing PDF...');
          const arrayBuffer = await file.arrayBuffer();
          const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
          
          for (let i = 1; i <= Math.min(pdf.numPages, 10); i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            const pageText = content.items.map((it: any) => it.str).join(' ');
            
            if (pageText.trim().length > 150) {
              text += pageText + '\n';
            } else {
              setStatus(`Scanning Page ${i} (OCR)...`);
              const viewport = page.getViewport({ scale: 2.8 }); 
              const canvas = document.createElement('canvas');
              const ctx = canvas.getContext('2d')!;
              canvas.height = viewport.height;
              canvas.width = viewport.width;
              await page.render({ canvasContext: ctx, viewport }).promise;
              preprocessImage(canvas);
              const { data } = await Tesseract.recognize(canvas.toDataURL(), 'eng+tam');
              text += data.text + '\n';
            }
          }
        } else {
          setStatus('Sharpening Photo...');
          const img = new Image();
          const reader = new FileReader();
          
          await new Promise((resolve) => {
            reader.onload = (re) => { img.src = re.target?.result as string; resolve(null); };
            reader.readAsDataURL(file);
          });

          await new Promise((resolve) => { img.onload = resolve; });

          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d')!;
          const maxDim = 3000;
          let w = img.width, h = img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w *= ratio; h *= ratio;
          }
          canvas.width = w, canvas.height = h;
          ctx.drawImage(img, 0, 0, w, h);
          preprocessImage(canvas);
          
          setStatus('Deep OCR Analysis...');
          const { data } = await Tesseract.recognize(canvas.toDataURL(), 'eng+tam');
          text += data.text + '\n';
        }
      }

      if (text.trim().length < 40) throw new Error("Could not read enough text. Try a clearer photo.");

      setStatus('AI Extracting Questions...');
      const result = await geminiService.generateMCQsFromText(text);
      
      if (result.questions.length === 0) throw new Error("No exam material found.");

      setPendingResponse(result);
      setStatus('');

    } catch (err: any) {
      setError(err.message || "Failed to process scan.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSave = async () => {
    if (!pendingResponse) return;
    const finalCategory = chosenCategory.trim();
    if (!finalCategory) {
      alert("Subject name is required.");
      return;
    }

    setLoading(true);
    setStatus('Updating Library...');
    
    try {
      const questionsWithFixedCategory = pendingResponse.questions.map(q => ({
        ...q,
        category: finalCategory
      }));

      const savedCount = await storageService.saveQuestions(questionsWithFixedCategory);
      
      if (savedCount > 0) {
        setSuccessData({ count: savedCount });
        setPendingResponse(null);
        setTimeout(() => onNavigate('Home'), 1800);
      } else {
        setError("Filtered as duplicate questions.");
        setPendingResponse(null);
      }
    } catch (err: any) {
      setError("Error while saving. Try again.");
    } finally {
      setLoading(false);
      setStatus('');
    }
  };

  return (
    <div className="relative p-6 pb-24 max-w-full dark:bg-slate-900 min-h-full overflow-y-auto">
      {/* Modal Loading Overlay - Only blocks buttons, keeps header clickable via relative stacking if needed, but here we block interaction while processing */}
      {loading && (
        <div className="fixed inset-0 z-[150] bg-slate-900/40 dark:bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-800 p-10 rounded-[3rem] shadow-2xl text-center flex flex-col items-center border border-slate-100 dark:border-slate-700 scale-in-center">
            <div className="w-16 h-16 border-4 border-indigo-600 dark:border-indigo-400 border-t-transparent rounded-full animate-spin mb-6"></div>
            <h3 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tighter mb-2">Processing</h3>
            <p className="font-black text-indigo-600 dark:text-indigo-400 uppercase text-[10px] tracking-[0.2em] animate-pulse">{status}</p>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 mb-8">
        <button onClick={onBack} className="p-1 dark:text-white active:scale-90 transition-transform">
          <ArrowLeftIcon />
        </button>
        <h2 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">New Quiz</h2>
      </div>

      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <label className={`flex flex-col items-center justify-center p-8 bg-indigo-950 rounded-[2.5rem] shadow-xl text-white transition-all ${loading ? 'opacity-50 grayscale cursor-not-allowed' : 'cursor-pointer active:scale-95'}`}>
            <input 
              type="file" 
              accept="image/*" 
              capture="environment" 
              className="hidden" 
              onChange={handleProcess} 
              disabled={loading} 
            />
            <CameraIcon />
            <span className="mt-3 font-black text-[10px] uppercase tracking-widest text-center">Capture</span>
          </label>

          <label className={`flex flex-col items-center justify-center p-8 bg-white dark:bg-slate-800 border-2 border-indigo-50 dark:border-slate-700 rounded-[2.5rem] text-indigo-900 dark:text-indigo-300 transition-all ${loading ? 'opacity-50 grayscale cursor-not-allowed' : 'cursor-pointer active:scale-95'}`}>
            <input 
              type="file" 
              accept="image/*,application/pdf" 
              className="hidden" 
              onChange={handleProcess} 
              disabled={loading} 
            />
            <UploadIcon />
            <span className="mt-3 font-black text-[10px] uppercase tracking-widest text-center">Upload</span>
          </label>
        </div>

        {error && (
          <div className="p-6 bg-rose-50 dark:bg-rose-900/30 border-2 border-rose-100 dark:border-rose-900/50 rounded-[2rem] text-rose-600 dark:text-rose-400 text-sm font-black flex gap-3 shadow-lg scale-in-center">
            <span className="text-xl">⚠️</span> 
            <span className="leading-tight pt-0.5">{error}</span>
          </div>
        )}

        {successData && (
          <div className="p-6 bg-green-50 dark:bg-green-900/30 border border-green-100 dark:border-green-900/50 rounded-[2.5rem] text-green-800 dark:text-green-400 shadow-sm scale-in-center">
            <div className="flex items-center gap-3">
              <CheckCircleIcon /> 
              <span className="font-black uppercase text-xs">Library Updated (+{successData.count})</span>
            </div>
          </div>
        )}
      </div>

      {pendingResponse && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-800 w-full max-w-sm rounded-[3rem] p-8 shadow-2xl scale-in-center border border-slate-100 dark:border-slate-700 overflow-hidden">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 rounded-3xl flex items-center justify-center mx-auto mb-4 text-2xl">📚</div>
              <h3 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">Content Detected</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-bold mt-2">
                Successfully extracted {pendingResponse.questions.length} items.
              </p>
            </div>

            <div className="space-y-4 max-h-[45vh] overflow-y-auto pr-2 custom-scrollbar">
              <div className="bg-slate-50 dark:bg-slate-700/30 p-4 rounded-2xl border border-slate-100 dark:border-slate-600">
                <label className="text-[9px] font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-widest block mb-1">Subject Name</label>
                <input 
                  type="text" 
                  value={chosenCategory}
                  onChange={(e) => setChosenCategory(e.target.value)}
                  className="w-full bg-transparent font-bold text-slate-800 dark:text-white outline-none placeholder:text-slate-300"
                  placeholder="e.g. History, Biology..."
                />
              </div>

              {filteredExistingCategories.length > 0 && (
                <div className="bg-indigo-50/50 dark:bg-indigo-900/20 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/50">
                  <label className="text-[9px] font-black uppercase text-indigo-700 dark:text-indigo-400 tracking-widest block mb-2">Add to Existing Subject</label>
                  <div className="relative">
                    <select 
                      value={filteredExistingCategories.includes(chosenCategory) ? chosenCategory : ""}
                      onChange={(e) => setChosenCategory(e.target.value)}
                      className="w-full bg-white dark:bg-slate-700 p-2 rounded-xl text-xs font-bold text-slate-800 dark:text-white border border-slate-200 dark:border-slate-600 outline-none appearance-none"
                    >
                      <option value="" disabled>Choose existing...</option>
                      {filteredExistingCategories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-2.5 pointer-events-none text-slate-400">
                      <ChevronDownIcon />
                    </div>
                  </div>
                </div>
              )}

              {isActuallyNew && chosenCategory.trim().length > 0 && (
                <div className="flex items-center justify-center gap-2 py-2 animate-in fade-in slide-in-from-top-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                  <p className="text-[9px] text-amber-600 dark:text-amber-400 font-black uppercase tracking-widest">✨ Will create a new category</p>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 mt-8">
              <button 
                onClick={handleConfirmSave}
                className="w-full py-5 bg-indigo-950 text-white rounded-[1.8rem] font-black text-xs uppercase tracking-[0.2em] shadow-xl active:scale-95 transition-all"
              >
                Save to Library
              </button>
              <button 
                onClick={() => setPendingResponse(null)}
                className="w-full py-3 text-slate-400 dark:text-slate-500 font-black text-[10px] uppercase tracking-widest active:scale-95"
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

export default PrepareQuiz;
