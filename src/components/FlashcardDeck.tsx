import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Layers,
  Plus,
  Trash2,
  RotateCcw,
  Check,
  X,
  ChevronRight,
  Brain,
  Sparkles,
  Clock,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { Reveal } from '@/lib/useReveal';

type Deck = {
  id: string;
  title: string;
  subject: string;
  resource_id: string | null;
  created_at: string;
};

type Card = {
  id: string;
  deck_id: string;
  front: string;
  back: string;
  ease: number;
  interval_days: number;
  due_date: string;
  review_count: number;
};

const SUBJECTS = [
  'Data Structures',
  'Operating Systems',
  'Database Systems',
  'Algorithms',
  'Analog Circuits',
  'Digital Electronics',
  'Thermodynamics',
  'Fluid Mechanics',
  'Engineering Mathematics',
];

function sm2(card: Card, quality: 'again' | 'hard' | 'good' | 'easy'): Pick<Card, 'ease' | 'interval_days' | 'due_date' | 'review_count'> {
  let ease = card.ease;
  let interval = card.interval_days;
  const q = quality === 'again' ? 0 : quality === 'hard' ? 3 : quality === 'good' ? 4 : 5;
  if (q < 3) {
    interval = 0;
  } else {
    ease = Math.max(1.3, ease + (0.1 - (5 - q) * 0.08));
    interval = Math.max(1, Math.round((interval === 0 ? 1 : interval) * (q >= 5 ? ease : ease - 0.15)));
  }
  const due = new Date();
  due.setDate(due.getDate() + interval);
  return { ease: Math.round(ease * 10) / 10, interval_days: interval, due_date: due.toISOString().slice(0, 10), review_count: card.review_count + 1 };
}

