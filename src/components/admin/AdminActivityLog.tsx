import { useEffect, useState } from 'react';
import { ScrollText } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { AdminCard, EmptyState, Spinner } from '@/components/admin/ui';
import type { AuditRow } from '@/lib/adminApi';

const ACTION_LABELS: Record<string, string> = {
  approve_resource: 'Approved resource',
  reject_resource: 'Rejected resource',
  bulk_approve: 'Bulk approved',
  bulk_reject: 'Bulk rejected',
  delete_resource: 'Deleted resource',
  edit_resource: 'Edited resource',
  create_branch: 'Created branch',
  update_branch: 'Updated branch',
  delete_branch: 'Deleted branch',
  create_subject: 'Created subject',
  update_subject: 'Updated subject',
  delete_subject: 'Deleted subject',
  copy_subjects: 'Copied subjects',
  create_exam: 'Created exam',
  update_exam: 'Updated exam',
  delete_exam: 'Deleted exam',
  duplicate_exam: 'Duplicated exam',
  import_exams_csv: 'Imported exams (CSV)',
  change_role: 'Changed role',
  block_user: 'Blocked user',
  unblock_user: 'Unblocked user',
};

export function AdminActivityLog({ session }: { session: Session | null }) {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data, error } = await supabase
        .from('audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (active && !error && data) setRows(data as AuditRow[]);
      setLoading(false);
    })();
    return () => { active = false; };
  }, [session]);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-800 text-2xl tracking-tight">Activity Log</h1>
        <p className="text-sm text-ink-400 mt-1">Every admin action — who, what, when. Last 200 entries.</p>
      </div>

      <AdminCard>
        {rows.length === 0 ? (
          <EmptyState icon={ScrollText} title="Nothing logged yet" hint="Admin actions will appear here as they happen." />
        ) : (
          <div className="space-y-1">
            {rows.map((row) => (
              <div key={row.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-3 py-2.5 hover:bg-white/40 dark:hover:bg-white/5 text-sm">
                <span className="font-800 text-brand-700 dark:text-brand-300 text-xs min-w-[150px]">{ACTION_LABELS[row.action] ?? row.action}</span>
                <span className="text-xs text-ink-500 flex-1 min-w-[120px] truncate">{row.actor_email ?? 'unknown actor'}</span>
                {row.details && typeof row.details === 'object' && 'title' in row.details && (
                  <span className="text-xs text-ink-400 max-w-[240px] truncate">{String(row.details.title)}</span>
                )}
                <span className="text-[11px] text-ink-400 whitespace-nowrap ml-auto">
                  {new Date(row.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </div>
            ))}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
