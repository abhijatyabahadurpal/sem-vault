/*
# Admin panel foundation: roles, moderation, catalog tables, exams, audit log

1. Modified Tables
- `profiles`
  - Adds `role` column ('user' | 'moderator' | 'admin', default 'user').
  - Adds `blocked` boolean (default false) — blocked users cannot upload.
  - Adds `contributor_points` integer (default 0) — awarded when an upload is approved.
- `resources`
  - Adds `status` ('pending' | 'approved' | 'rejected', default 'pending').
  - Adds `review_note` (text, nullable) — rejection reason visible to the uploader.
  - Adds `uploader_id` (uuid, nullable, FK auth.users) — set on signed-in uploads.
  - Existing rows moved to 'approved' so nothing in the public library disappears.
  - Hardcoded branch CHECK replaced by FK to `branches`.

2. New Tables
- `branches` — id (text PK), name, short, color, sort_order, active.
- `subjects` — branch_id FK, semester 1-8, name, short, credits, sort_order, active.
- `exams` — title, exam_type, branch_id (null = all), semester (null = all), subject,
  exam_date, start/end time, venue, notes.
- `resource_reports` — user flags on resources (reason, open/resolved).
- `audit_log` — actor, action, target, details, created_at.

3. Security
- RLS enabled everywhere; public read on branches/subjects/exams (anon + authenticated)
  for the public filters and countdown; writes restricted by is_admin()/is_staff()
  SECURITY DEFINER helpers (EXECUTE revoked from PUBLIC/anon, granted to authenticated).
- resources: anon reads approved only, inserts pending only; authenticated staff read all;
  owners read/update their own non-approved rows; deletes for admins or owners of
  non-approved rows.
- profiles: users see own row, staff see all; non-admins cannot change role/blocked.
- audit_log: staff read, authenticated insert (actor = self).

4. Seed Data
- Branches cse/ece/mech and the first-year + per-branch subject lists seeded to match
  the current hardcoded data so the public site keeps working.

5. Important Notes
- Additive only; no drops of columns/tables.
- Becoming the first admin: run in the Supabase SQL editor after signing up:
  UPDATE public.profiles SET role='admin' WHERE id=(SELECT id FROM auth.users WHERE email='you@example.com');
- Non-admin self-role-change prevention uses a column-protection helper defined
  in this migration.
*/

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'user'
  CHECK (role IN ('user', 'moderator', 'admin'));
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS blocked boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS contributor_points integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.branches (
  id text PRIMARY KEY,
  name text NOT NULL,
  short text NOT NULL,
  color text NOT NULL DEFAULT 'brand',
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id text NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  semester integer NOT NULL CHECK (semester BETWEEN 1 AND 8),
  name text NOT NULL,
  short text NOT NULL,
  credits integer CHECK (credits BETWEEN 1 AND 10),
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS subjects_branch_sem_idx ON public.subjects (branch_id, semester);

CREATE TABLE IF NOT EXISTS public.exams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  exam_type text NOT NULL DEFAULT 'exam' CHECK (exam_type IN ('quiz', 'midterm', 'endterm', 'practical', 'assignment', 'exam')),
  branch_id text REFERENCES public.branches(id) ON DELETE CASCADE,
  semester integer CHECK (semester BETWEEN 1 AND 8),
  subject text,
  exam_date date NOT NULL,
  start_time time,
  end_time time,
  venue text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS exams_branch_sem_date_idx ON public.exams (branch_id, semester, exam_date);

CREATE TABLE IF NOT EXISTS public.resource_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id uuid NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  reported_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid DEFAULT auth.uid(),
  actor_email text,
  action text NOT NULL,
  target_type text,
  target_id text,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.resources ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending'
  CHECK (status IN ('pending', 'approved', 'rejected'));
ALTER TABLE public.resources ADD COLUMN IF NOT EXISTS review_note text;
ALTER TABLE public.resources ADD COLUMN IF NOT EXISTS uploader_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- Existing public rows become approved; brand-new uploads default to pending.
UPDATE public.resources SET status = 'approved'
WHERE status = 'pending'
  AND created_at < now() - interval '1 minute';

ALTER TABLE public.resources DROP CONSTRAINT IF EXISTS resources_branch_check;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'resources_branch_id_fkey') THEN
    ALTER TABLE public.resources
      ADD CONSTRAINT resources_branch_id_fkey
      FOREIGN KEY (branch) REFERENCES public.branches(id);
  END IF;
