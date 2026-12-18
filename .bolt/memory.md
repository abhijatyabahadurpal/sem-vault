# Project memory

## Product intent & audience

- Web app requiring user authentication (login + signup) with a Supabase backend (auth + database).
- Includes a substantial content/management layer: roles (admin/moderator/user), review system, branches/subjects, exam calendar, reports, audit log — DB tables and security rules all in place.
- Has an admin panel: Dashboard and Review Queue screens exist; remaining screens (Branches & Subjects, Exam Calendar, Users & Roles, Activity Log), the `/admin` route wiring, calendar subscription feeds, and public-site reads from new tables are still to be built.

## Brand personality & voice

- Production-quality, polished UI; user values "beautiful, not cookie cutter" designs (per `.bolt/prompt`).
- Error messaging should be honest, specific, and user-friendly — no vague "could not create account" messages.

## Visual design & UX direction

- Login and signup pages are full-featured, production-grade forms.
- Account display name shown in a header/account tile after sign-in.
- Error states should communicate root cause clearly (e.g. "email already registered", "check your inbox", "database not connected").
- Success state: user lands in the app signed in after account creation.
- Admin panel access pattern: `/admin` route; "Admin" link appears in navbar only for admins/moderators; unauthorized users are redirected home with a "Not authorized" message.

## Decisions, constraints & rationale

- Auth backend: Supabase (connection via environment variables baked at build time).
- Profile auto-creation: Supabase database trigger creates a profile row on signup — trigger in place and working.
- **Root cause of broken auth (resolved):** built site was packaged without Supabase credentials, so signup/login died silently. Form code and DB were never the problem — env vars were empty at build time.
- Fix approach: reliably inject Supabase credentials at build time; add a permanent fallback + visible safeguard message when the connection is missing.
- Handle Supabase email-confirmation flow: detect "email not confirmed" on login and show clear next-step messaging after signup.
- DB confirmed empty during diagnosis — no prior signup attempt ever reached the server.
- First admin must be promoted via SQL in Supabase dashboard (`UPDATE public.profiles SET role = 'admin' ...`); self-service role elevation is blocked by security rules by design.

## Open questions & assumptions

- Whether Supabase requires email confirmation for new signups (needs handling either way).
- Exact table/schema names for user profiles beyond what the trigger references.
- Whether the previous failed signup attempts showed an on-screen error or silently did nothing (asked user; awaiting answer).
- Auth flow after signup: assumed auto sign-in; may need adjustment if email confirmation is enforced.
- Whether user wants the remaining admin screens and `/admin` wiring finished next (offered; awaiting confirmation).