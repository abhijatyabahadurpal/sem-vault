import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Copy, Loader2, CalendarDays, List, Upload, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { logAdminAction, type BranchRow, type ExamRow } from '@/lib/adminApi';
import { AdminCard, AdminSelect, AdminInput, AdminLabel, PrimaryBtn, GhostBtn, Modal, ConfirmDialog, EmptyState, Spinner } from '@/components/admin/ui';

const EXAM_TYPES = ['quiz', 'midterm', 'endterm', 'practical', 'assignment', 'exam'] as const;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function AdminExams({ session }: { session: Session | null }) {
  const { push } = useToast();
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [branches, setBranches] = useState<BranchRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'calendar' | 'list'>('calendar');
  const [month, setMonth] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [filterBranch, setFilterBranch] = useState('all');
  const [filterSem, setFilterSem] = useState('all');
  const [editing, setEditing] = useState<ExamRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [duplicating, setDuplicating] = useState<ExamRow | null>(null);
  const [deleting, setDeleting] = useState<ExamRow | null>(null);
  const [csvOpen, setCsvOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [examRes, branchRes] = await Promise.all([
      supabase.from('exams').select('*').order('exam_date', { ascending: true }),
      supabase.from('branches').select('*').order('sort_order'),
    ]);
    if (examRes.data) setExams(examRes.data as ExamRow[]);
    if (branchRes.data) setBranches(branchRes.data as BranchRow[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => exams.filter((e) => {
    if (filterBranch !== 'all') {
      if (filterBranch === 'all-branches' ? e.branch_id !== null : e.branch_id !== filterBranch) return false;
    }
    if (filterSem !== 'all' && String(e.semester ?? 'all') !== filterSem) return false;
    return true;
  }), [exams, filterBranch, filterSem]);

  const monthDays = useMemo(() => {
    const first = new Date(month.y, month.m, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday-first
    const days: { date: Date; inMonth: boolean }[] = [];
    for (let i = 0; i < startOffset; i++) days.push({ date: new Date(month.y, month.m, -startOffset + i + 1), inMonth: false });
    const last = new Date(month.y, month.m + 1, 0).getDate();
    for (let d = 1; d <= last; d++) days.push({ date: new Date(month.y, month.m, d), inMonth: true });
    while (days.length % 7 !== 0) days.push({ date: new Date(month.y, month.m + 1, days.length), inMonth: false });
    return days;
  }, [month]);

  function examsOn(date: Date) {
    const key = toDateKey(date);
    return filtered.filter((e) => e.exam_date === key);
  }

  async function remove() {
    if (!deleting) return;
    const { error } = await supabase.from('exams').delete().eq('id', deleting.id);
    if (error) push('error', 'Could not delete the exam.');
    else {
      if (session) await logAdminAction(session, 'delete_exam', 'exam', deleting.id, { title: deleting.title });
      push('success', `"${deleting.title}" deleted.`);
      setExams((prev) => prev.filter((e) => e.id !== deleting.id));
    }
    setDeleting(null);
  }

  async function duplicateExam(source: ExamRow) {
    const { id: _omit, created_at: _omit2, ...rest } = source;
    const { data, error } = await supabase.from('exams').insert({ ...rest, title: `${source.title} (copy)` }).select('*').maybeSingle();
    if (error || !data) { push('error', 'Could not duplicate the exam.'); return; }
    if (session) await logAdminAction(session, 'duplicate_exam', 'exam', data.id, { from: source.title });
    push('success', 'Exam duplicated — edit the copy to set the new date.');
    setExams((prev) => [...prev, data as ExamRow]);
    setDuplicating(null);
    setEditing(data as ExamRow);
  }

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-800 text-2xl tracking-tight">Exam Calendar</h1>
          <p className="text-sm text-ink-400 mt-1">Exams here feed the public Exam Countdown and the subscribe-able calendar feed.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <GhostBtn onClick={() => setCsvOpen(true)}><Upload className="w-3.5 h-3.5" /> Import CSV</GhostBtn>
          <PrimaryBtn onClick={() => setCreating(true)}><Plus className="w-3.5 h-3.5" /> Add exam</PrimaryBtn>
        </div>
      </div>

      <AdminCard className="!p-3">
        <div className="flex flex-wrap items-center gap-2">
          <AdminSelect value={filterBranch} onChange={(e) => setFilterBranch(e.target.value)} className="!w-auto">
            <option value="all">All branch filters</option>
            <option value="all-branches">Only “all branches” exams</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </AdminSelect>
          <AdminSelect value={filterSem} onChange={(e) => setFilterSem(e.target.value)} className="!w-auto">
            <option value="all">All semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Sem {s}</option>)}
            <option value="all">All semesters (target)</option>
          </AdminSelect>
          <div className="ml-auto flex items-center gap-1">
            <GhostBtn onClick={() => setView(view === 'calendar' ? 'list' : 'calendar')} title="Toggle view">
              {view === 'calendar' ? <><List className="w-3.5 h-3.5" /> List</> : <><CalendarDays className="w-3.5 h-3.5" /> Calendar</>}
            </GhostBtn>
          </div>
        </div>
      </AdminCard>

      {view === 'calendar' ? (
        <AdminCard>
          <div className="flex items-center justify-between mb-4">
            <GhostBtn onClick={() => setMonth(({ y, m }) => ({ y: m === 0 ? y - 1 : y, m: m === 0 ? 11 : m - 1 }))}><ChevronLeft className="w-4 h-4" /></GhostBtn>
            <h2 className="font-display font-800 text-lg">{MONTHS[month.m]} {month.y}</h2>
            <GhostBtn onClick={() => setMonth(({ y, m }) => ({ y: m === 11 ? y + 1 : y, m: m === 11 ? 0 : m + 1 }))}><ChevronRight className="w-4 h-4" /></GhostBtn>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAYS.map((d) => <div key={d} className="text-[10px] uppercase tracking-wide font-800 text-ink-400 pb-1">{d}</div>)}
            {monthDays.map(({ date, inMonth }, i) => {
              const dayExams = inMonth ? examsOn(date) : [];
              const isToday = toDateKey(new Date()) === toDateKey(date);
              return (
                <div key={i} className={`min-h-[76px] rounded-lg border p-1.5 text-left ${inMonth ? 'border-ink-100 dark:border-white/10 bg-white/40 dark:bg-white/5' : 'border-transparent opacity-40'}`}>
                  <div className={`text-[10px] font-800 ${isToday ? 'text-brand-600' : 'text-ink-400'}`}>{date.getDate()}</div>
                  {dayExams.slice(0, 2).map((e) => (
                    <button key={e.id} onClick={() => setEditing(e)} className="mt-0.5 w-full truncate rounded bg-brand-100 dark:bg-brand-500/20 px-1 py-0.5 text-[9px] font-700 text-brand-700 dark:text-brand-300 hover:bg-brand-200" title={e.title}>
                      {e.title}
                    </button>
                  ))}
                  {dayExams.length > 2 && <div className="text-[9px] text-ink-400 mt-0.5">+{dayExams.length - 2} more</div>}
                </div>
              );
            })}
          </div>
        </AdminCard>
      ) : (
        <AdminCard>
          {filtered.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No exams match this filter" hint="Add one, or import a CSV." />
          ) : (
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-sm min-w-[760px]">
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-[0.14em] font-800 text-ink-400 border-b border-ink-100 dark:border-white/10">
                    <th className="px-3 py-2.5">Title</th>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-3 py-2.5">Branch / Sem</th>
                    <th className="px-3 py-2.5">Subject</th>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Time</th>
                    <th className="px-3 py-2.5">Venue</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((e) => (
                    <tr key={e.id} className="border-b border-ink-50 dark:border-white/5 hover:bg-white/40 dark:hover:bg-white/5">
                      <td className="px-3 py-2.5 font-700 max-w-[220px] truncate">{e.title}</td>
                      <td className="px-3 py-2.5 text-xs capitalize">{e.exam_type}</td>
                      <td className="px-3 py-2.5 text-xs">{e.branch_id ? e.branch_id.toUpperCase() : 'All'} · {e.semester ?? 'All'}</td>
                      <td className="px-3 py-2.5 text-xs">{e.subject ?? '—'}</td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap">{e.exam_date}</td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap">{e.start_time ? `${e.start_time.slice(0, 5)}${e.end_time ? '–' + e.end_time.slice(0, 5) : ''}` : '—'}</td>
                      <td className="px-3 py-2.5 text-xs max-w-[120px] truncate">{e.venue ?? '—'}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex justify-end gap-1">
                          <GhostBtn onClick={() => setEditing(e)} title="Edit"><Pencil className="w-3.5 h-3.5" /></GhostBtn>
                          <GhostBtn onClick={() => void duplicateExam(e)} title="Duplicate"><Copy className="w-3.5 h-3.5" /></GhostBtn>
                          <GhostBtn onClick={() => setDeleting(e)} title="Delete"><Trash2 className="w-3.5 h-3.5 text-rose-500" /></GhostBtn>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminCard>
      )}

      {(creating || editing) && (
        <ExamForm
          branches={branches}
          exam={editing}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSaved={(saved, isNew) => {
            setExams((prev) => isNew ? [...prev, saved] : prev.map((e) => (e.id === saved.id ? saved : e)));
            setCreating(false);
            setEditing(null);
            push('success', isNew ? 'Exam added.' : 'Exam updated.');
          }}
          session={session}
        />
      )}

      {duplicating && (
        <ConfirmDialog
          title="Duplicate exam"
          message={`Create a copy of "${duplicating.title}"?`}
          confirmLabel="Duplicate"
          danger={false}
          onConfirm={() => void duplicateExam(duplicating)}
          onClose={() => setDuplicating(null)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete exam"
          message={`Delete "${deleting.title}" on ${deleting.exam_date}? Subscribers' calendars update automatically.`}
          confirmLabel="Delete"
          onConfirm={() => void remove()}
          onClose={() => setDeleting(null)}
        />
      )}

      {csvOpen && <CsvImportModal branches={branches} onClose={() => setCsvOpen(false)} onDone={(n) => { setCsvOpen(false); push('success', `${n} exam${n === 1 ? '' : 's'} imported.`); void load(); }} session={session} />}
    </div>
  );
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function ExamForm({
  branches, exam, onClose, onSaved, session,
}: {
  branches: BranchRow[]; exam: ExamRow | null; onClose: () => void;
  onSaved: (row: ExamRow, isNew: boolean) => void; session: Session | null;
}) {
  const { push } = useToast();
  const [form, setForm] = useState({
    title: exam?.title ?? '',
    exam_type: exam?.exam_type ?? 'endterm',
    branch_id: exam?.branch_id ?? '',
    semester: exam?.semester?.toString() ?? '',
    subject: exam?.subject ?? '',
    exam_date: exam?.exam_date ?? '',
    start_time: exam?.start_time ?? '',
    end_time: exam?.end_time ?? '',
    venue: exam?.venue ?? '',
    notes: exam?.notes ?? '',
  });
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!form.title.trim()) { push('error', 'Title is required.'); return; }
    if (!form.exam_date) { push('error', 'Exam date is required.'); return; }
    setBusy(true);
    const payload = {
      title: form.title.trim(),
      exam_type: form.exam_type,
      branch_id: form.branch_id || null,
      semester: form.semester ? Number(form.semester) : null,
      subject: form.subject.trim() || null,
      exam_date: form.exam_date,
      start_time: form.start_time || null,
      end_time: form.end_time || null,
      venue: form.venue.trim() || null,
      notes: form.notes.trim() || null,
    };
    const result = exam
      ? await supabase.from('exams').update(payload).eq('id', exam.id).select('*').maybeSingle()
      : await supabase.from('exams').insert(payload).select('*').maybeSingle();
    setBusy(false);
    if (result.error || !result.data) { push('error', 'Could not save the exam.'); return; }
    if (session) await logAdminAction(session, exam ? 'update_exam' : 'create_exam', 'exam', (result.data as ExamRow).id, { title: payload.title });
    onSaved(result.data as ExamRow, !exam);
  }

  return (
    <Modal title={exam ? 'Edit exam' : 'Add exam'} onClose={onClose} wide>
      <div className="space-y-3">
        <div>
          <AdminLabel>Title</AdminLabel>
          <AdminInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Endterm: Operating Systems" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <AdminLabel>Type</AdminLabel>
            <AdminSelect value={form.exam_type} onChange={(e) => setForm({ ...form, exam_type: e.target.value as ExamRow['exam_type'] })}>
              {EXAM_TYPES.map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}
            </AdminSelect>
          </div>
          <div>
            <AdminLabel>Branch</AdminLabel>
            <AdminSelect value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value })}>
              <option value="">All branches</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </AdminSelect>
          </div>
          <div>
            <AdminLabel>Semester</AdminLabel>
            <AdminSelect value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
              <option value="">All semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>{s}</option>)}
            </AdminSelect>
          </div>
          <div>
            <AdminLabel>Subject</AdminLabel>
            <AdminInput value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="OS" />
          </div>
          <div>
            <AdminLabel>Date</AdminLabel>
            <AdminInput type="date" value={form.exam_date} onChange={(e) => setForm({ ...form, exam_date: e.target.value })} />
          </div>
          <div>
            <AdminLabel>Start time</AdminLabel>
            <AdminInput type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
          </div>
          <div>
            <AdminLabel>End time</AdminLabel>
            <AdminInput type="time" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} />
          </div>
          <div>
            <AdminLabel>Venue</AdminLabel>
            <AdminInput value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} placeholder="LTC Hall" />
          </div>
        </div>
        <div>
          <AdminLabel>Notes</AdminLabel>
          <AdminInput value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Bring your own calculator…" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <GhostBtn onClick={onClose}>Cancel</GhostBtn>
          <PrimaryBtn onClick={() => void submit()} disabled={busy}>{busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} {exam ? 'Save changes' : 'Add exam'}</PrimaryBtn>
        </div>
      </div>
    </Modal>
  );
}

