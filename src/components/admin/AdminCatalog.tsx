import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, Copy, Loader2, Package, AlertTriangle } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { logAdminAction, type BranchRow, type SubjectRow } from '@/lib/adminApi';
import { AdminCard, AdminSelect, AdminInput, AdminLabel, PrimaryBtn, GhostBtn, Modal, ConfirmDialog, Spinner } from '@/components/admin/ui';

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export function AdminCatalog({ session }: { session: Session | null }) {
  const { push } = useToast();
  const [branches, setBranches] = useState<BranchRow[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeBranch, setActiveBranch] = useState<string>('cse');
  const [activeSemester, setActiveSemester] = useState(1);
  const [addBranchOpen, setAddBranchOpen] = useState(false);
  const [editBranch, setEditBranch] = useState<BranchRow | null>(null);
  const [deleteBranch, setDeleteBranch] = useState<BranchRow | null>(null);
  const [addSubjectOpen, setAddSubjectOpen] = useState(false);
  const [editSubject, setEditSubject] = useState<SubjectRow | null>(null);
  const [deleteSubject, setDeleteSubject] = useState<SubjectRow | null>(null);
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyFromSem, setCopyFromSem] = useState(1);
  const [resourceCounts, setResourceCounts] = useState<Record<string, number>>({});

  const load = useCallback(async () => {
    setLoading(true);
    const [branchRes, subjectRes] = await Promise.all([
      supabase.from('branches').select('*').order('sort_order'),
      supabase.from('subjects').select('*').order('branch_id').order('semester').order('sort_order'),
    ]);
    if (branchRes.data) setBranches(branchRes.data as BranchRow[]);
    if (subjectRes.data) setSubjects(subjectRes.data as SubjectRow[]);
    // how many resources reference each subject name (for delete warnings)
    const { data: counts } = await supabase.from('resources').select('subject');
    const map: Record<string, number> = {};
    ((counts ?? []) as { subject: string }[]).forEach((r) => { map[r.subject] = (map[r.subject] ?? 0) + 1; });
    setResourceCounts(map);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function audit(action: string, targetType: string, targetId: string, details?: Record<string, unknown>) {
    if (session) await logAdminAction(session, action, targetType, targetId, details);
  }

  const semesterSubjects = subjects
    .filter((s) => s.branch_id === activeBranch && s.semester === activeSemester)
    .sort((a, b) => a.sort_order - b.sort_order);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-800 text-2xl tracking-tight">Branches &amp; Subjects</h1>
          <p className="text-sm text-ink-400 mt-1">These feed the public sidebar filters — keep them tidy.</p>
        </div>
        <div className="flex gap-2">
          <GhostBtn onClick={() => setCopyOpen(true)}><Copy className="w-3.5 h-3.5" /> Copy subjects</GhostBtn>
          <PrimaryBtn onClick={() => setAddBranchOpen(true)}><Plus className="w-3.5 h-3.5" /> Add branch</PrimaryBtn>
        </div>
      </div>

      {/* Branch tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {branches.map((b) => (
          <button
            key={b.id}
            onClick={() => { setActiveBranch(b.id); setActiveSemester(1); }}
            className={`px-4 py-2 rounded-xl text-sm font-800 transition-all ${
              b.id === activeBranch ? 'bg-ink-900 text-white shadow-soft' : 'glass text-ink-600 dark:text-ink-200 hover:shadow-soft'
            }`}
          >
            {b.name}
            {!b.active && <span className="ml-1.5 text-[10px] font-600 opacity-60">(archived)</span>}
          </button>
        ))}
      </div>

      <AdminCard>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <AdminSelect value={activeSemester} onChange={(e) => setActiveSemester(Number(e.target.value))} className="!w-auto">
            {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
          </AdminSelect>
          <PrimaryBtn onClick={() => setAddSubjectOpen(true)}><Plus className="w-3.5 h-3.5" /> Add subject</PrimaryBtn>
        </div>

        {semesterSubjects.length === 0 ? (
          <p className="text-sm text-ink-400 py-6 text-center">No subjects yet for this branch and semester.</p>
        ) : (
          <div className="space-y-1.5">
            {semesterSubjects.map((s, i) => (
              <div key={s.id} className="flex items-center gap-3 rounded-xl bg-white/50 dark:bg-white/5 px-3 py-2.5">
                <div className="flex flex-col">
                  <button
                    disabled={i === 0}
                    onClick={async () => {
                      const prev = semesterSubjects[i - 1];
                      await Promise.all([
                        supabase.from('subjects').update({ sort_order: prev.sort_order }).eq('id', s.id),
                        supabase.from('subjects').update({ sort_order: s.sort_order }).eq('id', prev.id),
                      ]);
                      void load();
                    }}
                    className="p-0.5 text-ink-400 hover:text-brand-600 disabled:opacity-25"
                    aria-label="Move up"
                  ><ArrowUp className="w-3.5 h-3.5" /></button>
                  <button
                    disabled={i === semesterSubjects.length - 1}
                    onClick={async () => {
                      const next = semesterSubjects[i + 1];
                      await Promise.all([
                        supabase.from('subjects').update({ sort_order: next.sort_order }).eq('id', s.id),
                        supabase.from('subjects').update({ sort_order: s.sort_order }).eq('id', next.id),
                      ]);
                      void load();
                    }}
                    className="p-0.5 text-ink-400 hover:text-brand-600 disabled:opacity-25"
                    aria-label="Move down"
                  ><ArrowDown className="w-3.5 h-3.5" /></button>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-700 truncate">{s.name} {!s.active && <span className="text-[10px] text-ink-400 font-600">(inactive)</span>}</div>
                  <div className="text-[11px] text-ink-400">{s.short}{s.credits ? ` · ${s.credits} credits` : ''} · {resourceCounts[s.name] ?? 0} resources</div>
                </div>
                <GhostBtn onClick={() => setEditSubject(s)}><Pencil className="w-3.5 h-3.5" /></GhostBtn>
                <GhostBtn onClick={() => setDeleteSubject(s)}><Trash2 className="w-3.5 h-3.5 text-rose-500" /></GhostBtn>
              </div>
            ))}
          </div>
        )}
      </AdminCard>

      {/* Branch list with edit/archive */}
      <AdminCard>
        <div className="text-[11px] uppercase tracking-[0.16em] font-800 text-ink-400 mb-3">Manage branches</div>
        <div className="space-y-1.5">
          {branches.map((b) => (
            <div key={b.id} className="flex items-center gap-3 rounded-xl bg-white/50 dark:bg-white/5 px-3 py-2.5">
              <div className="flex-1 min-w-0">
                <div className="text-sm font-700">{b.name} <span className="text-ink-400 font-500">({b.short})</span></div>
                <div className="text-[11px] text-ink-400">id: {b.id}{!b.active && ' · archived'}</div>
              </div>
              <GhostBtn onClick={() => setEditBranch(b)}><Pencil className="w-3.5 h-3.5" /></GhostBtn>
              <GhostBtn onClick={() => setDeleteBranch(b)}><Trash2 className="w-3.5 h-3.5 text-rose-500" /></GhostBtn>
            </div>
          ))}
        </div>
      </AdminCard>

      {addBranchOpen && (
        <BranchForm
          onClose={() => setAddBranchOpen(false)}
          onSave={async (row) => {
            const { error, data } = await supabase.from('branches').insert(row).select('*').maybeSingle();
            if (error || !data) { push('error', 'Could not create branch — the id must be unique (lowercase letters).'); return; }
            await audit('create_branch', 'branch', data.id, { name: data.name });
            push('success', `Branch "${data.name}" created.`);
            setAddBranchOpen(false);
            void load();
          }}
        />
      )}

      {editBranch && (
        <BranchForm
          branch={editBranch}
          onClose={() => setEditBranch(null)}
          onSave={async (row) => {
            const { error } = await supabase.from('branches').update({ name: row.name, short: row.short, active: row.active }).eq('id', editBranch.id);
            if (error) { push('error', 'Could not update branch.'); return; }
            await audit('update_branch', 'branch', editBranch.id, { name: row.name });
            push('success', 'Branch updated.');
            setEditBranch(null);
            void load();
          }}
        />
      )}

      {deleteBranch && (
        <ConfirmDialog
          title="Delete branch"
          message={
            subjects.some((s) => s.branch_id === deleteBranch.id)
              ? `"${deleteBranch.name}" has subjects under it. Deleting removes them too. Resources already attached to this branch keep their label but lose their filter. Consider archiving instead — archive from Edit.`
              : `Delete "${deleteBranch.name}"? This cannot be undone.`
          }
          confirmLabel="Delete branch"
          onConfirm={async () => {
            const { error } = await supabase.from('branches').delete().eq('id', deleteBranch.id);
            if (error) { push('error', 'Could not delete the branch.'); return; }
            await audit('delete_branch', 'branch', deleteBranch.id, { name: deleteBranch.name });
            push('success', 'Branch deleted.');
            setDeleteBranch(null);
            setActiveBranch('cse');
            void load();
          }}
          onClose={() => setDeleteBranch(null)}
        />
      )}

      {addSubjectOpen && (
        <SubjectForm
          branchId={activeBranch}
          semester={activeSemester}
          onClose={() => setAddSubjectOpen(false)}
          onSave={async (row) => {
            const { error, data } = await supabase.from('subjects').insert({ ...row, branch_id: activeBranch, semester: activeSemester }).select('*').maybeSingle();
            if (error || !data) { push('error', 'Could not create the subject.'); return; }
            await audit('create_subject', 'subject', data.id, { name: row.name, branch: activeBranch, semester: activeSemester });
            push('success', `Subject "${row.name}" added.`);
            setAddSubjectOpen(false);
            void load();
          }}
        />
      )}

      {editSubject && (
        <SubjectForm
          branchId={editSubject.branch_id}
          semester={editSubject.semester}
          subject={editSubject}
          onClose={() => setEditSubject(null)}
          onSave={async (row) => {
            const { error } = await supabase.from('subjects').update(row).eq('id', editSubject.id);
            if (error) { push('error', 'Could not update the subject.'); return; }
            await audit('update_subject', 'subject', editSubject.id, { name: row.name });
            push('success', 'Subject updated.');
            setEditSubject(null);
            void load();
          }}
        />
      )}

      {deleteSubject && (
        <SubjectDeleteDialog
          subject={deleteSubject}
          count={resourceCounts[deleteSubject.name] ?? 0}
          subjects={subjects.filter((s) => s.branch_id === deleteSubject.branch_id && s.semester === deleteSubject.semester && s.id !== deleteSubject.id)}
          onClose={() => setDeleteSubject(null)}
          onDone={() => { setDeleteSubject(null); void load(); }}
          session={session}
        />
      )}

      {copyOpen && (
        <CopySubjectsModal
          branches={branches}
          activeBranch={activeBranch}
          activeSemester={activeSemester}
          onClose={() => setCopyOpen(false)}
          onDone={() => { setCopyOpen(false); void load(); }}
          session={session}
        />
      )}
    </div>
  );
}

