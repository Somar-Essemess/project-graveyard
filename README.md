# Project Graveyard

A playful public cemetery for abandoned GitHub side projects, built with React, TypeScript, Next.js, and Supabase.

## Supabase setup

1. Create a Supabase project manually.
2. Open the Supabase SQL Editor and run the files in `supabase/migrations/` in filename order. The first migration creates the table, validation constraints, demo graves, RLS, and public read/insert policies. The second safely renames `github_url` to the optional `repository_url` field without replacing the table or its data.
3. In Supabase, open **Project Settings → API** and copy the Project URL and anon/publishable key. Never use a service-role key in the browser.
4. Copy `.env.example` to `.env` and replace the placeholders:

   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   ```

5. Install dependencies and run the app:

   ```bash
   npm install
   npm run dev
   ```

## Checks

```bash
npm run typecheck
npm run build
```

Graves are shared through Supabase. `plot_id` is unique, so if two visitors choose the same plot, only the first insert succeeds and the second visitor is asked to choose another plot.

For an existing database that already has the original graves table, run only `supabase/migrations/202608240002_make_repository_optional.sql` in the Supabase SQL Editor.

## Vercel deployment

Import the GitHub repository into Vercel with these settings:

- Framework preset: **Next.js**
- Build command: `npm run build`
- Output directory: leave blank (Vercel uses `.next` automatically)
- Root directory: repository root (`.`)

Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the Vercel project's environment variables before deploying.

## Burial certificate email

To enable optional post-burial certificate emails, add `LETTERMINT_PROJECT_TOKEN` to `.env` locally and to the Vercel project's server-side environment variables. The token must not use a `NEXT_PUBLIC_` or `VITE_` prefix. The browser sends only the recipient address and newly created grave ID to the app's API route; email addresses are not stored in Supabase.
