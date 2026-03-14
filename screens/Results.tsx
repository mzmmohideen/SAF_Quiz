
import React, { useState } from 'react';
import { QuizResult } from '../types';
import { ArrowLeftIcon } from '../constants';
// @ts-ignore
import { jsPDF } from 'jspdf';

interface ResultsProps {
  result: QuizResult;
  onGoBack: () => void;
  onRestart: () => void;
  onHome: () => void;
  isHistoryView?: boolean;
}

const Results: React.FC<ResultsProps> = ({ result, onGoBack, onRestart, onHome, isHistoryView = false }) => {
  const [showReview, setShowReview] = useState(isHistoryView);
  const [exporting, setExporting] = useState(false);

  if (!result) return null;

  const percentage = Math.round((result.score / result.total) * 100) || 0;
  
  const getTheme = () => {
    if (percentage >= 80) return { 
      text: 'text-green-600', 
      stroke: '#16a34a', 
      bg: 'bg-green-50', 
      msg: "Excellent! You're TNPSC ready!" 
    };
    if (percentage < 40) return { 
      text: 'text-rose-500', 
      stroke: '#f43f5e', 
      bg: 'bg-rose-50', 
      msg: "Need more focus. Try the Easy level." 
    };
    return { 
      text: 'text-amber-500', 
      stroke: '#f59e0b', 
      bg: 'bg-amber-50', 
      msg: "Good effort! Keep practicing." 
    };
  };

  const theme = getTheme();

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const doc = new jsPDF();
      const margin = 15;
      let y = 20;

      // Header
      doc.setFontSize(22);
      doc.setTextColor(67, 56, 202); // indigo-700
      doc.text("SAF Quiz - Performance Report", margin, y);
      y += 15;

      doc.setFontSize(12);
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text(`Category: ${result.category} (${result.level})`, margin, y);
      y += 7;
      doc.text(`Score: ${result.score} / ${result.total} (${percentage}%)`, margin, y);
      y += 7;
      doc.text(`Date: ${new Date(result.date).toLocaleDateString()}`, margin, y);
      y += 15;

      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y, 200 - margin, y);
      y += 15;

      // Questions Review
      result.questions.forEach((q, idx) => {
        const userAns = result.userAnswers[idx];
        const isCorrect = userAns === q.answer;

        if (y > 270) {
          doc.addPage();
          y = 20;
        }

        doc.setFontSize(10);
        doc.setTextColor(30, 41, 59); // slate-800
        const questionLines = doc.splitTextToSize(`${idx + 1}. ${q.question}`, 170);
        doc.text(questionLines, margin, y);
        y += (questionLines.length * 5) + 2;

        doc.setFontSize(9);
        const ansText = q.options[q.answer];
        const userText = userAns !== undefined ? q.options[userAns] : 'Skipped';

        doc.setTextColor(22, 163, 74); // green-600
        doc.text(`Correct Answer: ${ansText}`, margin + 5, y);
        y += 5;

        if (!isCorrect) {
          doc.setTextColor(225, 29, 72); // rose-600
          doc.text(`Your Answer: ${userText}`, margin + 5, y);
          y += 5;
        } else {
          doc.setTextColor(22, 163, 74);
          doc.text(`Your Answer: ${userText} (Correct)`, margin + 5, y);
          y += 5;
        }

        if (q.explanation) {
          doc.setTextColor(79, 70, 229); // indigo-600
          doc.setFont('helvetica', 'italic');
          const explLines = doc.splitTextToSize(`Exp: ${q.explanation}`, 160);
          doc.text(explLines, margin + 5, y);
          doc.setFont('helvetica', 'normal');
          y += (explLines.length * 4) + 5;
        } else {
          y += 5;
        }
      });

      doc.save(`SAF_Quiz_${result.category}_${Date.now()}.pdf`);
    } catch (e) {
      alert("Failed to generate PDF. Try again.");
    } finally {
      setExporting(false);
    }
  };

  if (showReview) {
    return (
      <div className="flex flex-col h-full bg-slate-50 relative">
        <div className="p-4 bg-white border-b flex items-center gap-3 sticky top-0 z-20">
          <button onClick={() => setShowReview(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><ArrowLeftIcon /></button>
          <div className="flex-1">
            <h2 className="text-lg font-black text-slate-800 uppercase tracking-tighter">Review Answers</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{result.category} • {result.level}</p>
          </div>
        </div>

        <div className="p-6 space-y-6 flex-1 overflow-y-auto pb-32">
          {result.questions.map((q, idx) => {
            const userAns = result.userAnswers[idx];
            const isCorrect = userAns === q.answer;

            return (
              <div key={q.id} className={`bg-white p-6 rounded-3xl border shadow-sm space-y-4 ${isCorrect ? 'border-green-100' : 'border-rose-100'}`}>
                <div className="flex justify-between items-start gap-4">
                  <span className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-xs font-black ${isCorrect ? 'bg-green-100 text-green-700' : 'bg-rose-100 text-rose-700'}`}>
                    {idx + 1}
                  </span>
                  <p className="text-sm font-bold text-slate-800 flex-1 leading-relaxed">{q.question}</p>
                </div>

                <div className="grid gap-2">
                  {q.options.map((opt, oIdx) => {
                    let style = "bg-slate-50 border-slate-50 text-slate-500";
                    if (oIdx === q.answer) style = "bg-green-100 border-green-200 text-green-700 font-bold";
                    else if (oIdx === userAns && !isCorrect) style = "bg-rose-100 border-rose-200 text-rose-700 font-bold";

                    return (
                      <div key={oIdx} className={`p-4 rounded-xl border flex items-center gap-3 text-xs ${style}`}>
                        <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[10px] font-black">{String.fromCharCode(65 + oIdx)}</span>
                        {opt}
                      </div>
                    );
                  })}
                </div>

                {q.explanation && (
                  <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Expert Explanation</p>
                    <p className="text-xs text-indigo-700 leading-relaxed italic">{q.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        
        <div className="p-6 bg-white border-t shadow-[0_-10px_30px_rgba(0,0,0,0.05)] sticky bottom-0 z-30">
          <button 
            onClick={() => setShowReview(false)}
            className="w-full py-5 bg-indigo-900 text-white rounded-[1.8rem] font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-indigo-100 active:scale-95 transition-all"
          >
            {isHistoryView ? 'Back to History' : 'Exit Review Mode'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 flex flex-col items-center animate-in fade-in duration-500 h-full overflow-y-auto">
      <h2 className="text-3xl font-black text-slate-800 mb-8 mt-4">Quiz Complete</h2>

      <div className={`w-full ${theme.bg} p-8 rounded-[3rem] border border-white shadow-xl mb-6 text-center transform transition-all hover:scale-[1.02]`}>
        <div className="mb-4">
           <span className={`text-6xl font-black ${theme.text}`}>{percentage}%</span>
           <p className="text-slate-400 text-[10px] font-black tracking-widest uppercase mt-1">Total Accuracy</p>
        </div>
        <p className="text-4xl font-black text-slate-800 mb-1">{result.score} / {result.total}</p>
        <p className={`text-sm font-bold ${theme.text}`}>{theme.msg}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 w-full mb-6">
        <button 
          onClick={() => setShowReview(true)}
          className="py-4 bg-white text-indigo-600 border-2 border-indigo-50 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-indigo-50 shadow-sm"
        >
          Review Answers
        </button>
        <button 
          onClick={handleExportPDF}
          disabled={exporting}
          className="py-4 bg-indigo-50 text-indigo-700 border-2 border-indigo-100 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-indigo-100 shadow-sm flex items-center justify-center gap-2"
        >
          {exporting ? 'Exporting...' : 'Export PDF'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 w-full mb-8">
        <div className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm text-center">
          <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Time</p>
          <p className="text-lg font-bold text-indigo-700">{Math.floor(result.timeSpent / 60)}m {result.timeSpent % 60}s</p>
        </div>
        <div className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm text-center">
          <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Level</p>
          <p className="text-lg font-bold text-indigo-700">{result.level}</p>
        </div>
      </div>

      {!isHistoryView && (
        <div className="w-full space-y-3 pb-12">
          <button onClick={onRestart} className="w-full py-5 bg-indigo-600 text-white rounded-[1.8rem] font-bold text-xl shadow-lg hover:bg-indigo-700 active:scale-95 transition-all">Try Again</button>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={onGoBack} className="py-4 bg-white text-slate-600 border border-slate-200 rounded-2xl font-bold text-sm hover:bg-slate-50 active:scale-95 transition-all">Categories</button>
            <button onClick={onHome} className="py-4 bg-white text-slate-600 border border-slate-200 rounded-2xl font-bold text-sm hover:bg-slate-50 active:scale-95 transition-all">Go Home</button>
          </div>
        </div>
      )}
      
      {isHistoryView && (
        <button onClick={onGoBack} className="w-full py-5 bg-slate-800 text-white rounded-[1.8rem] font-bold text-xl active:scale-95 transition-all">Back to History</button>
      )}
    </div>
  );
};

export default Results;
