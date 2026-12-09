# Crystal People Lite

A small internal tool prototype for monthly employee check-ins. It uses the Next.js App Router, Supabase, and Gemini, with demo role selection instead of real authentication.

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the Supabase project URL, Supabase publishable key, and Gemini API key. Keep `.env.local` private; it is ignored by Git.
3. In the Supabase SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql). It creates the two tables, demo policies, and the 20 employee records used by the prototype.
4. Start the app with `npm run dev` and open <http://localhost:3000>.

The employee dropdown and manager sign-in are demos, not authentication. Supabase policies are intentionally permissive so this prototype can write data using the publishable key. Do not use this setup for a real team or production data. Before sharing externally, add real authentication and per-user row-level security, and review the handling of employee feedback.

## Routes

- `/` — choose the manager demo or an employee profile
- `/manager` — team status, monthly review form, and Gemini review coach
- `/employee/[id]` — review timeline and Gemini three-month reflection
- `/api/ai` — server-side Gemini route; the API key is never exposed to browser code

Gemini can be changed without code edits by setting `GEMINI_MODEL`. The default is `gemini-3.5-flash-lite`.
