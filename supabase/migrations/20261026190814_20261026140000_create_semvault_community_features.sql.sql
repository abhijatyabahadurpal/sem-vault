/*
# SemVault community features: ratings, reviews, requests, study goals, leaderboard

1. New Tables
- `resource_ratings`: one rating (1-5 stars) per user per resource.
  - `id` uuid primary key.
  - `user_id` uuid, owner, defaults to auth.uid(), references auth.users.
  - `resource_id` text, the rated resource (matches resources.id text/string).
  - `rating` integer 1-5, validated by check.
  - `created_at`, `updated_at` timestamps.
  - Unique (user_id, resource_id) so a user rates once.
- `resource_reviews`: short text review per user per resource.
  - `id` uuid primary key.
  - `user_id` uuid owner, defaults to auth.uid().
  - `resource_id` text.
  - `author_name` text display name (denormalized for public listing).
  - `content` text 1-500 chars.
  - `created_at` timestamp.
  - Unique (user_id, resource_id).
- `resource_requests`: community "needed here" requests for notes.
  - `id` uuid primary key.
  - `user_id` uuid owner, defaults to auth.uid().
  - `branch` text (cse/ece/mech), `semester` integer 1-8, `subject` text, `notes` optional text.
  - `upvotes` integer default 0.
  - `created_at` timestamp.
- `study_goals`: per-user daily minutes target + current streak.
  - `id` uuid primary key.
  - `user_id` uuid owner, defaults to auth.uid(), unique.
  - `daily_minutes` integer 1-1440 target.
  - `streak` integer default 0 (consecutive days meeting goal).
  - `last_met_date` date nullable (last day goal was met).
  - `updated_at` timestamp.

2. New Views
- `contributor_leaderboard`: aggregate per contributor name from resources,
  counting uploads and computing a weekly upload streak (distinct calendar days
  in the last 7 days). Runs as invoker (security_invoker) so RLS on resources applies.

3. Security
- RLS enabled on all new tables.
- ratings/reviews/requests are community data: any authenticated user can read all,
  write only their own row, update/delete only their own. Anonymous can read (so
  the no-sign-in portal can show ratings/reviews/requests) but cannot write.
- study_goals is private: only the owner can read/write their goal.
- contributor_leaderboard view is granted SELECT to anon + authenticated and reads
  resources (already public-readable), so it works for the no-sign-in portal.

4. Important Notes
- Ratings use upsert via unique constraint; reviews replace per resource per user.
- Request upvotes are stored as a counter; only the requester can delete their request.
- Streak is recomputed in the frontend from study_activity + last_met_date.
*/

CREATE TABLE IF NOT EXISTS public.resource_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, resource_id)
);

CREATE TABLE IF NOT EXISTS public.resource_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id text NOT NULL,
  author_name text NOT NULL DEFAULT 'Anonymous',
  content text NOT NULL CHECK (char_length(trim(content)) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, resource_id)
);

CREATE TABLE IF NOT EXISTS public.resource_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  branch text NOT NULL CHECK (branch IN ('cse', 'ece', 'mech')),
  semester integer NOT NULL CHECK (semester BETWEEN 1 AND 8),
  subject text NOT NULL CHECK (char_length(trim(subject)) BETWEEN 2 AND 120),
  notes text,
  upvotes integer NOT NULL DEFAULT 0 CHECK (upvotes >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.study_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_minutes integer NOT NULL DEFAULT 60 CHECK (daily_minutes BETWEEN 1 AND 1440),
  streak integer NOT NULL DEFAULT 0 CHECK (streak >= 0),
  last_met_date date,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

ALTER TABLE public.resource_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_goals ENABLE ROW LEVEL SECURITY;

-- ratings: public read, owner write
GRANT SELECT ON public.resource_ratings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.resource_ratings TO authenticated;

DROP POLICY IF EXISTS "ratings_public_read" ON public.resource_ratings;
CREATE POLICY "ratings_public_read" ON public.resource_ratings
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "ratings_owner_insert" ON public.resource_ratings;
CREATE POLICY "ratings_owner_insert" ON public.resource_ratings
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "ratings_owner_update" ON public.resource_ratings;
CREATE POLICY "ratings_owner_update" ON public.resource_ratings
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "ratings_owner_delete" ON public.resource_ratings;
CREATE POLICY "ratings_owner_delete" ON public.resource_ratings
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- reviews: public read, owner write
GRANT SELECT ON public.resource_reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.resource_reviews TO authenticated;

DROP POLICY IF EXISTS "reviews_public_read" ON public.resource_reviews;
CREATE POLICY "reviews_public_read" ON public.resource_reviews
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "reviews_owner_insert" ON public.resource_reviews;
CREATE POLICY "reviews_owner_insert" ON public.resource_reviews
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "reviews_owner_update" ON public.resource_reviews;
CREATE POLICY "reviews_owner_update" ON public.resource_reviews
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "reviews_owner_delete" ON public.resource_reviews;
CREATE POLICY "reviews_owner_delete" ON public.resource_reviews
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- requests: public read, owner write (community can see all; only owner can delete)
GRANT SELECT, INSERT ON public.resource_requests TO authenticated;
GRANT SELECT ON public.resource_requests TO anon;
GRANT UPDATE, DELETE ON public.resource_requests TO authenticated;

DROP POLICY IF EXISTS "requests_public_read" ON public.resource_requests;
CREATE POLICY "requests_public_read" ON public.resource_requests
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "requests_owner_insert" ON public.resource_requests;
CREATE POLICY "requests_owner_insert" ON public.resource_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "requests_owner_update" ON public.resource_requests;
CREATE POLICY "requests_owner_update" ON public.resource_requests
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "requests_owner_delete" ON public.resource_requests;
CREATE POLICY "requests_owner_delete" ON public.resource_requests
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- study_goals: private to owner
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_goals TO authenticated;

DROP POLICY IF EXISTS "goals_owner_read" ON public.study_goals;
CREATE POLICY "goals_owner_read" ON public.study_goals
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "goals_owner_insert" ON public.study_goals;
CREATE POLICY "goals_owner_insert" ON public.study_goals
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "goals_owner_update" ON public.study_goals;
CREATE POLICY "goals_owner_update" ON public.study_goals
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "goals_owner_delete" ON public.study_goals;
CREATE POLICY "goals_owner_delete" ON public.study_goals
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Leaderboard view: aggregates resources by contributor.
-- security_invoker so RLS on resources is respected (resources is public-readable here).
CREATE OR REPLACE VIEW public.contributor_leaderboard
WITH (security_invoker = true) AS
SELECT
  contributor AS name,
  contributor_initials AS initials,
  COUNT(*) AS upload_count,
  COUNT(DISTINCT created_at::date) AS distinct_days,
  COUNT(DISTINCT created_at::date) FILTER (WHERE created_at >= date_trunc('day', now()) - interval '7 days') AS week_days
FROM public.resources
GROUP BY contributor, contributor_initials;

GRANT SELECT ON public.contributor_leaderboard TO anon, authenticated;

CREATE INDEX IF NOT EXISTS resource_ratings_resource_idx ON public.resource_ratings (resource_id);
CREATE INDEX IF NOT EXISTS resource_reviews_resource_idx ON public.resource_reviews (resource_id);
CREATE INDEX IF NOT EXISTS resource_requests_created_idx ON public.resource_requests (created_at DESC);
CREATE INDEX IF NOT EXISTS resource_requests_branch_sem_idx ON public.resource_requests (branch, semester);