/*
# Contributor points function for Review Queue approvals

1. New Functions
- `increment_contributor_points(uploader uuid)`: SECURITY DEFINER, adds 1 to
  `profiles.contributor_points` for the given user. Called by the admin panel
  when a moderator/admin approves an uploaded resource, satisfying the
  "approving a resource adds a point to the uploader's contributor count"
  requirement. The updater (staff) may not be the uploader and RLS would block
  a cross-user update, hence the SECURITY DEFINER function.

2. Security
- EXECUTE granted to authenticated only; revoked from PUBLIC and anon.
- Only increments; no reads exposed.

3. Important Notes
- Idempotent re-apply safe (CREATE OR REPLACE + conditional grants/revokes).
*/

CREATE OR REPLACE FUNCTION public.increment_contributor_points(uploader uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.profiles
  SET contributor_points = contributor_points + 1
  WHERE id = uploader;
$$;

REVOKE EXECUTE ON FUNCTION public.increment_contributor_points(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.increment_contributor_points(uuid) TO authenticated;