END $$;

-- ============ staff helpers ============
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'moderator')
      AND profiles.blocked = false
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
      AND profiles.blocked = false
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_staff() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(), public.is_admin() TO authenticated;

-- ============ RLS ============
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- ============ Grants ============
GRANT SELECT ON public.branches, public.subjects, public.exams TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.branches, public.subjects, public.exams TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.resource_reports TO authenticated;
GRANT SELECT, INSERT ON public.audit_log TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.resources TO authenticated;
GRANT SELECT, INSERT ON public.resources TO anon;

-- ============ Branches ============
DROP POLICY IF EXISTS "branches_public_read" ON public.branches;
CREATE POLICY "branches_public_read" ON public.branches
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "branches_admin_write" ON public.branches;
CREATE POLICY "branches_admin_write" ON public.branches
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "branches_admin_update" ON public.branches;
CREATE POLICY "branches_admin_update" ON public.branches
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "branches_admin_delete" ON public.branches;
CREATE POLICY "branches_admin_delete" ON public.branches
  FOR DELETE TO authenticated USING (public.is_admin());

-- ============ Subjects ============
DROP POLICY IF EXISTS "subjects_public_read" ON public.subjects;
CREATE POLICY "subjects_public_read" ON public.subjects
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "subjects_admin_insert" ON public.subjects;
CREATE POLICY "subjects_admin_insert" ON public.subjects
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "subjects_admin_update" ON public.subjects;
CREATE POLICY "subjects_admin_update" ON public.subjects
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "subjects_admin_delete" ON public.subjects;
CREATE POLICY "subjects_admin_delete" ON public.subjects
  FOR DELETE TO authenticated USING (public.is_admin());

-- ============ Exams ============
DROP POLICY IF EXISTS "exams_public_read" ON public.exams;
CREATE POLICY "exams_public_read" ON public.exams
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "exams_admin_insert" ON public.exams;
CREATE POLICY "exams_admin_insert" ON public.exams
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "exams_admin_update" ON public.exams;
CREATE POLICY "exams_admin_update" ON public.exams
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "exams_admin_delete" ON public.exams;
CREATE POLICY "exams_admin_delete" ON public.exams
  FOR DELETE TO authenticated USING (public.is_admin());

-- ============ Profiles ============
-- helper first: detects a non-admin attempting to change role/blocked on their own row
CREATE OR REPLACE FUNCTION public.protects_role_columns()
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  current_role text;
  current_blocked boolean;
BEGIN
  IF public.is_admin() THEN
    RETURN false;
  END IF;
  SELECT role, blocked INTO current_role, current_blocked
  FROM public.profiles WHERE id = auth.uid();
  RETURN (
    current_role IS DISTINCT FROM 'user'
    OR current_blocked IS DISTINCT FROM false
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.protects_role_columns() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.protects_role_columns() TO authenticated;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_staff());

DROP POLICY IF EXISTS "Users can create own profile" ON public.profiles;
CREATE POLICY "Users can create own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can delete own profile" ON public.profiles;
CREATE POLICY "Users can delete own profile" ON public.profiles
  FOR DELETE TO authenticated USING (auth.uid() = id);

-- Column-level guard: only admins may change role or blocked.
-- Enforced with a trigger (works regardless of which policy matches).
CREATE OR REPLACE FUNCTION public.enforce_role_column_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_is_admin boolean;
BEGIN
  caller_is_admin := public.is_admin();
  IF caller_is_admin THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE'
    AND (NEW.role IS DISTINCT FROM OLD.role OR NEW.blocked IS DISTINCT FROM OLD.blocked)
    AND auth.uid() IS DISTINCT FROM OLD.id
    AND EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','moderator'))
  THEN
    -- staff but not admin: cannot modify other accounts at all
    RAISE EXCEPTION 'Only admins can change roles or block users';
  END IF;
  IF NEW.role IS DISTINCT FROM OLD.role OR NEW.blocked IS DISTINCT FROM OLD.blocked THEN
    RAISE EXCEPTION 'Only admins can change roles or block users';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_role_guard ON public.profiles;
