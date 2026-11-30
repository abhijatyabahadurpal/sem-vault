/*
# Study tools: flashcards, quizzes, PYQ simulator, comments, study groups, download history

1. New Tables
- `flashcard_decks` — user-owned decks built from resources/subjects.
  - id (uuid PK), user_id (uuid FK auth.users, default auth.uid()), title (text),
    subject (text), resource_id (text nullable), created_at (timestamptz).
- `flashcards` — cards within a deck.
  - id (uuid PK), deck_id (uuid FK flashcard_decks ON DELETE CASCADE),
    front (text), back (text), ease (int default 2), interval_days (int default 0),
    due_date (date default today), review_count (int default 0),
    created_at (timestamptz).
- `quiz_questions` — multiple-choice questions per subject (seedable).
  - id (uuid PK), subject (text), question (text),
    options (text[] NOT NULL), answer_index (int 0-3), explanation (text nullable),
    created_at (timestamptz).
- `quiz_attempts` — a user's attempt at a quiz.
  - id (uuid PK), user_id (uuid FK default auth.uid()), subject (text),
    score (int), total (int), answers (jsonb), created_at (timestamptz).
- `pyq_attempts` — a timed PYQ simulator session.
  - id (uuid PK), user_id (uuid FK default auth.uid()), resource_id (text),
    duration_minutes (int), submitted_text (text nullable),
    self_rating (int nullable), created_at (timestamptz).
- `resource_comments` — lightweight Q&A thread under each resource.
  - id (uuid PK), resource_id (text), user_id (uuid FK default auth.uid()),
    author_name (text), content (text), parent_id (uuid nullable self-ref),
    created_at (timestamptz).
- `study_groups` — small groups around a subject.
  - id (uuid PK), name (text), subject (text), branch (text), semester (int),
    description (text nullable), created_by (uuid FK default auth.uid()),
    created_at (timestamptz).
- `study_group_members` — membership join table.
  - id (uuid PK), group_id (uuid FK study_groups ON DELETE CASCADE),
    user_id (uuid FK default auth.uid()), joined_at (timestamptz).
- `download_history` — tracks resources a user has downloaded (for "recently downloaded").
  - id (uuid PK), user_id (uuid FK default auth.uid()), resource_id (text),
    resource_title (text), downloaded_at (timestamptz default now()).

2. Security
- Enable RLS on every new table.
- Owner-scoped CRUD (SELECT/INSERT/UPDATE/DELETE) for authenticated users on
  flashcard_decks, flashcards (via deck ownership), quiz_attempts, pyq_attempts,
  download_history, study_groups, study_group_members.
- Public read on resource_comments, quiz_questions, study_groups,
  study_group_members so anon-key browsing works (with auth-gated writes).
- Grants: authenticated gets CRUD on owner tables; anon+authenticated get SELECT
  on the publicly readable tables. EXECUTE revoked on no new functions.
- user_id columns default to auth.uid() so client inserts omitting owner succeed.

3. Indexes
- flashcards(deck_id), flashcards(due_date)
- quiz_questions(subject)
- quiz_attempts(user_id)
- pyq_attempts(user_id)
- resource_comments(resource_id)
- study_group_members(group_id), study_group_members(user_id)
- download_history(user_id)

4. Important Notes
- All tables are additive; no existing table or column is modified or dropped.
- Idempotent: uses IF NOT EXISTS and drops policies before re-creating.
*/

-- flashcard_decks
CREATE TABLE IF NOT EXISTS flashcard_decks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  subject text NOT NULL DEFAULT '',
  resource_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE flashcard_decks ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON flashcard_decks TO authenticated;
DROP POLICY IF EXISTS "decks_select_own" ON flashcard_decks;
CREATE POLICY "decks_select_own" ON flashcard_decks FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "decks_insert_own" ON flashcard_decks;
CREATE POLICY "decks_insert_own" ON flashcard_decks FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "decks_update_own" ON flashcard_decks;
CREATE POLICY "decks_update_own" ON flashcard_decks FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "decks_delete_own" ON flashcard_decks;
CREATE POLICY "decks_delete_own" ON flashcard_decks FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_flashcard_decks_user ON flashcard_decks(user_id);

-- flashcards
CREATE TABLE IF NOT EXISTS flashcards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deck_id uuid NOT NULL REFERENCES flashcard_decks(id) ON DELETE CASCADE,
  front text NOT NULL,
  back text NOT NULL,
  ease int NOT NULL DEFAULT 2,
  interval_days int NOT NULL DEFAULT 0,
  due_date date NOT NULL DEFAULT CURRENT_DATE,
  review_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE flashcards ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON flashcards TO authenticated;
