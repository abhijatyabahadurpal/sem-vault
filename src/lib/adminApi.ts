import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';

export type StaffRole = 'user' | 'moderator' | 'admin';

export type ProfileRow = {
  id: string;
  full_name: string;
  role: StaffRole;
  blocked: boolean;
  contributor_points: number;
  created_at: string;
};

export type ResourceStatus = 'pending' | 'approved' | 'rejected';

export type AdminResource = {
  id: string;
  title: string;
  branch: string;
  semester: number;
  subject: string;
  subject_short: string;
  resource_type: string;
  contributor: string;
  contributor_initials: string;
  file_size: string;
  pages: number;
  file_path: string | null;
  upvotes: number;
  status: ResourceStatus;
  review_note: string | null;
  uploader_id: string | null;
  created_at: string;
};

export type BranchRow = {
  id: string;
  name: string;
  short: string;
  color: string;
  sort_order: number;
  active: boolean;
};

export type SubjectRow = {
  id: string;
  branch_id: string;
  semester: number;
  name: string;
  short: string;
  credits: number | null;
  sort_order: number;
  active: boolean;
};

export type ExamRow = {
  id: string;
  title: string;
  exam_type: 'quiz' | 'midterm' | 'endterm' | 'practical' | 'assignment' | 'exam';
  branch_id: string | null;
  semester: number | null;
  subject: string | null;
  exam_date: string;
  start_time: string | null;
  end_time: string | null;
  venue: string | null;
  notes: string | null;
};

export type ReportRow = {
  id: string;
  resource_id: string;
  reason: string;
  status: 'open' | 'resolved';
  created_at: string;
  reported_by: string;
};

export type AuditRow = {
  id: string;
  actor_email: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};

export async function getMyRole(session: Session | null): Promise<StaffRole> {
  if (!session) return 'user';
  const { data, error } = await supabase
    .from('profiles')
    .select('role, blocked')
    .eq('id', session.user.id)
    .maybeSingle();
  if (error || !data || data.blocked) return 'user';
  return (data.role as StaffRole) ?? 'user';
}

export async function logAdminAction(
  session: Session,
  action: string,
  targetType?: string,
  targetId?: string,
  details?: Record<string, unknown>,
): Promise<void> {
  await supabase.from('audit_log').insert({
    actor_id: session.user.id,
    actor_email: session.user.email ?? null,
    action,
    target_type: targetType ?? null,
    target_id: targetId ?? null,
    details: details ?? null,
  });
}

export async function fetchPendingCount(): Promise<number> {
  const { count } = await supabase
    .from('resources')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending');
  return count ?? 0;
}
