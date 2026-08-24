# Project Graveyard

A playful public cemetery for abandoned GitHub side projects, built with React, TypeScript, Next.js, and Supabase.

## Supabase setup

1. Create a Supabase project manually.
2. Open the Supabase SQL Editor and run `supabase/migrations/202608240001_create_graves.sql`. This creates the table, validation constraints, demo graves, RLS, and the public read/insert policies.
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

## Vercel deployment

Import the GitHub repository into Vercel with these settings:

- Framework preset: **Next.js**
- Build command: `npm run build`
- Output directory: leave blank (Vercel uses `.next` automatically)
- Root directory: repository root (`.`)

Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the Vercel project's environment variables before deploying.
