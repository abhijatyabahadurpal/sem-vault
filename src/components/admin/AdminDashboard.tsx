import { useEffect, useState } from 'react';
import { ClipboardCheck, FileText, Users, CalendarDays, ArrowRight, Loader2, Flag, CheckCircle2 } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { Spinner, EmptyState, AdminCard } from '@/components/admin/ui';
import type { StaffRole, AuditRow } from '@/lib/adminApi';

export function AdminDashboard({
  session, role, onGoTo,
}: { session: Session | null; role: StaffRole; onGoTo: (tab: 'review' | 'catalog' | 'exams' | 'users' | 'log') => void }) {
  const [stats, setStats] = useState<{ pending: number; resources: number; users: number; examsSoon: number } | null>(null);
  const [recent, setRecent] = useState<AuditRow[]>([]);
  const [reports, setReports] = useState<{ id: string; reason: string; created_at: string; resource_id: string }[]>([]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const since = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
      const [pendingRes, resourcesRes, usersRes, examsRes, auditRes, reportsRes] = await Promise.all([
        supabase.from('resources').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('resources').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('exams').select('id', { count: 'exact', head: true }).gte('exam_date', new Date().toISOString().slice(0, 10)).lte('exam_date', since),
        supabase.from('audit_log').select('*').order('created_at', { ascending: false }).limit(8),
        supabase.from('resource_reports').select('id, reason, created_at, resource_id').eq('status', 'open').order('created_at', { ascending: false }).limit(5),
      ]);
      if (!active) return;
      setStats({
        pending: pendingRes.count ?? 0,
        resources: resourcesRes.count ?? 0,
        users: usersRes.count ?? 0,
        examsSoon: examsRes.count ?? 0,
      });
      setRecent((auditRes.data ?? []) as AuditRow[]);
      setReports((reportsRes.data ?? []) as { id: string; reason: string; created_at: string; resource_id: string }[]);
    })();
    return () => { active = false; };
  }, [session]);

  if (!stats) return <Spinner />;

  const cards = [
    { label: 'Pending uploads', value: stats.pending, icon: ClipboardCheck, tab: 'review' as const, accent: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
    { label: 'Approved resources', value: stats.resources, icon: FileText, tab: 'review' as const, accent: 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' },
    { label: 'Total users', value: stats.users, icon: Users, tab: 'users' as const, accent: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' },
    { label: 'Exams next 14 days', value: stats.examsSoon, icon: CalendarDays, tab: 'exams' as const, accent: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-800 text-2xl tracking-tight">Dashboard</h1>
        <p className="text-sm text-ink-400 mt-1">
          Signed in as {role === 'admin' ? 'an administrator' : 'a moderator'} — moderators can only use the Review Queue.
        </p>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <button key={c.label} onClick={() => onGoTo(c.tab)} className="glass rounded-2xl p-5 text-left hover:-translate-y-0.5 hover:shadow-card transition-all">
              <div className={`w-10 h-10 rounded-xl grid place-items-center ${c.accent}`}><Icon className="w-5 h-5" /></div>
              <div className="font-display font-800 text-3xl mt-4 tabular-nums">{c.value}</div>
              <div className="text-xs font-700 text-ink-400 mt-1 flex items-center gap-1">{c.label} <ArrowRight className="w-3 h-3" /></div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AdminCard>
          <div className="flex items-center gap-2 mb-4">
            <Flag className="w-4 h-4 text-rose-500" />
            <span className="text-[11px] uppercase tracking-[0.16em] font-800 text-ink-400">Open reports</span>
          </div>
          {reports.length ? (
            <div className="space-y-2">
              {reports.map((r) => (
                <div key={r.id} className="flex items-start gap-2 text-sm rounded-xl bg-white/50 dark:bg-white/5 p-3">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-600 truncate">{r.reason}</p>
                    <p className="text-[11px] text-ink-400 mt-0.5">{new Date(r.created_at).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={CheckCircle2} title="No open reports" hint="Flagged resources will appear here." />
          )}
        </AdminCard>

        <AdminCard>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[11px] uppercase tracking-[0.16em] font-800 text-ink-400">Recent activity</span>
          </div>
          {recent.length ? (
            <div className="space-y-1.5">
              {recent.map((row) => (
                <div key={row.id} className="flex items-center gap-2 text-xs">
                  <span className="font-800 text-brand-700 dark:text-brand-300">{row.action}</span>
                  <span className="text-ink-400 truncate flex-1">{row.actor_email ?? 'unknown'}{row.target_id ? ` · ${row.target_id.slice(0, 8)}` : ''}</span>
                  <span className="text-ink-300 shrink-0">{new Date(row.created_at).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-ink-400">No admin actions logged yet.</p>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
