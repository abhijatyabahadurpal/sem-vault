import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Search, Ban, CheckCircle2, ShieldCheck } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { logAdminAction, type ProfileRow } from '@/lib/adminApi';
import { AdminCard, AdminInput, AdminSelect, GhostBtn, ConfirmDialog, EmptyState, Spinner } from '@/components/admin/ui';

export function AdminUsers({ session }: { session: Session | null }) {
  const { push } = useToast();
  const [users, setUsers] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [confirmUser, setConfirmUser] = useState<ProfileRow | null>(null);
  const myId = session?.user.id;

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(500);
    if (!error && data) setUsers(data as ProfileRow[]);
    else if (error) push('error', 'Could not load users.');
    setLoading(false);
  }, [push]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => users.filter((u) => {
    if (!query.trim()) return true;
    return u.full_name?.toLowerCase().includes(query.toLowerCase());
  }), [users, query]);

  async function changeRole(user: ProfileRow, role: ProfileRow['role']) {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', user.id);
    if (error) { push('error', 'Could not change the role.'); return; }
    if (session) await logAdminAction(session, 'change_role', 'profile', user.id, { role, name: user.full_name });
    push('success', `${user.full_name || 'User'} is now ${role === 'admin' ? 'an admin' : `a ${role}`}.`);
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, role } : u)));
  }

  async function toggleBlock(user: ProfileRow) {
    const next = !user.blocked;
    const { error } = await supabase.from('profiles').update({ blocked: next }).eq('id', user.id);
    if (error) { push('error', 'Could not update the block status.'); return; }
    if (session) await logAdminAction(session, next ? 'block_user' : 'unblock_user', 'profile', user.id, { name: user.full_name });
    push('success', next ? `${user.full_name || 'User'} blocked — they can no longer upload.` : `${user.full_name || 'User'} unblocked.`);
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, blocked: next } : u)));
    setConfirmUser(null);
  }

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-800 text-2xl tracking-tight">Users &amp; Roles</h1>
          <p className="text-sm text-ink-400 mt-1">Promote moderators, block accounts. Admin-only.</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
          <AdminInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name…" className="pl-9" />
        </div>
      </div>

      <AdminCard>
        {filtered.length === 0 ? (
          <EmptyState icon={ShieldCheck} title="No users match" hint={users.length ? 'Try a different name.' : 'No one has signed up yet.'} />
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-[0.14em] font-800 text-ink-400 border-b border-ink-100 dark:border-white/10">
                  <th className="px-3 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Joined</th>
                  <th className="px-3 py-2.5">Contributor points</th>
                  <th className="px-3 py-2.5">Role</th>
                  <th className="px-3 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id} className="border-b border-ink-50 dark:border-white/5 hover:bg-white/40 dark:hover:bg-white/5">
                    <td className="px-3 py-2.5 font-700 max-w-[200px] truncate">
                      {u.full_name || 'Unnamed user'}{u.id === myId && <span className="ml-1.5 text-[10px] font-800 text-brand-600">(you)</span>}
                    </td>
                    <td className="px-3 py-2.5 text-xs whitespace-nowrap">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td className="px-3 py-2.5 text-xs tabular-nums">{u.contributor_points}</td>
                    <td className="px-3 py-2.5">
                      <AdminSelect
                        value={u.role}
                        onChange={(e) => void changeRole(u, e.target.value as ProfileRow['role'])}
                        disabled={u.id === myId}
                        className="!w-auto !py-1.5 text-xs"
                      >
                        <option value="user">user</option>
                        <option value="moderator">moderator</option>
                        <option value="admin">admin</option>
                      </AdminSelect>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {u.id === myId ? (
                        <span className="text-[10px] font-800 text-ink-300 uppercase">current session</span>
                      ) : u.blocked ? (
                        <GhostBtn onClick={() => setConfirmUser(u)} title="Unblock"><CheckCircle2 className="w-3.5 h-3.5 text-brand-600" /> Unblock</GhostBtn>
                      ) : (
                        <GhostBtn onClick={() => setConfirmUser(u)} title="Block"><Ban className="w-3.5 h-3.5 text-rose-500" /> Block</GhostBtn>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {confirmUser && (
        <ConfirmDialog
          title={confirmUser.blocked ? 'Unblock user' : 'Block user'}
          message={confirmUser.blocked
            ? `${confirmUser.full_name || 'This user'} will be able to upload again.`
            : `${confirmUser.full_name || 'This user'} will not be able to upload resources while blocked.`}
          confirmLabel={confirmUser.blocked ? 'Unblock' : 'Block'}
          danger={!confirmUser.blocked}
          onConfirm={() => void toggleBlock(confirmUser)}
          onClose={() => setConfirmUser(null)}
        />
      )}
    </div>
  );
}
