# Project memory

## Product intent & audience

- Web app requiring user authentication (login + signup).
- Uses Supabase as backend for auth and database (profiles/user table).

## Brand personality & voice

- Production-quality, polished UI; user values "beautiful, not cookie cutter" designs (per `.bolt/prompt`).
- Error messaging should be honest, specific, and user-friendly — no vague "could not create account" messages.

## Visual design & UX direction

- Login and signup pages are full-featured, production-grade forms.
- Account display name shown in a header/account tile after sign-in.
- Error states should communicate root cause clearly (e.g. "email already registered", "check your inbox", "database not connected").
- Success state: user lands in the app signed in after account creation.

## Decisions, constraints & rationale

- Auth backend: Supabase (connection via environment variables baked at build time).
- Profile auto-creation: Supabase database trigger creates a profile row on signup — trigger was already in place and working.
- **Root cause of broken auth (resolved):** The built site was packaged *without* Supabase connection credentials, so all signup/login requests died silently. The form code and database were never the problem — the env vars were empty/missing at build time.
- Fix approach: ensure Supabase credentials are reliably injected at build time; add a permanent fallback so this can't silently break; add a visible safeguard message when connection is missing.
- Handle Supabase email-confirmation flow: detect "email not confirmed" on login and show clear next-step messaging after signup.
- DB confirmed empty during diagnosis — no prior signup attempt had ever reached the server.

## Open questions & assumptions

- Whether Supabase requires email confirmation for new signups (needs handling either way).
- Exact table/schema names for user profiles beyond what the trigger references.
- Whether the previous failed attempts showed an on-screen error or silently did nothing (asked user; awaiting answer).
- Auth flow after signup: assumed auto sign-in into app; may need adjustment if email confirmation is enforced.