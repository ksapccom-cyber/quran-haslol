"use client";

import { useState } from "react";
import { getTajweedQuizQuestions } from "@/lib/tajweed";

interface TajweedQ {
  id: number;
  question: string;
  options: string[];
  correct: string;
  explanation: string;
}

export default function TajweedTest() {
  const [started, setStarted] = useState(false);
  const [questions] = useState<TajweedQ[]>(getTajweedQuizQuestions);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);

  const startTest = () => {
    setStarted(true);
    setCurrentQ(0);
    setAnswers({});
    setShowResult(false);
    setScore(0);
  };

  const selectAnswer = (qId: number, answer: string) => {
    setAnswers((prev) => ({ ...prev, [qId]: answer }));
  };

  const finishTest = () => {
    let correct = 0;
    for (const q of questions) {
      if (answers[q.id] === q.correct) correct++;
    }
    setScore(correct);
    setShowResult(true);
  };

  if (!started) {
    return (
      <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-8 text-center fade-in">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--primary-dark)] text-white flex items-center justify-center mx-auto mb-4 shadow-md">
          <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
            <path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-[var(--primary-dark)] mb-2">اختبار أحكام التجويد</h2>
        <p className="text-[var(--text-muted)] mb-6">اختبر معرفتك بأحكام تجويد القرآن الكريم! {questions.length} سؤالاً.</p>
        <button onClick={startTest} className="px-8 py-3 bg-[var(--primary)] text-white rounded-xl font-medium hover:bg-[var(--primary-light)] transition-colors">
          ابدأ الاختبار
        </button>
      </div>
    );
  }

  if (showResult) {
    const percentage = Math.round((score / questions.length) * 100);
    return (
      <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-8 text-center fade-in">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${
          percentage >= 80 ? "bg-[var(--success)]/10 text-[var(--success)]" :
          percentage >= 50 ? "bg-[var(--gold-light)] text-[var(--gold-dark)]" :
          "bg-[var(--danger)]/10 text-[var(--danger)]"
        }`}>
          <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
            {percentage >= 80 ? (
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
            ) : (
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm0-4h-2V7h2v8z" />
            )}
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-[var(--primary-dark)] mb-2">النتيجة</h2>
        <p className="text-5xl font-bold text-[var(--primary)] mb-2">{score}/{questions.length}</p>
        <p className="text-[var(--text-muted)] mb-6">{percentage}%</p>

        <div className="text-right space-y-3 mb-6 max-h-60 overflow-y-auto">
          {questions.map((q) => (
            <div key={q.id} className={`p-3 rounded-lg text-sm ${answers[q.id] === q.correct ? "bg-green-900/30" : "bg-red-900/30"}`}>
              <p className="font-medium mb-1">{q.question}</p>
              <p className={`text-xs inline-flex items-center gap-1 ${answers[q.id] === q.correct ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                  {answers[q.id] === q.correct ? (
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                  ) : (
                    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                  )}
                </svg>
                {answers[q.id] !== q.correct && `الإجابة الصحيحة: ${q.correct}`}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">{q.explanation}</p>
            </div>
          ))}
        </div>

        <button onClick={startTest} className="px-8 py-3 bg-[var(--primary)] text-white rounded-xl font-medium hover:bg-[var(--primary-light)] transition-colors">
          إعادة الاختبار
        </button>
      </div>
    );
  }

  const q = questions[currentQ];
  if (!q) return null;

  return (
    <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6 md:p-8 fade-in">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs text-[var(--text-muted)]">سؤال {currentQ + 1} من {questions.length}</span>
      </div>

      <div className="w-full bg-[var(--card-hover)] rounded-full h-1.5 mb-6">
        <div className="bg-[var(--primary)] h-1.5 rounded-full transition-all" style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }} />
      </div>

      <h3 className="text-lg font-medium mb-6 text-right">{q.question}</h3>

      <div className="space-y-3">
        {q.options.map((opt) => (
          <button
            key={opt}
            onClick={() => selectAnswer(q.id, opt)}
            className={`w-full text-right px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${
              answers[q.id] === opt
                ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                : "border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--card-hover)]"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>

      <div className="flex justify-between mt-8">
        <button
          onClick={() => setCurrentQ(Math.max(0, currentQ - 1))}
          disabled={currentQ === 0}
          className="px-4 py-2 text-sm text-[var(--text-muted)] disabled:opacity-30"
        >
          ← السابق
        </button>

        {currentQ < questions.length - 1 ? (
          <button
            onClick={() => setCurrentQ(currentQ + 1)}
            disabled={!answers[q.id]}
            className="px-6 py-2 bg-[var(--primary)] text-white rounded-lg text-sm hover:bg-[var(--primary-light)] disabled:opacity-30"
          >
            التالي →
          </button>
        ) : (
          <button
            onClick={finishTest}
            disabled={Object.keys(answers).length < questions.length}
            className="px-6 py-2 bg-[var(--gold)] text-white rounded-lg text-sm hover:bg-[var(--gold-dark)] disabled:opacity-30"
          >
            إنهاء الاختبار
          </button>
        )}
      </div>
    </div>
  );
}
