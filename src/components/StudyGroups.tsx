import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users,
  Plus,
  Trash2,
  ChevronRight,
  Flame,
  TrendingUp,
  UserPlus,
  Check,
  MessageSquare,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { BRANCHES, SEMESTERS, subjectsFor, type BranchId } from '@/data';
import { Reveal } from '@/lib/useReveal';

type Group = {
  id: string;
  name: string;
  subject: string;
  branch: string;
  semester: number;
  description: string | null;
  created_by: string;
  created_at: string;
};

type Member = {
  id: string;
  group_id: string;
  user_id: string;
  joined_at: string;
};

type GroupWithMembers = Group & { member_count: number; joined: boolean };

export function StudyGroups({ session, onAuth }: { session: Session | null; onAuth: () => void }) {
  const [groups, setGroups] = useState<GroupWithMembers[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('Data Structures');
  const [branch, setBranch] = useState<BranchId>('cse');
  const [semester, setSemester] = useState(3);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeGroup, setActiveGroup] = useState<GroupWithMembers | null>(null);
  const [members, setMembers] = useState<Member[]>([]);

  const load = useCallback(async () => {
    const [{ data: groupRows }, { data: memberRows }] = await Promise.all([
      supabase.from('study_groups').select('*').order('created_at', { ascending: false }),
      supabase.from('study_group_members').select('id, group_id, user_id, joined_at'),
    ]);
    const gs = (groupRows ?? []) as Group[];
    const ms = (memberRows ?? []) as Member[];
    const enriched: GroupWithMembers[] = gs.map((g) => ({
      ...g,
      member_count: ms.filter((m) => m.group_id === g.id).length,
      joined: session ? ms.some((m) => m.group_id === g.id && m.user_id === session.user.id) : false,
    }));
    setGroups(enriched);
    setLoading(false);
  }, [session]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    setSubject(subjectsFor(branch, semester)[0].name);
  }, [branch, semester]);

  async function createGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!session) { onAuth(); return; }
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    const { data } = await supabase.from('study_groups')
      .insert({ name: name.trim(), subject, branch, semester, description: description.trim() || null, created_by: session.user.id })
      .select('*').maybeSingle();
    setSubmitting(false);
    if (data) {
      const g = data as Group;
      await supabase.from('study_group_members').insert({ group_id: g.id, user_id: session.user.id });
      setGroups((prev) => [{ ...g, member_count: 1, joined: true }, ...prev]);
      setName('');
      setDescription('');
      setCreating(false);
    }
  }

  async function toggleJoin(g: GroupWithMembers) {
    if (!session) { onAuth(); return; }
    if (g.joined) {
      await supabase.from('study_group_members').delete().eq('group_id', g.id).eq('user_id', session.user.id);
      setGroups((prev) => prev.map((x) => (x.id === g.id ? { ...x, joined: false, member_count: x.member_count - 1 } : x)));
    } else {
      await supabase.from('study_group_members').insert({ group_id: g.id, user_id: session.user.id });
      setGroups((prev) => prev.map((x) => (x.id === g.id ? { ...x, joined: true, member_count: x.member_count + 1 } : x)));
    }
  }

  async function deleteGroup(g: GroupWithMembers) {
    if (!session || g.created_by !== session.user.id) return;
    await supabase.from('study_groups').delete().eq('id', g.id);
    setGroups((prev) => prev.filter((x) => x.id !== g.id));
    if (activeGroup?.id === g.id) setActiveGroup(null);
  }

  async function openGroup(g: GroupWithMembers) {
    setActiveGroup(g);
    const { data } = await supabase.from('study_group_members').select('id, group_id, user_id, joined_at').eq('group_id', g.id);
    setMembers((data ?? []) as Member[]);
  }

  const sortedGroups = useMemo(() => [...groups].sort((a, b) => b.member_count - a.member_count), [groups]);

  if (activeGroup) {
    const isOwner = session?.user.id === activeGroup.created_by;
    return (
      <section className="glass-shine glass rounded-[28px] p-6 md:p-8 animate-slide-up">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300 text-xs font-800 uppercase tracking-[0.16em]">
              <Users className="w-4 h-4" /> {activeGroup.subject}
            </div>
            <h2 className="font-display font-800 text-2xl tracking-tight mt-2">{activeGroup.name}</h2>
            {activeGroup.description && <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">{activeGroup.description}</p>}
          </div>
          <button onClick={() => setActiveGroup(null)} className="text-xs font-700 text-ink-400 hover:text-ink-700 shrink-0">Back</button>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="rounded-2xl bg-white/50 dark:bg-white/5 p-3 text-center">
            <div className="font-display font-800 text-2xl">{activeGroup.member_count}</div>
            <div className="text-[10px] uppercase tracking-wide text-ink-400 font-700 mt-1">Members</div>
          </div>
          <div className="rounded-2xl bg-white/50 dark:bg-white/5 p-3 text-center">
            <div className="font-display font-800 text-2xl">{activeGroup.branch.toUpperCase()}</div>
            <div className="text-[10px] uppercase tracking-wide text-ink-400 font-700 mt-1">Branch</div>
          </div>
          <div className="rounded-2xl bg-white/50 dark:bg-white/5 p-3 text-center">
            <div className="font-display font-800 text-2xl">{activeGroup.semester}</div>
            <div className="text-[10px] uppercase tracking-wide text-ink-400 font-700 mt-1">Sem</div>
          </div>
        </div>

        <div className="text-[11px] uppercase tracking-[0.14em] font-800 text-ink-400 mb-3">Mini leaderboard</div>
        <div className="space-y-2 mb-5">
          {members.map((m, i) => (
            <div key={m.id} className="flex items-center gap-3 rounded-xl bg-white/50 dark:bg-white/5 p-2.5">
              <span className={`w-6 h-6 rounded-lg grid place-items-center text-xs font-800 ${i < 3 ? 'bg-amber-400 text-amber-950' : 'bg-ink-100 dark:bg-white/10 text-ink-500'}`}>{i + 1}</span>
              <span className="text-xs font-700 flex-1">{m.user_id === session?.user.id ? 'You' : `Student ${m.user_id.slice(0, 6)}`}</span>
              <span className="text-[10px] text-ink-400">Joined {new Date(m.joined_at).toLocaleDateString()}</span>
            </div>
          ))}
          {!members.length && <p className="text-xs text-ink-400">No members yet.</p>}
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => void toggleJoin(activeGroup)} className={`rounded-xl px-4 py-2.5 text-sm font-800 transition-colors ${activeGroup.joined ? 'border border-ink-200 text-ink-600 hover:bg-ink-50' : 'bg-brand-500 text-white hover:bg-brand-600'}`}>
            {activeGroup.joined ? 'Leave group' : 'Join group'}
          </button>
          {isOwner && (
            <button onClick={() => void deleteGroup(activeGroup)} className="rounded-xl border border-rose-200 text-rose-600 px-4 py-2.5 text-sm font-700 hover:bg-rose-50 transition-colors inline-flex items-center gap-1.5">
              <Trash2 className="w-4 h-4" /> Delete
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section id="groups" className="glass-shine glass rounded-[28px] p-6 md:p-8 animate-slide-up">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300 text-xs font-800 uppercase tracking-[0.16em]">
            <Users className="w-4 h-4" /> Study groups
          </div>
          <h2 className="font-display font-800 text-2xl tracking-tight mt-2">Study together, stay accountable</h2>
          <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Join a subject group or start your own. See who's active.</p>
        </div>
        <button onClick={() => session ? setCreating((v) => !v) : onAuth()} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 text-white px-3.5 py-2 text-xs font-800 hover:bg-ink-800 transition-colors shrink-0">
          <Plus className="w-3.5 h-3.5" /> New group
        </button>
      </div>

      {creating && (
        <form onSubmit={createGroup} className="mb-5 grid grid-cols-1 sm:grid-cols-2 gap-2 animate-slide-up">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Group name (e.g. OS Crash Crew)" className="sm:col-span-2 rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-sm outline-none focus:border-brand-400" />
          <select value={branch} onChange={(e) => setBranch(e.target.value as BranchId)} className="rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-sm outline-none focus:border-brand-400">
            {BRANCHES.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={semester} onChange={(e) => setSemester(Number(e.target.value))} className="rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-sm outline-none focus:border-brand-400">
            {SEMESTERS.map((s) => <option key={s} value={s}>Sem {s}</option>)}
          </select>
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className="sm:col-span-2 rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-sm outline-none focus:border-brand-400">
            {subjectsFor(branch, semester).map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description (optional)" className="sm:col-span-2 rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-sm outline-none focus:border-brand-400" />
          <button type="submit" disabled={submitting} className="sm:col-span-2 rounded-xl bg-brand-500 text-white py-2.5 text-sm font-800 hover:bg-brand-600 disabled:opacity-40 transition-colors">Create group</button>
        </form>
      )}

      {loading ? (
        <div className="text-sm text-ink-400">Loading groups…</div>
      ) : groups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink-200 p-8 text-center">
          <Users className="w-8 h-8 text-ink-300 mx-auto mb-3" />
          <p className="text-sm text-ink-500 dark:text-ink-300">No groups yet. Start the first study group for your subject.</p>
        </div>
      ) : (
        <Reveal stagger className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {sortedGroups.map((g) => (
            <div key={g.id} className="sweep-on-hover glass rounded-2xl p-4 lift-glow">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="font-display font-700 text-sm truncate">{g.name}</h3>
                  <p className="text-[11px] text-ink-400 mt-0.5">{g.subject}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-800 text-brand-600 bg-brand-50 dark:bg-brand-500/15 px-2 py-1 rounded-lg shrink-0">
                  <Users className="w-3 h-3" /> {g.member_count}
                </span>
              </div>
              {g.description && <p className="text-xs text-ink-500 dark:text-ink-300 mt-2 line-clamp-2">{g.description}</p>}
              <div className="flex items-center gap-2 mt-3 text-[10px] font-700 text-ink-400">
                <span className="px-1.5 py-0.5 rounded bg-ink-100 dark:bg-white/10 uppercase">{g.branch}</span>
                <span>Sem {g.semester}</span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button onClick={() => openGroup(g)} className="flex-1 rounded-lg bg-ink-100 dark:bg-white/10 text-ink-700 dark:text-ink-200 py-2 text-xs font-700 hover:bg-ink-200 dark:hover:bg-white/20 transition-colors inline-flex items-center justify-center gap-1">
                  Open <ChevronRight className="w-3 h-3" />
                </button>
                <button onClick={() => void toggleJoin(g)} className={`rounded-lg px-3 py-2 text-xs font-800 transition-colors inline-flex items-center gap-1 ${g.joined ? 'border border-ink-200 text-ink-500 hover:bg-ink-50' : 'bg-brand-500 text-white hover:bg-brand-600'}`}>
                  {g.joined ? <Check className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                  {g.joined ? 'Joined' : 'Join'}
                </button>
              </div>
            </div>
          ))}
        </Reveal>
      )}
    </section>
  );
}
