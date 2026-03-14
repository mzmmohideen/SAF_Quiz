
import { GoogleGenAI, Type } from "@google/genai";
import { Question } from '../types';

export interface GeminiResponse {
  predictedCategory: string;
  questions: Question[];
}

const SERVER_URL_KEY = 'saf_quiz_server_url';

export const geminiService = {
  getServerUrl(): string | null {
    return localStorage.getItem(SERVER_URL_KEY);
  },

  setServerUrl(url: string) {
    localStorage.setItem(SERVER_URL_KEY, url);
  },

  async generateMCQsFromText(
    text: string
  ): Promise<GeminiResponse> {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
    
    const prompt = `You are a strict TNPSC Exam Expert. 
    TASK: Extract as many high-quality, professional MCQs as possible from the provided text.
    
    GOAL: 
    - Aim for a minimum of 15-20 questions if the content is substantial.
    - Be extremely exhaustive: extract questions for every date, place, name, policy, and fact.
    
    CRITICAL QUALITY RULES (FORBIDDEN PHRASES):
    1. STAND-ALONE CLARITY: Every question must be fully self-contained. It must make sense to someone who has NOT read the source text.
    2. NO CONTEXTUAL REFERENCES: NEVER use phrases like "According to the chart", "In the given text", "As mentioned above", "Based on this data", or "Which of the following is NOT in the list".
    3. REPLACE PRONOUNS: Instead of "When did he...", use the actual name (e.g., "When did Periyar..."). Instead of "What is its...", use the subject (e.g., "What is the boiling point of...").
    4. EXTERNAL VALIDITY: A user should be able to copy-paste the question into Google and find the answer.
    5. MAXIMUM COVERAGE: Do not summarize. If a sentence has two facts, create two questions.
    
    TNPSC RULES:
    - Focus on History, Geography, Polity, Economy, Unit 8/9, Science, and Ethics.
    - If the input text is mostly TAMIL, generate questions in TAMIL and ensure predictedCategory is in TAMIL.
    - If the input text is mostly ENGLISH, generate questions in ENGLISH.
    
    TEXT CONTENT:
    ${text.substring(0, 15000)}`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              predictedCategory: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: { 
                      type: Type.ARRAY, 
                      items: { type: Type.STRING },
                      minItems: 4,
                      maxItems: 4
                    },
                    answer: { type: Type.INTEGER },
                    category: { type: Type.STRING },
                    level: { type: Type.STRING },
                    language: { type: Type.STRING },
                    explanation: { type: Type.STRING }
                  },
                  required: ["question", "options", "answer", "category", "level", "language"]
                }
              }
            },
            required: ["predictedCategory", "questions"]
          }
        }
      });

      const result = JSON.parse(response.text || '{"predictedCategory": "General", "questions": []}') as GeminiResponse;
      
      const serverUrl = this.getServerUrl();
      if (serverUrl && result.questions?.length > 0) {
        this.logToSpreadsheet(serverUrl, result.questions);
      }

      return result;
    } catch (error) {
      console.error("Gemini Error:", error);
      throw new Error("AI failed to extract enough questions. Please ensure the scan is clear and contains TNPSC-relevant study material.");
    }
  },

  async logToSpreadsheet(url: string, questions: Question[]) {
    try {
      await fetch(url, {
        method: 'POST',
        body: JSON.stringify({ action: 'recordQuestions', questions }),
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }
      });
    } catch (e) {
      console.warn("Cloud log failed:", e);
    }
  }
};
