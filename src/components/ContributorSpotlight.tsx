import { useEffect, useState } from 'react';
import { Sparkles, Flame, TrendingUp, ArrowUpRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Reveal } from '@/lib/useReveal';

type Entry = {
  name: string;
  initials: string;
  upload_count: number;
  week_days: number;
};

export function ContributorSpotlight() {
  const [spotlight, setSpotlight] = useState<Entry | null>(null);
  const [index, setIndex] = useState(0);
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data } = await supabase.from('contributor_leaderboard')
        .select('name, initials, upload_count, week_days')
        .order('upload_count', { ascending: false })
        .limit(5);
      if (active) {
        const list = (data ?? []) as Entry[];
        setEntries(list);
        if (list.length) setSpotlight(list[0]);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (entries.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % entries.length;
        setSpotlight(entries[next]);
        return next;
      });
    }, 6000);
    return () => window.clearInterval(timer);
  }, [entries]);

  if (!spotlight) return null;

  return (
    <Reveal>
      <section className="glass-shine glass-dark rounded-[28px] p-6 md:p-8 text-white relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 grid place-items-center text-amber-950 font-display font-800 text-xl shadow-glow">
                {spotlight.initials}
              </div>
              <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-amber-400 grid place-items-center shadow-lift">
                <Sparkles className="w-3.5 h-3.5 text-amber-950" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2 text-amber-300 text-[11px] font-800 uppercase tracking-[0.18em]">
                <Sparkles className="w-3.5 h-3.5" /> Contributor spotlight
              </div>
              <h2 className="font-display font-800 text-2xl md:text-3xl tracking-tight mt-2">{spotlight.name}</h2>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-700">
                  <TrendingUp className="w-3.5 h-3.5 text-amber-300" /> {spotlight.upload_count} uploads
                </span>
                {spotlight.week_days >= 3 && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-xs font-700 text-amber-200">
                    <Flame className="w-3.5 h-3.5" /> {spotlight.week_days}-day streak
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {entries.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all duration-500 ${i === index ? 'w-6 bg-amber-300' : 'w-1.5 bg-white/30'}`} />
            ))}
          </div>
        </div>
        <div className="absolute -right-16 -top-24 w-72 h-72 rounded-full border-[40px] border-amber-400/10 animate-breath" />
        <ArrowUpRight className="absolute bottom-4 right-4 w-5 h-5 text-white/20" />
      </section>
    </Reveal>
  );
}