function CsvImportModal({
  branches, onClose, onDone, session,
}: {
  branches: BranchRow[]; onClose: () => void; onDone: (count: number) => void; session: Session | null;
}) {
  const { push } = useToast();
  const [csv, setCsv] = useState('');
  const [busy, setBusy] = useState(false);

  async function importCsv() {
    const lines = csv.trim().split('\n').filter(Boolean);
    if (!lines.length) { push('error', 'Paste at least one line of CSV.'); return; }
    const rows: Record<string, unknown>[] = [];
    for (const [i, line] of lines.entries()) {
      const parts = line.split(',').map((p) => p.trim());
      // title, type, branch, semester, subject, date, start, end, venue
      const [title, type, branch, semester, subject, date, start, end, venue] = parts;
      if (!title || !date) {
        push('error', `Line ${i + 1}: title and date are required.`);
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        push('error', `Line ${i + 1}: date must be YYYY-MM-DD.`);
        return;
      }
      const branchId = branch && branch.toLowerCase() !== 'all' ? branch.toLowerCase() : null;
      if (branchId && !branches.some((b) => b.id === branchId)) {
        push('error', `Line ${i + 1}: unknown branch "${branch}".`);
        return;
      }
      rows.push({
        title,
        exam_type: (EXAM_TYPES as readonly string[]).includes((type ?? '').toLowerCase()) ? (type as string).toLowerCase() : 'exam',
        branch_id: branchId,
        semester: semester && semester.toLowerCase() !== 'all' ? Number(semester) : null,
        subject: subject || null,
        exam_date: date,
        start_time: start || null,
        end_time: end || null,
        venue: venue || null,
      });
    }
    setBusy(true);
    const { error } = await supabase.from('exams').insert(rows);
    setBusy(false);
    if (error) { push('error', 'The import failed — check the values and try again.'); return; }
    if (session) await logAdminAction(session, 'import_exams_csv', 'exam', undefined, { count: rows.length });
    onDone(rows.length);
  }

  return (
    <Modal title="Import exams from CSV" onClose={onClose} wide>
      <p className="text-xs text-ink-400 leading-relaxed mb-3">
        One exam per line: <code className="font-mono">title, type, branch, semester, subject, date, start, end, venue</code>.
        Date is <code className="font-mono">YYYY-MM-DD</code>; type is quiz / midterm / endterm / practical / assignment / exam.
        Use <code className="font-mono">all</code> for branch or semester to target every branch or semester.
        Example:<br />
        <code className="font-mono text-[11px]">Endterm: OS, endterm, cse, 3, OS, 2026-12-20, 09:00, 12:00, LTC Hall</code>
      </p>
      <textarea
        value={csv}
        onChange={(e) => setCsv(e.target.value)}
        rows={7}
        className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs font-mono outline-none focus:border-brand-400 dark:bg-white/10 dark:border-white/10 dark:text-white"
        placeholder="Endterm: OS, endterm, cse, 3, OS, 2026-12-20, 09:00, 12:00, LTC Hall"
      />
      <div className="flex justify-end gap-2 mt-4">
        <GhostBtn onClick={onClose}>Cancel</GhostBtn>
        <PrimaryBtn onClick={() => void importCsv()} disabled={busy || !csv.trim()}>{busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} <Download className="w-3.5 h-3.5" /> Import</PrimaryBtn>
      </div>
    </Modal>
  );
}