function BranchForm({
  branch, onClose, onSave,
}: { branch?: BranchRow; onClose: () => void; onSave: (row: { id: string; name: string; short: string; active: boolean }) => Promise<void> }) {
  const { push } = useToast();
  const [id, setId] = useState(branch?.id ?? '');
  const [name, setName] = useState(branch?.name ?? '');
  const [short, setShort] = useState(branch?.short ?? '');
  const [active, setActive] = useState(branch?.active ?? true);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!name.trim() || !short.trim()) { push('error', 'Branch name and short code are required.'); return; }
    if (!branch && !/^[a-z0-9-]{2,12}$/.test(id.trim())) {
      push('error', 'Branch id must be 2-12 lowercase letters, numbers or dashes (e.g. "civil").');
      return;
    }
    setBusy(true);
    await onSave({ id: id.trim(), name: name.trim(), short: short.trim().toUpperCase(), active });
    setBusy(false);
  }

  return (
    <Modal title={branch ? 'Edit branch' : 'Add branch'} onClose={onClose}>
      <div className="space-y-3">
        {!branch && (
          <div>
            <AdminLabel>Branch id (url-safe, unique)</AdminLabel>
            <AdminInput value={id} onChange={(e) => setId(e.target.value)} placeholder="civil" />
          </div>
        )}
        <div>
          <AdminLabel>Full name</AdminLabel>
          <AdminInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Civil Engineering" />
        </div>
        <div>
          <AdminLabel>Short code</AdminLabel>
          <AdminInput value={short} onChange={(e) => setShort(e.target.value)} placeholder="CIVIL" />
        </div>
        {branch && (
          <label className="flex items-center gap-2 text-sm font-600">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="rounded accent-brand-600" />
            Active (visible in public filters)
          </label>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <GhostBtn onClick={onClose}>Cancel</GhostBtn>
          <PrimaryBtn onClick={() => void submit()} disabled={busy}>{busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save</PrimaryBtn>
        </div>
      </div>
    </Modal>
  );
}

function SubjectForm({
  branchId, semester, subject, onClose, onSave,
}: {
  branchId: string; semester: number; subject?: SubjectRow;
  onClose: () => void; onSave: (row: { name: string; short: string; credits: number | null; active: boolean }) => Promise<void>;
}) {
  const { push } = useToast();
  const [name, setName] = useState(subject?.name ?? '');
  const [short, setShort] = useState(subject?.short ?? '');
  const [credits, setCredits] = useState(subject?.credits?.toString() ?? '');
  const [active, setActive] = useState(subject?.active ?? true);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!name.trim() || !short.trim()) { push('error', 'Subject name and short code are required.'); return; }
    const creditsNum = credits.trim() ? Number(credits) : null;
    if (creditsNum !== null && (!Number.isFinite(creditsNum) || creditsNum < 1 || creditsNum > 10)) {
      push('error', 'Credits must be between 1 and 10, or empty.');
      return;
    }
    setBusy(true);
    await onSave({ name: name.trim(), short: short.trim().toUpperCase(), credits: creditsNum, active });
    setBusy(false);
  }

  return (
    <Modal title={subject ? 'Edit subject' : `Add subject — ${branchId.toUpperCase()} · Sem ${semester}`} onClose={onClose}>
      <div className="space-y-3">
        <div>
          <AdminLabel>Subject name</AdminLabel>
          <AdminInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Operating Systems" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <AdminLabel>Short code</AdminLabel>
            <AdminInput value={short} onChange={(e) => setShort(e.target.value)} placeholder="OS" />
          </div>
          <div>
            <AdminLabel>Credits (optional)</AdminLabel>
            <AdminInput type="number" min={1} max={10} value={credits} onChange={(e) => setCredits(e.target.value)} placeholder="4" />
          </div>
        </div>
        {subject && (
          <label className="flex items-center gap-2 text-sm font-600">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="rounded accent-brand-600" />
            Active
          </label>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <GhostBtn onClick={onClose}>Cancel</GhostBtn>
          <PrimaryBtn onClick={() => void submit()} disabled={busy}>{busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save</PrimaryBtn>
        </div>
      </div>
    </Modal>
  );
}

function SubjectDeleteDialog({
  subject, count, subjects, onClose, onDone, session,
}: {
  subject: SubjectRow; count: number; subjects: SubjectRow[];
  onClose: () => void; onDone: () => void; session: Session | null;
}) {
  const { push } = useToast();
  const [moveTo, setMoveTo] = useState(subjects[0]?.id ?? '');

  async function remove() {
    if (count > 0 && moveTo) {
      const { error: moveErr } = await supabase.from('resources').update({ subject: subjects.find((s) => s.id === moveTo)?.name ?? '' }).eq('subject', subject.name).eq('branch', subject.branch_id).eq('semester', subject.semester);
      if (moveErr) { push('error', 'Could not move the resources.'); return; }
    }
    const { error } = await supabase.from('subjects').delete().eq('id', subject.id);
    if (error) { push('error', 'Could not delete the subject.'); return; }
    if (session) await logAdminAction(session, 'delete_subject', 'subject', subject.id, { name: subject.name, moved_to: moveTo || null });
    push('success', `"${subject.name}" deleted${count > 0 && moveTo ? ` — ${count} resources moved.` : '.'}`);
    onDone();
  }

  return (
    <Modal title="Delete subject" onClose={onClose}>
      {count > 0 && subjects.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-start gap-2 text-sm text-ink-600 dark:text-ink-200">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>“{subject.name}” has <b>{count}</b> resource{count > 1 ? 's' : ''}. Move them to another subject before deleting:</span>
          </div>
          <AdminSelect value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </AdminSelect>
        </div>
      ) : count > 0 ? (
        <p className="text-sm text-ink-600 dark:text-ink-200">This subject has <b>{count}</b> resources but there is no other subject in this branch/semester to move them to. The resources will keep their subject label after deletion.</p>
      ) : (
        <p className="text-sm text-ink-600 dark:text-ink-200">Delete “{subject.name}”? No resources are attached to it.</p>
      )}
      <div className="flex justify-end gap-2 mt-5">
        <GhostBtn onClick={onClose}>Cancel</GhostBtn>
        <PrimaryBtn tone="danger" onClick={() => void remove()}>{count > 0 && moveTo ? 'Move & delete' : 'Delete'}</PrimaryBtn>
      </div>
    </Modal>
  );
}

function CopySubjectsModal({
  branches, activeBranch, activeSemester, onClose, onDone, session,
}: {
  branches: BranchRow[]; activeBranch: string; activeSemester: number;
  onClose: () => void; onDone: () => void; session: Session | null;
}) {
  const { push } = useToast();
  const [fromBranch, setFromBranch] = useState(activeBranch);
  const [fromSem, setFromSem] = useState(1);
  const [busy, setBusy] = useState(false);

  async function copy() {
    setBusy(true);
    const { data: source } = await supabase.from('subjects').select('*').eq('branch_id', fromBranch).eq('semester', fromSem).order('sort_order');
    const sourceRows = (source ?? []) as SubjectRow[];
    if (!sourceRows.length) { push('error', 'The source semester has no subjects to copy.'); setBusy(false); return; }
    const existing = await supabase.from('subjects').select('name').eq('branch_id', activeBranch).eq('semester', activeSemester);
    const existingNames = new Set((existing.data ?? []).map((s: { name: string }) => s.name));
    const toInsert = sourceRows
      .filter((s) => !existingNames.has(s.name))
      .map((s, i) => ({ branch_id: activeBranch, semester: activeSemester, name: s.name, short: s.short, credits: s.credits, sort_order: i }));
    if (!toInsert.length) { push('info', 'All subjects already exist in the target semester.'); setBusy(false); return; }
    const { error } = await supabase.from('subjects').insert(toInsert);
    setBusy(false);
    if (error) { push('error', 'Could not copy the subjects.'); return; }
    if (session) await logAdminAction(session, 'copy_subjects', 'branch', activeBranch, { from_branch: fromBranch, from_semester: fromSem, to_semester: activeSemester, count: toInsert.length });
    push('success', `${toInsert.length} subject${toInsert.length > 1 ? 's' : ''} copied.`);
    onDone();
  }

  return (
    <Modal title="Copy subjects from another semester or branch" onClose={onClose}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <AdminLabel>From branch</AdminLabel>
            <AdminSelect value={fromBranch} onChange={(e) => setFromBranch(e.target.value)}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </AdminSelect>
          </div>
          <div>
            <AdminLabel>From semester</AdminLabel>
            <AdminSelect value={fromSem} onChange={(e) => setFromSem(Number(e.target.value))}>
              {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
            </AdminSelect>
          </div>
        </div>
        <p className="text-xs text-ink-400">Copies into <b>{activeBranch.toUpperCase()} · Semester {activeSemester}</b>. Subjects that already exist there are skipped.</p>
        <div className="flex justify-end gap-2 pt-1">
          <GhostBtn onClick={onClose}>Cancel</GhostBtn>
          <PrimaryBtn onClick={() => void copy()} disabled={busy}><Package className="w-3.5 h-3.5" /> {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Copy</PrimaryBtn>
        </div>
      </div>
    </Modal>
  );
}
