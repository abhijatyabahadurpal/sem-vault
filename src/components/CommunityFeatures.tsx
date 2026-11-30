import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Star,
  MessageSquare,
  HandHelping,
  Trophy,
  Flame,
  Target,
  TrendingUp,
  Send,
  Trash2,
  ArrowUp,
  CalendarClock,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { BRANCHES, SEMESTERS, subjectsFor, type BranchId } from '@/data';

/* --------------------------------- Types --------------------------------- */

export type Rating = { id: string; user_id: string; resource_id: string; rating: number };
export type Review = { id: string; resource_id: string; author_name: string; content: string; created_at: string };
export type ResourceRequest = {
  id: string;
  user_id: string;
  branch: BranchId;
  semester: number;
  subject: string;
  notes: string | null;
  upvotes: number;
  created_at: string;
};
export type StudyGoal = { id: string; daily_minutes: number; streak: number; last_met_date: string | null };
export type LeaderboardEntry = {
  name: string;
  initials: string;
  upload_count: number;
  week_days: number;
  distinct_days: number;
};

type RatingSummary = { average: number; count: number };
type RatingMap = Map<string, RatingSummary>;

/* ------------------------------ Shared helpers ----------------------------- */

const TODAY = () => new Date().toISOString().slice(0, 10);
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

/* --------------------------- Ratings & Reviews ----------------------------- */

function StarRow({ value, onChange, disabled }: { value: number; onChange?: (v: number) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={disabled}
          onClick={() => onChange?.(n)}
          className={`p-0.5 transition-transform duration-150 ${!disabled ? 'hover:scale-125 active:scale-110' : 'cursor-default'} ${n <= value ? 'text-amber-400' : 'text-ink-200 dark:text-white/15'}`}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
        >
          <Star className={`w-4 h-4 ${n <= value ? 'fill-amber-400' : ''}`} />
        </button>
      ))}
    </div>
  );
}

