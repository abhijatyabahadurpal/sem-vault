import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FileText,
  Timer,
  Play,
  Pause,
  Square,
  CheckCircle2,
  RotateCcw,
  PenLine,
  Star,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';
import type { Resource } from '@/data';

const PRESET_MINUTES = [30, 60, 90, 120];

export function PYQSimulator({
  resource,
  session,
  onAuth,
  onClose,
}: {
  resource: Resource;
  session: Session | null;
  onAuth: () => void;
  onClose: () => void;
}) {
  const [duration, setDuration] = useState(60);
  const [started, setStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60 * 60);
  const [running, setRunning] = useState(false);
  const [answer, setAnswer] = useState('');
  const [finished, setFinished] = useState(false);
  const [selfRating, setSelfRating] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!started) return;
    if (running) {
      intervalRef.current = window.setInterval(() => {
        setSecondsLeft((v) => {
          if (v <= 1) {
            window.clearInterval(intervalRef.current!);
            setRunning(false);
            setFinished(true);
            return 0;
          }
          return v - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [running, started]);

  function start(mins: number) {
    setDuration(mins);
    setSecondsLeft(mins * 60);
    setStarted(true);
    setRunning(true);
    setFinished(false);
    setAnswer('');
    setSelfRating(null);
    setSaved(false);
  }

  function finishNow() {
    setRunning(false);
    setFinished(true);
    if (intervalRef.current) window.clearInterval(intervalRef.current);
  }

  async function saveAttempt() {
    if (!session) { onAuth(); return; }
    const rating = selfRating ?? 0;
    const { error } = await supabase.from('pyq_attempts').insert({
      user_id: session.user.id,
      resource_id: resource.id,
      duration_minutes: duration,
      submitted_text: answer.trim() || null,
      self_rating: rating,
    });
    if (!error) setSaved(true);
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const progress = started ? ((duration * 60 - secondsLeft) / (duration * 60)) * 100 : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-ink-950/50 backdrop-blur-md animate-fade-in" onClick={onClose} />
      <div className="relative glass-strong w-full sm:max-w-2xl sm:rounded-2xl rounded-t-2xl max-h-[94vh] flex flex-col animate-scale-in overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-ink-100">
          <div className="w-10 h-10 rounded-xl bg-amber-100 grid place-items-center shrink-0">
            <FileText className="w-5 h-5 text-amber-600" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-display font-700 text-base truncate">{resource.title}</h3>
            <p className="text-[11px] text-ink-400 mt-0.5">PYQ Simulator · {resource.subject}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-ink-100 text-ink-500"><Square className="w-4 h-4" /></button>
        </div>

        {!started ? (
          <div className="p-6">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 text-xs font-800 uppercase tracking-[0.16em] mb-3">
              <Timer className="w-4 h-4" /> Choose your time
            </div>
            <p className="text-sm text-ink-500 dark:text-ink-300 mb-5">Simulate exam conditions. Write your answer in the editor, and when the timer ends, self-evaluate on a 0–10 scale.</p>
            <div className="grid grid-cols-4 gap-2 mb-6">
              {PRESET_MINUTES.map((m) => (
                <button key={m} onClick={() => start(m)} className={`rounded-2xl border py-4 text-center transition-all duration-200 hover:scale-105 ${duration === m ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 hover:border-ink-400'}`}>
                  <div className="font-display font-800 text-xl">{m}</div>
                  <div className="text-[10px] uppercase tracking-wide font-700 opacity-70">min</div>
                </button>
              ))}
            </div>
            <button onClick={() => start(duration)} className="w-full rounded-xl bg-ink-900 text-white py-3 text-sm font-800 hover:bg-ink-800 transition-colors inline-flex items-center justify-center gap-2">
              <Play className="w-4 h-4" /> Start {duration}-minute session
            </button>
          </div>
        ) : finished ? (
          <div className="p-6 overflow-y-auto scrollbar-thin">
            <div className="text-center mb-5">
              <div className="w-16 h-16 rounded-3xl bg-brand-100 dark:bg-brand-500/20 grid place-items-center mx-auto mb-3 animate-streak-pop">
                <CheckCircle2 className="w-8 h-8 text-brand-600" />
              </div>
              <h3 className="font-display font-800 text-xl">Time's up!</h3>
              <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Rate your own answer honestly — that's how you improve.</p>
            </div>
            <div className="rounded-2xl bg-white/60 dark:bg-white/5 p-4 max-h-40 overflow-y-auto scrollbar-thin mb-5">
              <p className="text-xs font-800 text-ink-400 uppercase tracking-wide mb-2">Your answer</p>
              <p className="text-sm whitespace-pre-wrap text-ink-700 dark:text-ink-200">{answer || <span className="text-ink-400 italic">No answer written.</span>}</p>
            </div>
            <div className="mb-5">
              <p className="text-xs font-800 text-ink-400 uppercase tracking-wide mb-2">Self-rating</p>
              <div className="flex items-center gap-1">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <button key={n} onClick={() => setSelfRating(n)} className={`w-8 h-8 rounded-lg text-xs font-800 transition-all ${selfRating === n ? 'bg-brand-500 text-white scale-110' : 'bg-ink-100 dark:bg-white/10 text-ink-600 hover:bg-ink-200'}`}>{n}</button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => void saveAttempt()} disabled={saved || !session} className="flex-1 rounded-xl bg-ink-900 text-white py-2.5 text-sm font-800 hover:bg-ink-800 disabled:opacity-50 transition-colors">
                {saved ? 'Saved!' : session ? 'Save attempt' : 'Sign in to save'}
              </button>
              <button onClick={() => start(duration)} className="rounded-xl border border-ink-200 px-4 py-2.5 text-sm font-700 hover:bg-ink-50 transition-colors inline-flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4" /> Retry
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 flex flex-col flex-1 overflow-hidden">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-ink-900 text-white">
                <Timer className="w-4 h-4 text-brand-300" />
                <span className="font-display font-800 text-lg tabular-nums">{mm}:{ss}</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setRunning((r) => !r)} className="p-2.5 rounded-xl border border-ink-200 hover:bg-ink-50 transition-colors">
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button onClick={finishNow} className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 text-white px-3 py-2 text-xs font-800 hover:bg-rose-600 transition-colors">
                  <Square className="w-3.5 h-3.5" /> End
                </button>
              </div>
            </div>
            <div className="h-1.5 rounded-full bg-ink-100 dark:bg-white/10 overflow-hidden mb-4">
              <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all duration-1000" style={{ width: `${progress}%` }} />
            </div>
            <div className="flex items-center gap-1.5 text-xs text-ink-400 mb-2">
              <PenLine className="w-3.5 h-3.5" /> Write your answer below — no formatting, just your thoughts.
            </div>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Start writing your answer…"
              className="flex-1 min-h-[200px] rounded-2xl border border-ink-200 bg-white/70 dark:bg-white/10 p-4 text-sm outline-none focus:border-brand-400 resize-none scrollbar-thin"
            />
          </div>
        )}
      </div>
    </div>
  );
}
