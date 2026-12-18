import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Ban, Eye, Pencil, Trash2, Loader2, Flag, Search, AlertTriangle } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { logAdminAction, type StaffRole, type AdminResource, type ReportRow } from '@/lib/adminApi';
import { AdminCard, AdminSelect, AdminInput, AdminLabel, PrimaryBtn, GhostBtn, Modal, ConfirmDialog, EmptyState, Spinner } from '@/components/admin/ui';

type StatusFilter = 'pending' | 'approved' | 'rejected' | 'all';

export function AdminReviewQueue({ session, role }: { session: Session | null; role: StaffRole }) {
  const { push } = useToast();
  const [rows, setRows] = useState<AdminResource[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<StatusFilter>('pending');
  const [branch, setBranch] = useState('all');
  const [semester, setSemester] = useState('all');
  const [subject, setSubject] = useState('all');
  const [type, setType] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<AdminResource | null>(null);
  const [editing, setEditing] = useState<AdminResource | null>(null);
  const [rejecting, setRejecting] = useState<AdminResource | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [bulkRejecting, setBulkRejecting] = useState(false);
  const [deleting, setDeleting] = useState<AdminResource | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const branches = useMemo(() => [...new Set(rows.map((r) => r.branch))], [rows]);
  const subjects = useMemo(() => [...new Set(rows.map((r) => r.subject))], [rows]);
  const types = useMemo(() => [...new Set(rows.map((r) => r.resource_type))], [rows]);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase.from('resources').select('*').order('created_at', { ascending: false }).limit(200);
    if (status !== 'all') q = q.eq('status', status);
    const { data, error } = await q;
    if (!error) setRows((data ?? []) as AdminResource[]);
    else push('error', 'Could not load the review queue.');
    const { data: reportData } = await supabase.from('resource_reports').select('*').eq('status', 'open');
    if (reportData) setReports(reportData as ReportRow[]);
    setLoading(false);
  }, [status, push]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => rows.filter((r) => {
    if (branch !== 'all' && r.branch !== branch) return false;
    if (semester !== 'all' && String(r.semester) !== semester) return false;
    if (subject !== 'all' && r.subject !== subject) return false;
    if (type !== 'all' && r.resource_type !== type) return false;
    if (query.trim()) {
      const hay = `${r.title} ${r.contributor} ${r.subject}`.toLowerCase();
      if (!hay.includes(query.toLowerCase())) return false;
    }
    return true;
  }), [rows, branch, semester, subject, type, query]);

  async function moderate(res: AdminResource, next: 'approved' | 'rejected', note?: string) {
    setBusyId(res.id);
    const { error } = await supabase.from('resources').update({ status: next, review_note: note ?? null }).eq('id', res.id);
    if (error) {
      push('error', next === 'approved' ? 'Could not approve this resource.' : 'Could not reject this resource.');
    } else {
      if (next === 'approved' && res.uploader_id) {
        await supabase.rpc('increment_contributor_points', { uploader: res.uploader_id });
      }
      if (session) {
        await logAdminAction(session, next === 'approved' ? 'approve_resource' : 'reject_resource', 'resource', res.id, { title: res.title, note });
      }
      push('success', next === 'approved' ? `"${res.title}" approved.` : `"${res.title}" rejected.`);
      setRows((prev) => prev.map((r) => (r.id === res.id ? { ...r, status: next, review_note: note ?? null } : r)));
    }
    setBusyId(null);
    setRejecting(null);
    setRejectReason('');
  }

  async function bulkApply(next: 'approved' | 'rejected', note?: string) {
    const ids = [...selected];
    if (!ids.length) return;
    const { error } = await supabase.from('resources').update({ status: next, review_note: note ?? null }).in('id', ids);
    if (error) {
      push('error', `Bulk ${next} failed.`);
    } else {
      for (const id of ids) {
        const res = rows.find((r) => r.id === id);
        if (res && next === 'approved' && res.uploader_id) {
          await supabase.rpc('increment_contributor_points', { uploader: res.uploader_id });
        }
        if (session && res) await logAdminAction(session, `bulk_${next}`, 'resource', id, { title: res.title, note });
      }
      push('success', `${ids.length} resource${ids.length > 1 ? 's' : ''} ${next}.`);
      setSelected(new Set());
      setBulkRejecting(false);
      void load();
    }
  }

  async function remove(res: AdminResource) {
    const { error } = await supabase.from('resources').delete().eq('id', res.id);
    if (error) push('error', 'Could not delete this resource.');
    else {
      if (session) await logAdminAction(session, 'delete_resource', 'resource', res.id, { title: res.title });
      push('success', `"${res.title}" deleted.`);
      setRows((prev) => prev.filter((r) => r.id !== res.id));
    }
    setDeleting(null);
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  const pendingOnSelected = filtered.filter((r) => selected.has(r.id) && r.status === 'pending');

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-800 text-2xl tracking-tight">Review Queue</h1>
          <p className="text-sm text-ink-400 mt-1">Approve, reject, edit or delete uploaded resources.</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
          <AdminInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title, uploader…" className="pl-9" />
        </div>
      </div>

      {/* Filters */}
      <AdminCard className="!p-3">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <AdminSelect value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All statuses</option>
          </AdminSelect>
          <AdminSelect value={branch} onChange={(e) => setBranch(e.target.value)}>
            <option value="all">All branches</option>
            {branches.map((b) => <option key={b} value={b}>{b.toUpperCase()}</option>)}
          </AdminSelect>
          <AdminSelect value={semester} onChange={(e) => setSemester(e.target.value)}>
            <option value="all">All semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Sem {s}</option>)}
          </AdminSelect>
          <AdminSelect value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="all">All subjects</option>
            {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
          </AdminSelect>
          <AdminSelect value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">All types</option>
            {types.map((t) => <option key={t} value={t}>{t}</option>)}
          </AdminSelect>
        </div>
      </AdminCard>

      {/* Bulk bar */}
      {selected.size > 0 && (
        <div className="glass-strong rounded-2xl p-3 flex flex-wrap items-center gap-2 border border-brand-200 dark:border-brand-500/30">
          <span className="text-xs font-800 text-ink-600 dark:text-ink-200 flex-1">{selected.size} selected</span>
          {role === 'admin' || true ? (
            <>
              <PrimaryBtn onClick={() => void bulkApply('approved')} disabled={!pendingOnSelected.length}><Check className="w-3.5 h-3.5" /> Approve</PrimaryBtn>
              <PrimaryBtn tone="danger" onClick={() => setBulkRejecting(true)} disabled={!pendingOnSelected.length}><Ban className="w-3.5 h-3.5" /> Reject</PrimaryBtn>
              <GhostBtn onClick={() => setSelected(new Set())}>Clear</GhostBtn>
            </>
          ) : null}
        </div>
      )}

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState icon={Check} title={`No ${status === 'all' ? '' : status} resources`} hint="Try a different filter." />
      ) : (
        <div className="glass rounded-2xl overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm min-w-[820px]">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-[0.14em] font-800 text-ink-400 border-b border-ink-100 dark:border-white/10">
                <th className="px-4 py-3"><input type="checkbox" checked={filtered.every((r) => selected.has(r.id)) && filtered.length > 0} onChange={(e) => setSelected(e.target.checked ? new Set(filtered.map((r) => r.id)) : new Set())} className="rounded accent-brand-600" /></th>
                <th className="px-3 py-3">Title</th>
                <th className="px-3 py-3">Uploader</th>
                <th className="px-3 py-3">Branch / Sem</th>
                <th className="px-3 py-3">Subject</th>
                <th className="px-3 py-3">Type</th>
                <th className="px-3 py-3">Size</th>
                <th className="px-3 py-3">Uploaded</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const flagged = reports.some((rep) => rep.resource_id === r.id);
                return (
                  <tr key={r.id} className="border-b border-ink-50 dark:border-white/5 hover:bg-white/40 dark:hover:bg-white/5">
                    <td className="px-4 py-3"><input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleSelect(r.id)} className="rounded accent-brand-600" /></td>
                    <td className="px-3 py-3 max-w-[220px]">
                      <div className="font-700 truncate flex items-center gap-1.5">{r.title}
                        {flagged && <Flag className="w-3.5 h-3.5 text-rose-500 fill-current shrink-0" title="Has open reports" />}
                      </div>
                      {r.review_note && <div className="text-[11px] text-rose-500 mt-0.5 truncate">Reason: {r.review_note}</div>}
                    </td>
                    <td className="px-3 py-3 text-xs text-ink-500">{r.contributor}</td>
                    <td className="px-3 py-3 text-xs">{r.branch.toUpperCase()} · {r.semester}</td>
                    <td className="px-3 py-3 text-xs">{r.subject}</td>
                    <td className="px-3 py-3 text-xs uppercase">{r.resource_type}</td>
                    <td className="px-3 py-3 text-xs whitespace-nowrap">{r.file_size}</td>
                    <td className="px-3 py-3 text-xs whitespace-nowrap">{new Date(r.created_at).toLocaleDateString()}</td>
                    <td className="px-3 py-3">
                      <span className={`text-[10px] font-800 uppercase px-2 py-0.5 rounded-full ${
                        r.status === 'approved' ? 'bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300'
                        : r.status === 'rejected' ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                      }`}>{r.status}</span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {busyId === r.id ? <Loader2 className="w-4 h-4 animate-spin text-brand-500" /> : (
                          <>
                            {r.status === 'pending' && <GhostBtn onClick={() => void moderate(r, 'approved')} title="Approve"><Check className="w-3.5 h-3.5 text-brand-600" /></GhostBtn>}
                            {r.status === 'pending' && <GhostBtn onClick={() => { setRejecting(r); setRejectReason(''); }} title="Reject"><Ban className="w-3.5 h-3.5 text-rose-500" /></GhostBtn>}
                            <GhostBtn onClick={() => setPreview(r)} title="Preview"><Eye className="w-3.5 h-3.5" /></GhostBtn>
                            <GhostBtn onClick={() => setEditing(r)} title="Edit metadata"><Pencil className="w-3.5 h-3.5" /></GhostBtn>
                            <GhostBtn onClick={() => setDeleting(r)} title="Delete"><Trash2 className="w-3.5 h-3.5 text-rose-500" /></GhostBtn>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Preview side panel */}
      {preview && <PreviewPanel resource={preview} onClose={() => setPreview(null)} />}

      {/* Reject modal */}
      {rejecting && (
        <Modal title="Reject resource" onClose={() => setRejecting(null)}>
          <p className="text-sm text-ink-500 mb-3">The uploader will see this reason on their upload.</p>
          <AdminLabel>Reason (required)</AdminLabel>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={3}
            placeholder="e.g. Blurry scan — please re-upload a clearer copy."
            className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-400 dark:bg-white/10 dark:border-white/10 dark:text-white"
          />
          <div className="flex justify-end gap-2 mt-4">
            <GhostBtn onClick={() => setRejecting(null)}>Cancel</GhostBtn>
            <PrimaryBtn tone="danger" disabled={!rejectReason.trim()} onClick={() => void moderate(rejecting, 'rejected', rejectReason.trim())}>
              Reject resource
            </PrimaryBtn>
          </div>
        </Modal>
      )}

      {/* Bulk reject modal */}
      {bulkRejecting && (
        <Modal title={`Reject ${selected.size} resources`} onClose={() => setBulkRejecting(false)}>
          <AdminLabel>Reason shown to uploaders (required)</AdminLabel>
          <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={3} className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-400 dark:bg-white/10 dark:border-white/10 dark:text-white" />
          <div className="flex justify-end gap-2 mt-4">
            <GhostBtn onClick={() => setBulkRejecting(false)}>Cancel</GhostBtn>
            <PrimaryBtn tone="danger" disabled={!rejectReason.trim()} onClick={() => void bulkApply('rejected', rejectReason.trim())}>Reject all</PrimaryBtn>
          </div>
        </Modal>
      )}

      {/* Edit modal */}
      {editing && (
        <EditResourceModal
          resource={editing}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
            setEditing(null);
            push('success', 'Resource updated.');
          }}
          session={session}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete resource"
          message={`Delete "${deleting.title}" permanently? The uploaded file is removed from storage too. This cannot be undone.`}
          confirmLabel="Delete"
          onConfirm={() => void remove(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

function PreviewPanel({ resource, onClose }: { resource: AdminResource; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (resource.file_path) {
      const { data } = supabase.storage.from('semvault-files').getPublicUrl(resource.file_path);
      setUrl(data.publicUrl);
    }
  }, [resource.file_path]);
  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-md animate-fade-in" onClick={onClose} />
      <div className="relative w-full sm:w-[520px] h-full glass-strong animate-slide-in-right flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-ink-100 dark:border-white/10">
          <div className="min-w-0">
            <h3 className="font-display font-700 text-sm truncate">{resource.title}</h3>
            <p className="text-[11px] text-ink-400">{resource.contributor} · {resource.file_size}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-ink-100 dark:hover:bg-white/10"><AlertTriangle className="hidden" /><span className="text-xs font-800">Close</span></button>
        </div>
        <div className="flex-1 overflow-auto bg-ink-100 dark:bg-black/30 p-4">
          {url ? (
            <iframe src={url} className="w-full h-full min-h-[400px] rounded-xl bg-white" title={resource.title} />
          ) : (
            <EmptyState icon={Eye} title="No file attached" hint="This resource was uploaded without a file." />
          )}
        </div>
      </div>
    </div>
  );
}

function EditResourceModal({
  resource, onClose, onSaved, session,
}: {
  resource: AdminResource;
  onClose: () => void;
  onSaved: (r: AdminResource) => void;
  session: Session | null;
}) {
  const { push } = useToast();
  const [form, setForm] = useState({
    title: resource.title,
    branch: resource.branch,
    semester: resource.semester,
    subject: resource.subject,
    subject_short: resource.subject_short,
    resource_type: resource.resource_type,
    pages: resource.pages,
  });
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!form.title.trim()) {
      push('error', 'Title is required.');
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.from('resources').update(form).eq('id', resource.id).select('*').maybeSingle();
    setBusy(false);
    if (error || !data) {
      push('error', 'Could not save changes.');
      return;
    }
    if (session) await logAdminAction(session, 'edit_resource', 'resource', resource.id, { fields: Object.keys(form) });
    onSaved(data as AdminResource);
  }

  return (
    <Modal title="Edit metadata" onClose={onClose}>
      <div className="space-y-3">
        <div>
          <AdminLabel>Title</AdminLabel>
          <AdminInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <AdminLabel>Branch</AdminLabel>
            <AdminSelect value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}>
              {['cse', 'ece', 'mech'].map((b) => <option key={b} value={b}>{b.toUpperCase()}</option>)}
            </AdminSelect>
          </div>
          <div>
            <AdminLabel>Semester</AdminLabel>
            <AdminSelect value={form.semester} onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>{s}</option>)}
            </AdminSelect>
          </div>
          <div>
            <AdminLabel>Subject</AdminLabel>
            <AdminInput value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div>
            <AdminLabel>Short code</AdminLabel>
            <AdminInput value={form.subject_short} onChange={(e) => setForm({ ...form, subject_short: e.target.value })} />
          </div>
          <div>
            <AdminLabel>Type</AdminLabel>
            <AdminSelect value={form.resource_type} onChange={(e) => setForm({ ...form, resource_type: e.target.value })}>
              {['pyq', 'notes', 'formula', 'lab'].map((t) => <option key={t} value={t}>{t}</option>)}
            </AdminSelect>
          </div>
          <div>
            <AdminLabel>Pages</AdminLabel>
            <AdminInput type="number" min={1} value={form.pages} onChange={(e) => setForm({ ...form, pages: Math.max(1, Number(e.target.value)) })} />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <GhostBtn onClick={onClose}>Cancel</GhostBtn>
          <PrimaryBtn onClick={() => void save()} disabled={busy}>{busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save changes</PrimaryBtn>
        </div>
      </div>
    </Modal>
  );
}