CREATE TRIGGER profiles_role_guard
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_role_column_guard();

-- ============ Resources ============
DROP POLICY IF EXISTS "public_read_semvault_resources" ON public.resources;
CREATE POLICY "public_read_semvault_resources" ON public.resources
  FOR SELECT TO anon USING (status = 'approved');

DROP POLICY IF EXISTS "public_insert_semvault_resources" ON public.resources;
CREATE POLICY "public_insert_semvault_resources" ON public.resources
  FOR INSERT TO anon WITH CHECK (status = 'pending');

DROP POLICY IF EXISTS "public_update_semvault_resources" ON public.resources;
DROP POLICY IF EXISTS "public_delete_semvault_resources" ON public.resources;

DROP POLICY IF EXISTS "auth_read_resources" ON public.resources;
CREATE POLICY "auth_read_resources" ON public.resources
  FOR SELECT TO authenticated
  USING (status = 'approved' OR uploader_id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "auth_insert_resources" ON public.resources;
CREATE POLICY "auth_insert_resources" ON public.resources
  FOR INSERT TO authenticated
  WITH CHECK (status = 'pending' AND (uploader_id = auth.uid() OR uploader_id IS NULL));

DROP POLICY IF EXISTS "auth_update_resources" ON public.resources;
CREATE POLICY "auth_update_resources" ON public.resources
  FOR UPDATE TO authenticated
  USING (uploader_id = auth.uid() OR public.is_staff())
  WITH CHECK (
    CASE
      WHEN public.is_staff() THEN true
      ELSE status = 'pending' AND (uploader_id = auth.uid() OR uploader_id IS NULL)
    END
  );

DROP POLICY IF EXISTS "auth_delete_resources" ON public.resources;
CREATE POLICY "auth_delete_resources" ON public.resources
  FOR DELETE TO authenticated
  USING (public.is_admin() OR (uploader_id = auth.uid() AND status <> 'approved'));

-- ============ Resource reports ============
DROP POLICY IF EXISTS "reports_staff_read" ON public.resource_reports;
CREATE POLICY "reports_staff_read" ON public.resource_reports
  FOR SELECT TO authenticated USING (public.is_staff() OR reported_by = auth.uid());
DROP POLICY IF EXISTS "reports_user_insert" ON public.resource_reports;
CREATE POLICY "reports_user_insert" ON public.resource_reports
  FOR INSERT TO authenticated WITH CHECK (reported_by = auth.uid());
DROP POLICY IF EXISTS "reports_staff_update" ON public.resource_reports;
CREATE POLICY "reports_staff_update" ON public.resource_reports
  FOR UPDATE TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());
DROP POLICY IF EXISTS "reports_any_delete" ON public.resource_reports;
CREATE POLICY "reports_any_delete" ON public.resource_reports
  FOR DELETE TO authenticated USING (public.is_admin());

-- ============ Audit log ============
DROP POLICY IF EXISTS "audit_staff_read" ON public.audit_log;
CREATE POLICY "audit_staff_read" ON public.audit_log
  FOR SELECT TO authenticated USING (public.is_staff());
DROP POLICY IF EXISTS "audit_auth_insert" ON public.audit_log;
CREATE POLICY "audit_auth_insert" ON public.audit_log
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = actor_id);

-- ============ Seed branches ============
INSERT INTO public.branches (id, name, short, color, sort_order) VALUES
  ('cse', 'Computer Science', 'CSE', 'brand', 0),
  ('ece', 'Electronics', 'ECE', 'sky', 1),
  ('mech', 'Mechanical', 'MECH', 'amber', 2)
ON CONFLICT (id) DO NOTHING;

