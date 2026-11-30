# Spill 3.0 — React + Supabase

A responsive React/Vite foundation for Spill, using the existing Supabase project and its existing wall RPCs. The interface includes Home, Trending, Campus, Activity, Profile, anonymous post composer, theme toggle, university selector and username/password screens.

## Requirements
- Node.js 20+
- Existing Supabase project
- Existing `get_wall`, `create_post`, `like_post` RPCs and `wall-images` storage bucket

## Run locally
1. Extract this folder.
2. Copy `.env.example` to `.env`.
3. Add the existing Supabase project URL and anon key.
4. Run `npm install`.
5. Run `npm run dev`.
6. For production run `npm run build`; upload the generated `dist` folder to Netlify.

## Username/password authentication
Supabase Auth's standard password flow expects an email or phone identifier. This project uses a Supabase Edge Function to translate a username into a private, deterministic internal email alias. The alias is never displayed to users. Passwords are still stored/verified by Supabase Auth; this app does not store plaintext passwords.

Before enabling accounts:
1. Run `supabase/username-auth-setup.sql` in Supabase SQL Editor.
2. Deploy `supabase/functions/username-auth/index.ts` as the `username-auth` Edge Function.
3. Set Edge Function secrets: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and a long random `USERNAME_AUTH_SECRET`.
4. Deploy the frontend with the same Supabase URL and anon key in its build environment.
5. Test signup, duplicate usernames, login, logout and session persistence.

## Important security and functionality notes
- Do not expose the Supabase service-role key in `.env` or frontend code.
- The Edge Function is a starter implementation. Add rate limiting / abuse controls at the edge before public launch.
- Username-only accounts have no email-based password recovery. A secure recovery process (recovery codes or a separately stored recovery method) must be designed before relying on accounts for important data.
- The existing wall RPCs were retained. The current `create_post` function must be reviewed and updated to associate each new post with `auth.uid()` while continuing to return anonymous public identities. Do not assume the old RPC already enforces this.
- Some modules (comments, replies, fully live notifications, polls, marketplace, event management, ad campaign analytics) are UI/roadmap surfaces, not yet backed by new database workflows in this starter.
- Existing ad enquiry flow needs to be wired into this React version and tested against the already-installed advertising table before production.
- No existing database tables are dropped or replaced by this setup.

## Existing admin page
The prior `admin.html` and Netlify `/admin` redirect are included for continuity. This is the legacy admin interface, not a redesigned React admin dashboard. Verify its server-side admin RPC authorization before exposing it publicly.