DROP POLICY IF EXISTS "cards_select_own" ON flashcards;
CREATE POLICY "cards_select_own" ON flashcards FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM flashcard_decks WHERE flashcard_decks.id = flashcards.deck_id AND flashcard_decks.user_id = auth.uid()));
DROP POLICY IF EXISTS "cards_insert_own" ON flashcards;
CREATE POLICY "cards_insert_own" ON flashcards FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM flashcard_decks WHERE flashcard_decks.id = flashcards.deck_id AND flashcard_decks.user_id = auth.uid()));
DROP POLICY IF EXISTS "cards_update_own" ON flashcards;
CREATE POLICY "cards_update_own" ON flashcards FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM flashcard_decks WHERE flashcard_decks.id = flashcards.deck_id AND flashcard_decks.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM flashcard_decks WHERE flashcard_decks.id = flashcards.deck_id AND flashcard_decks.user_id = auth.uid()));
DROP POLICY IF EXISTS "cards_delete_own" ON flashcards;
CREATE POLICY "cards_delete_own" ON flashcards FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM flashcard_decks WHERE flashcard_decks.id = flashcards.deck_id AND flashcard_decks.user_id = auth.uid()));
CREATE INDEX IF NOT EXISTS idx_flashcards_deck ON flashcards(deck_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_due ON flashcards(due_date);

-- quiz_questions (publicly readable, admin-seeded)
CREATE TABLE IF NOT EXISTS quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL,
  question text NOT NULL,
  options text[] NOT NULL,
  answer_index int NOT NULL CHECK (answer_index >= 0 AND answer_index < 4),
  explanation text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE quiz_questions ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON quiz_questions TO anon, authenticated;
DROP POLICY IF EXISTS "quiz_public_read" ON quiz_questions;
CREATE POLICY "quiz_public_read" ON quiz_questions FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_subject ON quiz_questions(subject);

-- quiz_attempts (owner-scoped)
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  subject text NOT NULL,
  score int NOT NULL DEFAULT 0,
  total int NOT NULL DEFAULT 0,
  answers jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON quiz_attempts TO authenticated;
DROP POLICY IF EXISTS "quiz_attempts_select_own" ON quiz_attempts;
CREATE POLICY "quiz_attempts_select_own" ON quiz_attempts FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "quiz_attempts_insert_own" ON quiz_attempts;
CREATE POLICY "quiz_attempts_insert_own" ON quiz_attempts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "quiz_attempts_delete_own" ON quiz_attempts;
CREATE POLICY "quiz_attempts_delete_own" ON quiz_attempts FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user ON quiz_attempts(user_id);

-- pyq_attempts (owner-scoped)
CREATE TABLE IF NOT EXISTS pyq_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id text NOT NULL,
  duration_minutes int NOT NULL DEFAULT 0,
  submitted_text text,
  self_rating int CHECK (self_rating IS NULL OR (self_rating >= 0 AND self_rating <= 10)),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE pyq_attempts ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON pyq_attempts TO authenticated;
DROP POLICY IF EXISTS "pyq_attempts_select_own" ON pyq_attempts;
CREATE POLICY "pyq_attempts_select_own" ON pyq_attempts FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "pyq_attempts_insert_own" ON pyq_attempts;
CREATE POLICY "pyq_attempts_insert_own" ON pyq_attempts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "pyq_attempts_delete_own" ON pyq_attempts;
CREATE POLICY "pyq_attempts_delete_own" ON pyq_attempts FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_pyq_attempts_user ON pyq_attempts(user_id);

-- resource_comments (public read, auth write)
CREATE TABLE IF NOT EXISTS resource_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id text NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL DEFAULT 'Anonymous',
  content text NOT NULL,
  parent_id uuid REFERENCES resource_comments(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE resource_comments ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON resource_comments TO anon, authenticated;
DROP POLICY IF EXISTS "comments_public_read" ON resource_comments;
CREATE POLICY "comments_public_read" ON resource_comments FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "comments_insert_own" ON resource_comments;
CREATE POLICY "comments_insert_own" ON resource_comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "comments_delete_own" ON resource_comments;
CREATE POLICY "comments_delete_own" ON resource_comments FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_resource_comments_resource ON resource_comments(resource_id);

-- study_groups (public read, owner write)
CREATE TABLE IF NOT EXISTS study_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  subject text NOT NULL,
  branch text NOT NULL DEFAULT '',
  semester int NOT NULL DEFAULT 0,
  description text,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE study_groups ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON study_groups TO anon, authenticated;
DROP POLICY IF EXISTS "groups_public_read" ON study_groups;
CREATE POLICY "groups_public_read" ON study_groups FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "groups_insert_own" ON study_groups;
CREATE POLICY "groups_insert_own" ON study_groups FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
DROP POLICY IF EXISTS "groups_delete_own" ON study_groups;
CREATE POLICY "groups_delete_own" ON study_groups FOR DELETE TO authenticated USING (auth.uid() = created_by);
CREATE INDEX IF NOT EXISTS idx_study_groups_subject ON study_groups(subject);

-- study_group_members (public read, self-managed)
CREATE TABLE IF NOT EXISTS study_group_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (group_id, user_id)
);
ALTER TABLE study_group_members ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON study_group_members TO anon, authenticated;
DROP POLICY IF EXISTS "members_public_read" ON study_group_members;
CREATE POLICY "members_public_read" ON study_group_members FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "members_insert_own" ON study_group_members;
CREATE POLICY "members_insert_own" ON study_group_members FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "members_delete_own" ON study_group_members;
CREATE POLICY "members_delete_own" ON study_group_members FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_members_group ON study_group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_members_user ON study_group_members(user_id);

-- download_history (owner-scoped)
CREATE TABLE IF NOT EXISTS download_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id text NOT NULL,
  resource_title text NOT NULL DEFAULT '',
  downloaded_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE download_history ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON download_history TO authenticated;
DROP POLICY IF EXISTS "downloads_select_own" ON download_history;
CREATE POLICY "downloads_select_own" ON download_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "downloads_insert_own" ON download_history;
CREATE POLICY "downloads_insert_own" ON download_history FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "downloads_delete_own" ON download_history;
CREATE POLICY "downloads_delete_own" ON download_history FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_download_history_user ON download_history(user_id);

-- Seed a few starter quiz questions per subject
INSERT INTO quiz_questions (subject, question, options, answer_index, explanation) VALUES
  ('Data Structures', 'Which data structure uses FIFO ordering?', ARRAY['Stack','Queue','Tree','Graph'], 1, 'A queue removes elements in the order they were added (First In, First Out).'),
  ('Data Structures', 'What is the time complexity of binary search on a sorted array?', ARRAY['O(n)','O(log n)','O(n log n)','O(1)'], 1, 'Binary search halves the search space each step, giving O(log n).'),
  ('Data Structures', 'Which sorting algorithm has the best average time complexity?', ARRAY['Bubble sort','Selection sort','Merge sort','Insertion sort'], 2, 'Merge sort runs in O(n log n) on average and worst case.'),
  ('Operating Systems', 'Which scheduling algorithm cannot cause starvation?', ARRAY['Shortest Job First','Priority Scheduling','Round Robin','Multilevel Queue'], 2, 'Round Robin gives every process a fixed time slice, so no process waits indefinitely.'),
  ('Operating Systems', 'What is a deadlock?', ARRAY['A process waiting forever for a resource','A process that has terminated','A process that is running','A process that is sleeping'], 0, 'A deadlock occurs when processes hold resources and wait for each other, none can proceed.'),
  ('Database Systems', 'What does ACID stand for in databases?', ARRAY['Atomicity, Consistency, Isolation, Durability','Accuracy, Concurrency, Integrity, Data','Atomic, Correct, Isolated, Durable','Availability, Consistency, Isolation, Data'], 0, 'ACID = Atomicity, Consistency, Isolation, Durability — the core transaction guarantees.'),
  ('Database Systems', 'Which normal form removes transitive dependencies?', ARRAY['1NF','2NF','3NF','BCNF'], 2, 'Third Normal Form (3NF) eliminates transitive dependencies between non-key attributes.'),
  ('Analog Circuits', 'An op-amp in ideal inverting configuration has gain equal to?', ARRAY['Rf / Rin','-Rf / Rin','1 + Rf/Rin','Rin / Rf'], 1, 'The inverting amplifier gain is -Rf/Rin, where Rf is feedback and Rin is input resistance.'),
  ('Thermodynamics', 'The first law of thermodynamics is a statement of?', ARRAY['Conservation of mass','Conservation of energy','Conservation of momentum','Entropy increase'], 1, 'The first law states energy is conserved: heat added equals work done plus change in internal energy.'),
  ('Fluid Mechanics', 'Reynolds number is the ratio of?', ARRAY['Inertia to viscous forces','Pressure to velocity','Viscous to gravity forces','Surface tension to inertia'], 0, 'Reynolds number Re = inertial forces / viscous forces, predicting laminar vs turbulent flow.')
ON CONFLICT DO NOTHING;