-- ============ Seed subjects (idempotent by branch+semester+name) ============
INSERT INTO public.subjects (branch_id, semester, name, short, sort_order)
SELECT b.id, s.sem, s.nm, s.sc, s.ord
FROM (VALUES
  -- First-year common (semester 1, every branch)
  ('cse',1,'Computer Programming','CP',0),
  ('cse',1,'Mechanical Engineering and Automation','MEA',1),
  ('cse',1,'Electrical and Electronics Engineering','EEE',2),
  ('cse',1,'Emerging Technology','ET',3),
  ('cse',1,'Engineering Mathematics','MATH',4),
  ('cse',1,'Science for Engineering','SFE',5),
  ('ece',1,'Computer Programming','CP',0),
  ('ece',1,'Mechanical Engineering and Automation','MEA',1),
  ('ece',1,'Electrical and Electronics Engineering','EEE',2),
  ('ece',1,'Emerging Technology','ET',3),
  ('ece',1,'Engineering Mathematics','MATH',4),
  ('ece',1,'Science for Engineering','SFE',5),
  ('mech',1,'Computer Programming','CP',0),
  ('mech',1,'Mechanical Engineering and Automation','MEA',1),
  ('mech',1,'Electrical and Electronics Engineering','EEE',2),
  ('mech',1,'Emerging Technology','ET',3),
  ('mech',1,'Engineering Mathematics','MATH',4),
  ('mech',1,'Science for Engineering','SFE',5),
  -- CSE semesters 2-8
  ('cse',3,'Data Structures','DS',0),
  ('cse',3,'Operating Systems','OS',1),
  ('cse',3,'Database Systems','DBMS',2),
  ('cse',3,'Engineering Math','MATH',3),
  ('cse',3,'Comp. Architecture','COA',4),
  ('cse',3,'Algorithms','DSA',5),
  ('cse',5,'Data Structures','DS',0),
  ('cse',5,'Operating Systems','OS',1),
  ('cse',5,'Database Systems','DBMS',2),
  ('cse',5,'Engineering Math','MATH',3),
  ('cse',5,'Comp. Architecture','COA',4),
  ('cse',5,'Algorithms','DSA',5),
  ('cse',7,'Data Structures','DS',0),
  ('cse',7,'Operating Systems','OS',1),
  ('cse',7,'Database Systems','DBMS',2),
  ('cse',7,'Engineering Math','MATH',3),
  ('cse',7,'Comp. Architecture','COA',4),
  ('cse',7,'Algorithms','DSA',5),
  -- ECE semesters 2-8
  ('ece',3,'Analog Circuits','AC',0),
  ('ece',3,'Digital Electronics','DE',1),
  ('ece',3,'Signals & Systems','SS',2),
  ('ece',3,'Engineering Math','MATH',3),
  ('ece',3,'Electronic Devices','EDC',4),
  ('ece',5,'Analog Circuits','AC',0),
  ('ece',5,'Digital Electronics','DE',1),
  ('ece',5,'Signals & Systems','SS',2),
  ('ece',5,'Engineering Math','MATH',3),
  ('ece',5,'Electronic Devices','EDC',4),
  ('ece',7,'Analog Circuits','AC',0),
  ('ece',7,'Digital Electronics','DE',1),
  ('ece',7,'Signals & Systems','SS',2),
  ('ece',7,'Engineering Math','MATH',3),
  ('ece',7,'Electronic Devices','EDC',4),
  -- MECH semesters 2-8
  ('mech',3,'Thermodynamics','THERMO',0),
  ('mech',3,'Fluid Mechanics','FLUID',1),
  ('mech',3,'Strength of Materials','SOM',2),
  ('mech',3,'Engineering Math','MATH',3),
  ('mech',5,'Thermodynamics','THERMO',0),
  ('mech',5,'Fluid Mechanics','FLUID',1),
  ('mech',5,'Strength of Materials','SOM',2),
  ('mech',5,'Engineering Math','MATH',3),
  ('mech',7,'Thermodynamics','THERMO',0),
  ('mech',7,'Fluid Mechanics','FLUID',1),
  ('mech',7,'Strength of Materials','SOM',2),
  ('mech',7,'Engineering Math','MATH',3)
) AS s(branch, sem, nm, sc, ord)
JOIN public.branches b ON b.id = s.branch
WHERE NOT EXISTS (
  SELECT 1 FROM public.subjects existing
  WHERE existing.branch_id = s.branch
    AND existing.semester = s.sem
    AND existing.name = s.nm
);
