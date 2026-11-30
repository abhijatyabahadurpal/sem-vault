/*
# Create personal study activity tracking

1. New Tables
- `study_activity` stores one daily study total per signed-in user.
- `study_activity.id` is the row identifier.
- `study_activity.user_id` identifies the account owner and defaults to the current signed-in user.
- `study_activity.study_date` stores the calendar day being tracked.
- `study_activity.minutes` stores the total minutes studied that day.
- `study_activity.created_at` and `study_activity.updated_at` store record timestamps.

2. Security
- Row level security is enabled on `study_activity`.
- Only authenticated users can read, create, update, or delete their own activity rows.
- The Data API receives only the minimum CRUD grants needed by the application.

3. Important Notes
- The date and user pair is unique, so each day has one total that can be updated safely.
- Anonymous visitors do not receive access to personal study activity.
*/

CREATE TABLE IF NOT EXISTS public.study_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  study_date date NOT NULL,
  minutes integer NOT NULL DEFAULT 0 CHECK (minutes >= 0 AND minutes <= 1440),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, study_date)
);

ALTER TABLE public.study_activity ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_activity TO authenticated;

DROP POLICY IF EXISTS "Users can view own study activity" ON public.study_activity;
CREATE POLICY "Users can view own study activity"
ON public.study_activity FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own study activity" ON public.study_activity;
CREATE POLICY "Users can create own study activity"
ON public.study_activity FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own study activity" ON public.study_activity;
CREATE POLICY "Users can update own study activity"
ON public.study_activity FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own study activity" ON public.study_activity;
CREATE POLICY "Users can delete own study activity"
ON public.study_activity FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS study_activity_user_date_idx
ON public.study_activity (user_id, study_date DESC);