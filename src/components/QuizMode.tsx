import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  HelpCircle,
  Check,
  X,
  RotateCcw,
  Trophy,
  Sparkles,
  ChevronRight,
  Brain,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { Reveal } from '@/lib/useReveal';

type Question = {
  id: string;
  subject: string;
  question: string;
  options: string[];
  answer_index: number;
  explanation: string | null;
};

type Attempt = {
  id: string;
  subject: string;
  score: number;
  total: number;
  created_at: string;
};

const SUBJECTS = [
  'Data Structures',
  'Operating Systems',
  'Database Systems',
  'Analog Circuits',
  'Thermodynamics',
  'Fluid Mechanics',
];

export function QuizMode({ session, onAuth }: { session: Session | null; onAuth: () => void }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [subject, setSubject] = useState<string | null>(null);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAttempts = useCallback(async () => {
    if (!session) { setAttempts([]); return; }
    const { data } = await supabase.from('quiz_attempts')
      .select('id, subject, score, total, created_at')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false }).limit(5);
    setAttempts((data ?? []) as Attempt[]);
  }, [session]);

  const loadQuestions = useCallback(async (subj: string) => {
    const { data } = await supabase.from('quiz_questions')
      .select('id, subject, question, options, answer_index, explanation')
      .eq('subject', subj);
    const shuffled = ((data ?? []) as Question[]).sort(() => Math.random() - 0.5).slice(0, 5);
    setQuestions(shuffled);
    setLoading(false);
  }, []);

  useEffect(() => { void loadAttempts(); }, [loadAttempts]);

  function startQuiz(subj: string) {
    setSubject(subj);
    setCurrent(0);
    setSelected(null);
    setRevealed(false);
    setScore(0);
    setAnswers([]);
    setFinished(false);
    setLoading(true);
    void loadQuestions(subj);
  }

  function answer(idx: number) {
    if (revealed) return;
    setSelected(idx);
    setRevealed(true);
    const correct = idx === questions[current].answer_index;
    if (correct) setScore((s) => s + 1);
    setAnswers((prev) => [...prev, idx]);
  }

  function next() {
    if (current + 1 >= questions.length) {
      setFinished(true);
      if (session && subject) {
        void supabase.from('quiz_attempts').insert({
          user_id: session.user.id,
          subject,
          score,
          total: questions.length,
          answers,
        }).then(({ error }) => {
          if (!error) void loadAttempts();
        });
      }
      return;
    }
    setCurrent((i) => i + 1);
    setSelected(null);
    setRevealed(false);
  }

  function reset() {
    setSubject(null);
    setQuestions([]);
    setFinished(false);
    setCurrent(0);
    setScore(0);
  }

  const bestScore = useMemo(() => {
    if (!attempts.length) return null;
    return attempts.reduce((best, a) => (a.score / a.total > best.score / best.total ? a : best));
  }, [attempts]);

  if (finished && subject) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <section className="glass-shine glass rounded-[28px] p-6 md:p-8 animate-slide-up text-center">
        <div className={`w-20 h-20 rounded-3xl grid place-items-center mx-auto mb-4 ${pct >= 80 ? 'bg-brand-100 text-brand-600' : pct >= 50 ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-600'} animate-streak-pop`}>
          {pct >= 50 ? <Trophy className="w-10 h-10" /> : <RotateCcw className="w-10 h-10" />}
        </div>
        <h2 className="font-display font-800 text-3xl tracking-tight">{score} / {questions.length}</h2>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-2">{pct >= 80 ? 'Excellent work!' : pct >= 50 ? 'Good effort — keep going.' : 'Review the material and try again.'}</p>
        <div className="mt-5 flex items-center justify-center gap-3">
          <button onClick={() => startQuiz(subject)} className="inline-flex items-center gap-2 rounded-xl bg-ink-900 text-white px-4 py-2.5 text-sm font-800 hover:bg-ink-800 transition-colors">
            <RotateCcw className="w-4 h-4" /> Try again
          </button>
          <button onClick={reset} className="inline-flex items-center gap-2 rounded-xl border border-ink-200 px-4 py-2.5 text-sm font-700 hover:bg-ink-50 transition-colors">
            <ChevronRight className="w-4 h-4" /> Other subjects
          </button>
        </div>
      </section>
    );
  }

  if (subject && questions.length > 0) {
    const q = questions[current];
    return (
      <section className="glass-shine glass rounded-[28px] p-6 md:p-8 animate-slide-up">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300 text-xs font-800 uppercase tracking-[0.16em]">
            <Brain className="w-4 h-4" /> {subject} · {current + 1}/{questions.length}
          </div>
          <button onClick={reset} className="text-xs font-700 text-ink-400 hover:text-ink-700">Exit</button>
        </div>
        <div className="h-1.5 rounded-full bg-ink-100 dark:bg-white/10 overflow-hidden mb-6">
          <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600 transition-all duration-500" style={{ width: `${((current) / questions.length) * 100}%` }} />
        </div>
        <h3 className="font-display font-700 text-lg md:text-xl leading-snug mb-5">{q.question}</h3>
        <div className="grid grid-cols-1 gap-2.5">
          {q.options.map((opt, idx) => {
            const isCorrect = idx === q.answer_index;
            const isSelected = idx === selected;
            let cls = 'border-ink-200 bg-white/60 dark:bg-white/5 hover:border-brand-300 hover:bg-brand-50/50';
            if (revealed) {
              if (isCorrect) cls = 'border-brand-500 bg-brand-50 dark:bg-brand-500/20';
              else if (isSelected) cls = 'border-rose-400 bg-rose-50 dark:bg-rose-500/15';
              else cls = 'border-ink-200 bg-white/40 dark:bg-white/5 opacity-60';
            }
            return (
              <button
                key={idx}
                onClick={() => answer(idx)}
                disabled={revealed}
                className={`text-left rounded-2xl border p-4 transition-all duration-200 ${cls} ${!revealed ? 'hover:scale-[1.01]' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <span className={`w-7 h-7 rounded-lg grid place-items-center text-xs font-800 shrink-0 ${revealed && isCorrect ? 'bg-brand-500 text-white' : revealed && isSelected ? 'bg-rose-500 text-white' : 'bg-ink-100 dark:bg-white/10 text-ink-600'}`}>
                    {revealed && isCorrect ? <Check className="w-4 h-4" /> : revealed && isSelected ? <X className="w-4 h-4" /> : String.fromCharCode(65 + idx)}
                  </span>
                  <span className="text-sm font-600">{opt}</span>
                </div>
              </button>
            );
          })}
        </div>
        {revealed && q.explanation && (
          <div className="mt-4 rounded-2xl bg-ink-50 dark:bg-white/5 p-4 animate-slide-up">
            <p className="text-xs text-ink-600 dark:text-ink-300 leading-relaxed"><span className="font-800">Explanation: </span>{q.explanation}</p>
          </div>
        )}
        {revealed && (
          <button onClick={next} className="mt-5 w-full rounded-xl bg-ink-900 text-white py-3 text-sm font-800 hover:bg-ink-800 transition-colors animate-fade-in">
            {current + 1 >= questions.length ? 'See results' : 'Next question'}
          </button>
        )}
      </section>
    );
  }

  return (
    <section id="quiz" className="glass-shine glass rounded-[28px] p-6 md:p-8 animate-slide-up">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300 text-xs font-800 uppercase tracking-[0.16em]">
            <HelpCircle className="w-4 h-4" /> Quick quiz
          </div>
          <h2 className="font-display font-800 text-2xl tracking-tight mt-2">Test yourself in 5 questions</h2>
          <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Pick a subject. Instant scoring with explanations.</p>
        </div>
        {bestScore && (
          <div className="hidden sm:flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] uppercase tracking-wide font-800 text-ink-400">Best</span>
            <span className="font-display font-800 text-lg text-brand-600">{bestScore.score}/{bestScore.total}</span>
          </div>
        )}
      </div>

      <Reveal stagger className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {SUBJECTS.map((s) => (
          <button
            key={s}
            onClick={() => startQuiz(s)}
            disabled={loading}
            className="sweep-on-hover glass rounded-2xl p-4 text-left lift-glow disabled:opacity-50"
          >
            <div className="w-9 h-9 rounded-xl bg-brand-100 dark:bg-brand-500/20 grid place-items-center text-brand-600 dark:text-brand-300 mb-3">
              <Brain className="w-4 h-4" />
            </div>
            <div className="text-sm font-700 leading-snug">{s}</div>
            <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-700 text-ink-400">
              Start <ChevronRight className="w-3 h-3" />
            </div>
          </button>
        ))}
      </Reveal>

      {session && attempts.length > 0 && (
        <div className="mt-6 border-t border-ink-100 pt-4">
          <div className="text-[11px] uppercase tracking-[0.14em] font-800 text-ink-400 mb-3">Recent attempts</div>
          <div className="space-y-2">
            {attempts.map((a) => (
              <div key={a.id} className="flex items-center gap-3 rounded-xl bg-white/50 dark:bg-white/5 p-2.5">
                <span className="text-xs font-700 flex-1 truncate">{a.subject}</span>
                <span className="text-xs font-800 text-brand-600">{a.score}/{a.total}</span>
                <span className="text-[10px] text-ink-400">{new Date(a.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!session && (
        <button onClick={onAuth} className="mt-5 text-xs font-800 text-brand-700 dark:text-brand-300 hover:underline inline-flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5" /> Sign in to save your scores
        </button>
      )}
    </section>
  );
}
