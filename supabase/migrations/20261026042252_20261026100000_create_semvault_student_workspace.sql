/*
# Create student workspace data

1. New Tables
- `profiles` stores each student's name, branch, current semester, and preferred subjects.
- `profiles.id` matches the signed-in account.
- `profiles.full_name`, `profiles.branch`, `profiles.semester`, and `profiles.preferred_subjects` store profile preferences.
- `bookmarks` stores a student's saved resource IDs.
- `bookmarks.user_id` identifies the owner and `bookmarks.resource_id` identifies a saved material.
- `personal_exams` stores a student's private exam planner entries.
- `personal_exams.title`, `subject`, `exam_date`, and `exam_type` describe each planned exam.

2. Security
- RLS is enabled on all new tables.
- Authenticated users can only read and change their own profile, bookmarks, and exam planner entries.
- The Data API receives CRUD grants only for authenticated users.

3. Important Notes
- Profile rows use the account ID as their primary key.
- Resource IDs remain text so existing seeded and uploaded materials can both be saved.
- Unique constraints prevent duplicate bookmarks and duplicate profile rows.
*/

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  branch text NOT NULL DEFAULT 'cse',
  semester integer NOT NULL DEFAULT 1 CHECK (semester BETWEEN 1 AND 8),
  preferred_subjects text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, resource_id)
);

CREATE TABLE IF NOT EXISTS public.personal_exams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  subject text NOT NULL,
  exam_date date NOT NULL,
  exam_type text NOT NULL DEFAULT 'exam',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personal_exams ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookmarks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.personal_exams TO authenticated;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "Users can create own profile" ON public.profiles;
CREATE POLICY "Users can create own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Users can delete own profile" ON public.profiles;
CREATE POLICY "Users can delete own profile" ON public.profiles FOR DELETE TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can view own bookmarks" ON public.bookmarks;
CREATE POLICY "Users can view own bookmarks" ON public.bookmarks FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can create own bookmarks" ON public.bookmarks;
CREATE POLICY "Users can create own bookmarks" ON public.bookmarks FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own bookmarks" ON public.bookmarks;
CREATE POLICY "Users can update own bookmarks" ON public.bookmarks FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own bookmarks" ON public.bookmarks;
CREATE POLICY "Users can delete own bookmarks" ON public.bookmarks FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own exams" ON public.personal_exams;
CREATE POLICY "Users can view own exams" ON public.personal_exams FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can create own exams" ON public.personal_exams;
CREATE POLICY "Users can create own exams" ON public.personal_exams FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own exams" ON public.personal_exams;
CREATE POLICY "Users can update own exams" ON public.personal_exams FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own exams" ON public.personal_exams;
CREATE POLICY "Users can delete own exams" ON public.personal_exams FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS personal_exams_user_date_idx ON public.personal_exams (user_id, exam_date);
CREATE INDEX IF NOT EXISTS bookmarks_user_idx ON public.bookmarks (user_id);
