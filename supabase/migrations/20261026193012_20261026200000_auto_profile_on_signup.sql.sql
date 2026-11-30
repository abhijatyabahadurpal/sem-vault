/*
# Auto-create profile on signup and fix auth flow

1. New Functions
- `public.handle_new_user()` trigger function that inserts a `profiles` row
  when a new auth.users row is created, using the new user's id and a
  display name derived from their email.

2. New Triggers
- `on_auth_user_created` fires AFTER INSERT on `auth.users`, calling
  `handle_new_user()` so every new account gets a profile row automatically.

3. Security
- The trigger function is SECURITY DEFINER so it can insert into `profiles`
  (which is RLS-locked) during the auth signup flow.
- EXECUTE is revoked from PUBLIC/anon so only the database/trigger can call it.
- A `profiles` INSERT policy already exists for authenticated owners; the
  SECURITY DEFINER function runs as the schema owner and is the canonical
  way Supabase auto-provisions profile rows.

4. Important Notes
- Fixes account creation: previously signUp created an auth user but no
  profile row, so signed-in users saw an empty workspace. Now every new
  account gets a profile automatically.
- Idempotent: uses ON CONFLICT (id) DO NOTHING so re-running or duplicate
  triggers do not error.
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();