export function RatingsReviews({ resourceId, session, onAuth }: { resourceId: string; session: Session | null; onAuth: () => void }) {
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [myRating, setMyRating] = useState(0);
  const [myReview, setMyReview] = useState('');
  const [myAuthor, setMyAuthor] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const [{ data: ratingRows }, { data: reviewRows }] = await Promise.all([
        supabase.from('resource_ratings').select('id, user_id, resource_id, rating').eq('resource_id', resourceId),
        supabase.from('resource_reviews').select('id, resource_id, author_name, content, created_at').eq('resource_id', resourceId).order('created_at', { ascending: false }),
      ]);
      if (!active) return;
      setRatings((ratingRows ?? []) as Rating[]);
      setReviews((reviewRows ?? []) as Review[]);
      if (session) {
        const mine = (ratingRows ?? []).find((r) => (r as Rating).user_id === session.user.id) as Rating | undefined;
        if (mine) setMyRating(mine.rating);
        const myRev = (reviewRows ?? []).find((r) => (r as Review).author_name && session?.user.id) as Review | undefined;
        if (myRev) {
          setMyReview(myRev.content);
          setMyAuthor(myRev.author_name);
        }
      }
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [resourceId, session]);

  const summary = useMemo<RatingSummary>(() => {
    if (!ratings.length) return { average: 0, count: 0 };
    return { average: ratings.reduce((s, r) => s + r.rating, 0) / ratings.length, count: ratings.length };
  }, [ratings]);

  async function submitRating(v: number) {
    if (!session) { onAuth(); return; }
    setMyRating(v);
    const { error } = await supabase.from('resource_ratings').upsert(
      { resource_id: resourceId, user_id: session.user.id, rating: v },
      { onConflict: 'user_id,resource_id' },
    );
    if (error) {
      setMyRating((prev) => (prev === v ? 0 : prev));
      return;
    }
    const { data } = await supabase.from('resource_ratings').select('rating').eq('resource_id', resourceId);
    if (data) setRatings((prev) => {
      const exists = prev.some((r) => r.user_id === session.user.id);
      const updated = exists ? prev.map((r) => (r.user_id === session.user.id ? { ...r, rating: v } : r)) : [...prev, { id: crypto.randomUUID(), user_id: session.user.id, resource_id: resourceId, rating: v }];
      return updated;
    });
    void data;
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!session) { onAuth(); return; }
    if (myReview.trim().length < 1) return;
    setSubmitting(true);
    const author = myAuthor.trim() || (session.user.email?.split('@')[0] ?? 'Anonymous');
    const { data, error } = await supabase.from('resource_reviews').upsert(
      { resource_id: resourceId, user_id: session.user.id, author_name: author, content: myReview.trim() },
      { onConflict: 'user_id,resource_id' },
    ).select('id, resource_id, author_name, content, created_at').maybeSingle();
    setSubmitting(false);
    if (error || !data) return;
    setReviews((prev) => {
      const exists = prev.some((r) => r.author_name === (data as Review).author_name);
      return exists ? prev.map((r) => (r.author_name === (data as Review).author_name ? data as Review : r)) : [data as Review, ...prev];
    });
    setShowReviewForm(false);
  }

  if (loading) return null;

  return (
    <div className="mt-5 border-t border-ink-100 pt-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] font-800 text-ink-400">
          <Star className="w-3.5 h-3.5 text-amber-400" /> Ratings &amp; reviews
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="font-display font-800 text-lg text-ink-800 dark:text-ink-100">{summary.average.toFixed(1)}</span>
          <StarRow value={Math.round(summary.average)} disabled />
          <span className="text-ink-400 font-600">({summary.count})</span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <span className="text-xs text-ink-500 dark:text-ink-300">Your rating:</span>
        <StarRow value={myRating} onChange={(v) => void submitRating(v)} />
        <button
          onClick={() => session ? setShowReviewForm((v) => !v) : onAuth()}
          className="ml-auto inline-flex items-center gap-1.5 text-xs font-700 text-brand-700 dark:text-brand-300 hover:underline"
        >
          <MessageSquare className="w-3.5 h-3.5" /> {showReviewForm ? 'Cancel' : 'Write review'}
        </button>
      </div>

      {showReviewForm && (
        <form onSubmit={submitReview} className="mt-3 animate-slide-up space-y-2">
          <input
            value={myAuthor}
            onChange={(e) => setMyAuthor(e.target.value)}
            placeholder="Your name (optional)"
            className="w-full rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2 text-xs outline-none focus:border-brand-400"
          />
          <textarea
            value={myReview}
            onChange={(e) => setMyReview(e.target.value)}
            placeholder="How helpful was this resource? (max 500 chars)"
            maxLength={500}
            rows={3}
            className="w-full rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2 text-xs outline-none focus:border-brand-400 resize-none"
          />
          <button type="submit" disabled={submitting || myReview.trim().length < 1} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 text-white px-3 py-2 text-xs font-800 hover:bg-brand-600 disabled:opacity-40 transition-colors">
            {submitting ? <span className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            Post review
          </button>
        </form>
      )}

      <div className="mt-3 space-y-2 max-h-44 overflow-y-auto scrollbar-thin">
        {reviews.length === 0 ? (
          <p className="text-xs text-ink-400 italic">No reviews yet. Be the first to share how this helped.</p>
        ) : reviews.map((r) => (
          <div key={r.id} className="rounded-xl bg-white/50 dark:bg-white/5 p-2.5 animate-fade-in">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-800 text-brand-700 dark:text-brand-300">{r.author_name}</span>
              <span className="text-[10px] text-ink-400">{fmtDate(r.created_at)}</span>
            </div>
            <p className="text-xs text-ink-600 dark:text-ink-300 mt-1 leading-relaxed">{r.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------- Request Board ------------------------------ */

export function RequestBoard({ session, onAuth }: { session: Session | null; onAuth: () => void }) {
  const [requests, setRequests] = useState<ResourceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [branch, setBranch] = useState<BranchId>('cse');
  const [semester, setSemester] = useState(3);
  const [subject, setSubject] = useState('Data Structures');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data } = await supabase.from('resource_requests').select('*').order('upvotes', { ascending: false }).limit(20);
      if (active) {
        setRequests((data ?? []) as ResourceRequest[]);
        setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setSubject(subjectsFor(branch, semester)[0].name);
  }, [branch, semester]);

  async function submitRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!session) { onAuth(); return; }
    if (submitting) return;
    setSubmitting(true);
    const { data, error } = await supabase.from('resource_requests').insert({
      branch, semester, subject, notes: notes.trim() || null,
    }).select('*').maybeSingle();
    setSubmitting(false);
    if (error || !data) return;
    setRequests((prev) => [data as ResourceRequest, ...prev]);
    setNotes('');
  }

  async function upvoteRequest(id: string, current: number) {
    if (!session) { onAuth(); return; }
    const { error } = await supabase.from('resource_requests').update({ upvotes: current + 1 }).eq('id', id);
    if (!error) setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, upvotes: r.upvotes + 1 } : r)));
  }

  async function deleteRequest(id: string) {
    const { error } = await supabase.from('resource_requests').delete().eq('id', id);
    if (!error) setRequests((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <section className="glass-shine glass rounded-[28px] p-5 md:p-7 animate-slide-up">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 text-xs font-800 uppercase tracking-[0.16em]">
            <HandHelping className="w-4 h-4" /> Request board
          </div>
          <h2 className="font-display font-800 text-2xl tracking-tight mt-2">Needed here</h2>
          <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Request notes for an empty subject, or upvote what others need most.</p>
        </div>
      </div>

      <form onSubmit={submitRequest} className="grid grid-cols-2 md:grid-cols-[1fr_1fr_1.4fr_2fr_auto] gap-2 mb-4">
        <select value={branch} onChange={(e) => setBranch(e.target.value as BranchId)} className="rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-xs outline-none focus:border-brand-400">
          {BRANCHES.map((b) => <option key={b.id} value={b.id}>{b.short}</option>)}
        </select>
        <select value={semester} onChange={(e) => setSemester(Number(e.target.value))} className="rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-xs outline-none focus:border-brand-400">
          {SEMESTERS.map((s) => <option key={s} value={s}>Sem {s}</option>)}
        </select>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} className="rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-xs outline-none focus:border-brand-400">
          {subjectsFor(branch, semester).map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
        </select>
        <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional details" className="rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-xs outline-none focus:border-brand-400" />
        <button type="submit" disabled={submitting} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink-900 text-white px-4 py-2.5 text-xs font-800 hover:bg-ink-800 disabled:opacity-40 transition-colors">
          {submitting ? <span className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          Request
        </button>
      </form>

      <div className="space-y-2 max-h-72 overflow-y-auto scrollbar-thin">
        {loading ? (
          <div className="text-xs text-ink-400">Loading requests…</div>
        ) : requests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-ink-200 p-5 text-center text-xs text-ink-400">
            No requests yet. Be the first to ask for notes.
          </div>
        ) : requests.map((r, i) => {
          const isMine = session?.user.id === r.user_id;
          return (
            <div
              key={r.id}
              className="flex items-center gap-3 rounded-xl bg-white/50 dark:bg-white/5 p-3 animate-slide-up hover:shadow-soft transition-all"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <button
                onClick={() => void upvoteRequest(r.id, r.upvotes)}
                className="flex flex-col items-center justify-center w-12 shrink-0 rounded-lg bg-ink-50 dark:bg-white/10 hover:bg-brand-50 dark:hover:bg-brand-500/20 transition-colors py-1.5 group"
                title={session ? 'Upvote' : 'Sign in to upvote'}
              >
                <ArrowUp className="w-4 h-4 text-ink-400 group-hover:text-brand-600 transition-colors" />
                <span className="text-xs font-800 mt-0.5">{r.upvotes}</span>
              </button>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-700 truncate">{r.subject}</div>
                <div className="text-[11px] text-ink-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-ink-100 dark:bg-white/10 font-700 uppercase">{r.branch}</span>
                  <span>Sem {r.semester}</span>
                  <span>· {fmtDate(r.created_at)}</span>
                </div>
                {r.notes && <p className="text-xs text-ink-500 dark:text-ink-300 mt-1 line-clamp-2">{r.notes}</p>}
              </div>
              {isMine && (
                <button onClick={() => void deleteRequest(r.id)} className="p-1.5 rounded-lg text-ink-300 hover:text-rose-500 hover:bg-rose-50 transition-colors shrink-0" aria-label="Delete request">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------ Daily Study Goal & Streak ------------------------ */

export function StudyGoalCard({ session, studyMinutes, onAuth }: { session: Session | null; studyMinutes: number; onAuth: () => void }) {
  const [goal, setGoal] = useState<StudyGoal | null>(null);
  const [targetInput, setTargetInput] = useState(60);
  const [loading, setLoading] = useState(true);
  const [streakBump, setStreakBump] = useState(false);

  const today = TODAY();

  const computeStreak = useCallback((lastMet: string | null, prevStreak: number) => {
    if (!lastMet) return 0;
    const diff = Math.floor((new Date(today).getTime() - new Date(lastMet).getTime()) / 86400000);
    if (diff === 0) return prevStreak;
    if (diff === 1) return prevStreak;
    return 0;
  }, [today]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!session) { setGoal(null); setLoading(false); return; }
      const { data } = await supabase.from('study_goals').select('id, daily_minutes, streak, last_met_date').eq('user_id', session.user.id).maybeSingle();
      if (active) {
        setGoal(data as StudyGoal | null);
        setTargetInput((data as StudyGoal | null)?.daily_minutes ?? 60);
        setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [session]);

  // Check if today's minutes meet the goal; update streak if newly met.
  useEffect(() => {
    if (!session || !goal || loading) return;
    if (studyMinutes < goal.daily_minutes) return;
    if (goal.last_met_date === today) return;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yKey = yesterday.toISOString().slice(0, 10);
    const newStreak = goal.last_met_date === yKey ? goal.streak + 1 : 1;
    void supabase.from('study_goals').update({ streak: newStreak, last_met_date: today }).eq('id', goal.id).then(({ error }) => {
      if (!error) {
        setGoal((g) => g ? { ...g, streak: newStreak, last_met_date: today } : g);
        setStreakBump(true);
        setTimeout(() => setStreakBump(false), 800);
      }
    });
  }, [studyMinutes, goal, session, today, loading]);

  async function saveTarget(v: number) {
    if (!session) { onAuth(); return; }
    const clamped = Math.max(1, Math.min(1440, v));
    setTargetInput(clamped);
    if (!goal) {
      const { data } = await supabase.from('study_goals').insert({ user_id: session.user.id, daily_minutes: clamped }).select('id, daily_minutes, streak, last_met_date').maybeSingle();
      if (data) setGoal(data as StudyGoal);
      return;
    }
    const { data } = await supabase.from('study_goals').update({ daily_minutes: clamped }).eq('id', goal.id).select('id, daily_minutes, streak, last_met_date').maybeSingle();
    if (data) setGoal(data as StudyGoal);
  }

  const target = goal?.daily_minutes ?? targetInput;
  const progress = target > 0 ? Math.min(100, (studyMinutes / target) * 100) : 0;
  const met = studyMinutes >= target && session;

  if (loading) return null;

  return (
    <section className="glass rounded-[28px] p-5 md:p-7 animate-slide-up overflow-hidden relative">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300 text-xs font-800 uppercase tracking-[0.16em]">
            <Target className="w-4 h-4" /> Daily goal
          </div>
          <h2 className="font-display font-800 text-2xl tracking-tight mt-2">
            {session ? `${studyMinutes} / ${target} min` : 'Set a study goal'}
          </h2>
        </div>
        {session && (
          <div className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl ${met ? 'bg-brand-50 dark:bg-brand-500/15' : 'bg-ink-100 dark:bg-white/10'} transition-all ${streakBump ? 'animate-streak-pop' : ''}`}>
            <Flame className={`w-5 h-5 ${met ? 'text-amber-500' : 'text-ink-400'} ${streakBump ? 'animate-pulse' : ''}`} />
            <div>
              <div className="font-display font-800 text-xl leading-none">{goal?.streak ?? 0}</div>
              <div className="text-[9px] uppercase tracking-[0.12em] text-ink-400 font-700">day streak</div>
            </div>
          </div>
        )}
      </div>

      {session ? (
        <>
          <div className="h-3 rounded-full bg-ink-100 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600 transition-all duration-700 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-ink-500 dark:text-ink-300">
            <span>Target:</span>
            <input
              type="number"
              min="1"
              max="1440"
              value={targetInput}
              onChange={(e) => setTargetInput(Number(e.target.value))}
              onBlur={(e) => void saveTarget(Number(e.target.value))}
              className="w-20 rounded-lg border border-ink-200 bg-white/70 dark:bg-white/10 px-2 py-1.5 text-center outline-none focus:border-brand-400"
            />
            <span>min/day</span>
            {met && <span className="ml-auto inline-flex items-center gap-1 text-brand-700 dark:text-brand-300 font-800"><Sparkles className="w-3.5 h-3.5" /> Goal met!</span>}
          </div>
        </>
      ) : (
        <button onClick={onAuth} className="text-sm font-800 text-brand-700 dark:text-brand-300 hover:underline">
          Sign in to set a daily minutes target and track your streak.
        </button>
      )}
    </section>
  );
}

/* ------------------------- Contributor Leaderboard ------------------------- */

export function LeaderboardCard({ session, onAuth }: { session: Session | null; onAuth: () => void }) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data } = await supabase.from('contributor_leaderboard').select('*').order('upload_count', { ascending: false }).limit(8);
      if (active) {
        setEntries((data ?? []) as LeaderboardEntry[]);
        setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const maxUploads = entries.length ? entries[0].upload_count : 1;
  const medals = ['bg-amber-400 text-amber-950', 'bg-ink-300 text-ink-900', 'bg-orange-300 text-orange-950'];

  return (
    <section className="glass-dark rounded-[28px] p-5 md:p-7 text-white animate-slide-up overflow-hidden relative">
      <div className="flex items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2 text-amber-300 text-xs font-800 uppercase tracking-[0.16em]">
            <Trophy className="w-4 h-4" /> Leaderboard
          </div>
          <h2 className="font-display font-800 text-2xl tracking-tight mt-2">Top contributors</h2>
          <p className="text-white/55 text-sm mt-1">Ranked by uploads, with a weekly streak badge.</p>
        </div>
        {!session && (
          <button onClick={onAuth} className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-800 hover:bg-white/15 transition-colors shrink-0">
            Join the board
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        {loading ? (
          <div className="text-xs text-white/50">Loading leaderboard…</div>
        ) : entries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 p-5 text-center text-xs text-white/50">
            No contributions yet. Upload the first resource to claim the top spot.
          </div>
        ) : entries.map((entry, i) => {
          const pct = (entry.upload_count / maxUploads) * 100;
          return (
            <div
              key={entry.name}
              className="group flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/5 transition-colors animate-slide-up"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <span className={`w-6 h-6 rounded-lg grid place-items-center text-xs font-800 shrink-0 ${i < 3 ? medals[i] : 'bg-white/10 text-white/60'}`}>
                {i + 1}
              </span>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-400 to-brand-700 grid place-items-center text-[10px] font-700 shrink-0">
                {entry.initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-700 truncate">{entry.name}</span>
                  {entry.week_days >= 3 && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-200 text-[9px] font-800 uppercase tracking-wide shrink-0">
                      <Flame className="w-2.5 h-2.5" /> {entry.week_days}d
                    </span>
                  )}
                </div>
                <div className="h-1.5 mt-1 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-300 transition-all duration-700" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <span className="text-sm font-display font-800 text-amber-200 shrink-0">{entry.upload_count}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