export function FlashcardDeck({ session, onAuth }: { session: Session | null; onAuth: () => void }) {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [activeDeck, setActiveDeck] = useState<Deck | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState(SUBJECTS[0]);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [studied, setStudied] = useState(0);
  const [addingCardTo, setAddingCardTo] = useState<string | null>(null);

  const loadDecks = useCallback(async () => {
    if (!session) { setDecks([]); setCards([]); setLoading(false); return; }
    const [{ data: deckRows }, { data: cardRows }] = await Promise.all([
      supabase.from('flashcard_decks').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false }),
      supabase.from('flashcards').select('id, deck_id, front, back, ease, interval_days, due_date, review_count'),
    ]);
    setDecks((deckRows ?? []) as Deck[]);
    setCards((cardRows ?? []) as Card[]);
    setLoading(false);
  }, [session]);

  useEffect(() => { void loadDecks(); }, [loadDecks]);

  const dueCards = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    if (!activeDeck) return [];
    return cards.filter((c) => c.deck_id === activeDeck.id && c.due_date <= today);
  }, [cards, activeDeck]);

  async function createDeck(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !newTitle.trim()) return;
    const { data } = await supabase.from('flashcard_decks')
      .insert({ user_id: session.user.id, title: newTitle.trim(), subject: newSubject })
      .select('*').maybeSingle();
    if (data) {
      setDecks((prev) => [data as Deck, ...prev]);
      setNewTitle('');
      setCreating(false);
    }
  }

  async function addCard(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !newFront.trim() || !newBack.trim() || !addingCardTo) return;
    const { data } = await supabase.from('flashcards')
      .insert({ deck_id: addingCardTo, front: newFront.trim(), back: newBack.trim() })
      .select('id, deck_id, front, back, ease, interval_days, due_date, review_count').maybeSingle();
    if (data) {
      setCards((prev) => [...prev, data as Card]);
      setNewFront('');
      setNewBack('');
    }
  }

  async function deleteDeck(id: string) {
    const { error } = await supabase.from('flashcard_decks').delete().eq('id', id);
    if (!error) {
      setDecks((prev) => prev.filter((d) => d.id !== id));
      setCards((prev) => prev.filter((c) => c.deck_id !== id));
      if (activeDeck?.id === id) setActiveDeck(null);
    }
  }

  async function gradeCard(quality: 'again' | 'hard' | 'good' | 'easy') {
    const card = dueCards[reviewIndex];
    if (!card) return;
    const next = sm2(card, quality);
    await supabase.from('flashcards').update(next).eq('id', card.id);
    setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, ...next } : c)));
    setStudied((n) => n + 1);
    setFlipped(false);
    if (reviewIndex + 1 >= dueCards.length) {
      setReviewing(false);
      setReviewIndex(0);
    } else {
      setReviewIndex((i) => i + 1);
    }
  }

  if (!session) {
    return (
      <section id="flashcards" className="glass-shine glass rounded-[28px] p-6 md:p-8 animate-slide-up">
        <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300 text-xs font-800 uppercase tracking-[0.16em]">
          <Brain className="w-4 h-4" /> Flashcards
        </div>
        <h2 className="font-display font-800 text-2xl tracking-tight mt-3">Build decks, master with spaced repetition.</h2>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-2 max-w-md">Turn any resource into front/back cards and let the schedule bring due cards back at the right time.</p>
        <button onClick={onAuth} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-ink-900 text-white px-4 py-2.5 text-sm font-800 hover:bg-ink-800 transition-colors">
          Sign in to start a deck
        </button>
      </section>
    );
  }

  if (reviewing && dueCards.length > 0) {
    const card = dueCards[reviewIndex];
    return (
      <section className="glass-shine glass rounded-[28px] p-6 md:p-8 animate-slide-up">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300 text-xs font-800 uppercase tracking-[0.16em]">
            <Brain className="w-4 h-4" /> Reviewing · {reviewIndex + 1}/{dueCards.length}
          </div>
          <button onClick={() => { setReviewing(false); setFlipped(false); }} className="text-xs font-700 text-ink-400 hover:text-ink-700">Exit</button>
        </div>
        <button
          onClick={() => setFlipped((f) => !f)}
          className="w-full min-h-[200px] rounded-3xl glass-strong p-8 grid place-items-center text-center transition-all duration-300 hover:scale-[1.01] focus:outline-none focus:ring-4 focus:ring-brand-200"
        >
          <div>
            <div className="text-[10px] uppercase tracking-[0.18em] font-800 text-ink-400 mb-3">{flipped ? 'Back' : 'Front'}</div>
            <p className="font-display font-700 text-xl md:text-2xl leading-snug">{flipped ? card.back : card.front}</p>
            {!flipped && <p className="text-xs text-ink-400 mt-4">Click to flip</p>}
          </div>
        </button>
        {flipped ? (
          <div className="grid grid-cols-4 gap-2 mt-5">
            {([['again', 'Again', 'bg-rose-500'], ['hard', 'Hard', 'bg-amber-500'], ['good', 'Good', 'bg-brand-500'], ['easy', 'Easy', 'bg-sky-500']] as const).map(([q, label, bg]) => (
              <button key={q} onClick={() => void gradeCard(q)} className={`rounded-xl ${bg} text-white py-2.5 text-xs font-800 hover:opacity-90 transition-opacity`}>{label}</button>
            ))}
          </div>
        ) : (
          <button onClick={() => setFlipped(true)} className="mt-5 w-full rounded-xl bg-ink-900 text-white py-3 text-sm font-800 hover:bg-ink-800 transition-colors">Show answer</button>
        )}
        <div className="mt-4 text-center text-xs text-ink-400">Studied this session: {studied}</div>
      </section>
    );
  }

  return (
    <section id="flashcards" className="glass-shine glass rounded-[28px] p-6 md:p-8 animate-slide-up">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300 text-xs font-800 uppercase tracking-[0.16em]">
            <Brain className="w-4 h-4" /> Flashcards
          </div>
          <h2 className="font-display font-800 text-2xl tracking-tight mt-2">Your decks</h2>
        </div>
        <button onClick={() => setCreating((v) => !v)} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 text-white px-3.5 py-2 text-xs font-800 hover:bg-ink-800 transition-colors">
          <Plus className="w-3.5 h-3.5" /> New deck
        </button>
      </div>

      {creating && (
        <form onSubmit={createDeck} className="mb-5 grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 animate-slide-up">
          <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Deck title (e.g. DS Unit 1)" className="rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-sm outline-none focus:border-brand-400" />
          <select value={newSubject} onChange={(e) => setNewSubject(e.target.value)} className="rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-sm outline-none focus:border-brand-400">
            {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button type="submit" className="rounded-xl bg-brand-500 text-white px-4 py-2.5 text-xs font-800 hover:bg-brand-600 transition-colors">Create</button>
        </form>
      )}

      {loading ? (
        <div className="text-sm text-ink-400">Loading decks…</div>
      ) : decks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink-200 p-8 text-center">
          <Layers className="w-8 h-8 text-ink-300 mx-auto mb-3" />
          <p className="text-sm text-ink-500 dark:text-ink-300">No decks yet. Create your first deck to start memorising.</p>
        </div>
      ) : (
        <Reveal stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {decks.map((deck) => {
            const deckCards = cards.filter((c) => c.deck_id === deck.id);
            const today = new Date().toISOString().slice(0, 10);
            const due = deckCards.filter((c) => c.due_date <= today).length;
            const isActive = activeDeck?.id === deck.id;
            return (
              <div key={deck.id} className={`sweep-on-hover glass rounded-2xl p-4 lift-glow ${isActive ? 'ring-2 ring-brand-400' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display font-700 text-sm truncate">{deck.title}</h3>
                    <p className="text-[11px] text-ink-400 mt-0.5">{deck.subject}</p>
                  </div>
                  <button onClick={() => void deleteDeck(deck.id)} className="p-1.5 rounded-lg text-ink-300 hover:text-rose-500 hover:bg-rose-50 transition-colors shrink-0" aria-label="Delete deck">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-3 mt-3 text-[11px] font-700">
                  <span className="inline-flex items-center gap-1 text-ink-500"><Layers className="w-3 h-3" /> {deckCards.length} cards</span>
                  {due > 0 && <span className="inline-flex items-center gap-1 text-amber-600"><Clock className="w-3 h-3" /> {due} due</span>}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    onClick={() => { setActiveDeck(deck); setAddingCardTo(deck.id); }}
                    className="flex-1 rounded-lg bg-ink-100 dark:bg-white/10 text-ink-700 dark:text-ink-200 py-2 text-xs font-700 hover:bg-ink-200 dark:hover:bg-white/20 transition-colors"
                  >
                    Add card
                  </button>
                  <button
                    onClick={() => { setActiveDeck(deck); setReviewing(true); setReviewIndex(0); setStudied(0); setFlipped(false); }}
                    disabled={due === 0}
                    className="flex-1 rounded-lg bg-brand-500 text-white py-2 text-xs font-800 hover:bg-brand-600 disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-1"
                  >
                    {due > 0 ? `Study ${due}` : 'All caught up'}
                  </button>
                </div>
                {isActive && addingCardTo === deck.id && (
                  <form onSubmit={addCard} className="mt-3 space-y-2 animate-slide-up">
                    <input value={newFront} onChange={(e) => setNewFront(e.target.value)} placeholder="Front (question)" className="w-full rounded-lg border border-ink-200 bg-white/70 dark:bg-white/10 px-2.5 py-2 text-xs outline-none focus:border-brand-400" />
                    <input value={newBack} onChange={(e) => setNewBack(e.target.value)} placeholder="Back (answer)" className="w-full rounded-lg border border-ink-200 bg-white/70 dark:bg-white/10 px-2.5 py-2 text-xs outline-none focus:border-brand-400" />
                    <div className="flex items-center gap-2">
                      <button type="submit" className="rounded-lg bg-ink-900 text-white px-3 py-1.5 text-[11px] font-800 hover:bg-ink-800 transition-colors">Add</button>
                      <button type="button" onClick={() => setAddingCardTo(null)} className="rounded-lg text-ink-400 px-2 py-1.5 text-[11px] font-700 hover:text-ink-700">Close</button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </Reveal>
      )}

      {studied > 0 && !reviewing && (
        <div className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-50 dark:bg-brand-500/15 text-brand-700 dark:text-brand-300 px-3 py-2 text-xs font-800 animate-pop">
          <Sparkles className="w-4 h-4" /> Studied {studied} cards this session!
        </div>
      )}
    </section>
  );
}
