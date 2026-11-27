# QueueDoc — Real-time Doctor Queue (Pilot)

> **Stop Making Patients Wait.** Patients join the clinic's queue from their phone,
> get a digital token, and watch their position live — arriving only when it's
> almost their turn. "Uber's live trip tracking, but for a doctor's waiting room."

Single-clinic pilot for **Indore Family Clinic / Dr. Meera Sharma** (placeholder
names — editable from the staff dashboard settings).

## Setup in 5 minutes

1. **Create a free Supabase project** at https://supabase.com → New project.
2. **Run the migration**: open your project → SQL Editor → paste the contents of
   [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) → Run.
   This creates all tables, RPC functions, RLS policies, realtime channels and
   seeds the demo clinic.
3. **Copy your keys**: Project Settings → API →
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public` / `publishable` key → `VITE_SUPABASE_PUBLISHABLE_KEY`
     (`VITE_SUPABASE_ANON_KEY` is also supported as a fallback)
4. Create `.env.local` from the template:
   ```bash
   copy .env.example .env.local
   ```
   Then paste your two Supabase keys into `.env.local`.
5. Install and run:
   ```bash
   npm install
   npm run dev
   ```
6. Open **http://localhost:5173**

> Deploying to Vercel? `.env.local` is local-only and gitignored. Add the same
> `VITE_*` variables in **Vercel → Project Settings → Environment Variables**,
> then redeploy so Vite embeds them into the build.

## Demo script — pitching a doctor

Open **two browser windows side by side** (or one on phone + one on laptop).

**1. Patient window** → `http://localhost:5173/clinic/indore-family-clinic`
- Shows live queue status: "Not started".

**2. Staff window** → `http://localhost:5173/staff`
- Enter PIN **1234** (configurable via `VITE_STAFF_PIN`).
- Click **Start Queue** → the patient window flips to "Active" live, no refresh.

**3. Patient joins** (patient window)
- Click **Join Queue**, enter name/phone → gets **Token #1**, est. wait, patients ahead.

**4. Doctor works the queue** (staff window)
- **Call** → patient window updates to CALLED.
- **Start Consultation** → CONSULTING.
- **Complete Consultation** → token #1 completed, next patient becomes current.
- Patient's "ahead of you" and "est. wait" numbers tick down automatically.

**5. Extras to show**
- Add a **walk-in** from the staff dashboard.
- **Pause/Resume** the queue — patients see the paused notice instantly.
- Open the **settings** gear → change average consultation time (default 5 min)
  → all estimates recalculate live.
- Scan the **QR code** on the clinic page → opens the join page (this QR points at
  `VITE_APP_URL`, a **placeholder** until the app is deployed).

## Configuration

| Env var | Default | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | — | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | — | Supabase publishable key (preferred) |
| `VITE_SUPABASE_ANON_KEY` | — | Supabase anon key (fallback when publishable key is unset) |
| `VITE_STAFF_PIN` | `1234` | Staff dashboard PIN |
| `VITE_APP_URL` | `https://queuedoc.example.com` | QR destination — **placeholder, replace before printing** |
| `VITE_CLINIC_SLUG` | `indore-family-clinic` | Demo clinic slug |

## Pilot notes & limitations

- **No mock data.** Everything runs against real Supabase rows; the seed only
  creates the clinic, doctor and today's queue (empty).
- **Realtime** uses Supabase Realtime (WebSockets) on `queue_entries`, `queues`
  and `clinics` — patient and staff pages update instantly.
- **Staff PIN is app-level only** (client-side check against `VITE_STAFF_PIN`).
  RPCs are NOT server-side PIN-guarded — fine for a demo, must move to
  Supabase Auth + server-enforced checks before production.
- **RLS policies are pilot-only** (anonymous read on queue entries/users).
  Marked `PRODUCTION TODO` in the migration — replace with per-user policies
  when patient/doctor auth ships.
- **Clinic local date** is fixed to `Asia/Kolkata` (see `clinic_local_date()`).
- **Out of scope for the pilot**: OTP/patient auth, appointments UI, admin
  dashboard, notifications service, payments, multi-clinic UI.

## Scripts

```bash
npm run dev        # dev server
npm run build      # typecheck + production build
npm run preview    # serve the production build
```

## Structure

```
supabase/migrations/0001_init.sql   # full backend: schema, RPCs, RLS, seed
src/pages/                          # landing, clinic, join, token, staff
src/hooks/use-clinic-data.ts        # fetch + realtime subscriptions
src/lib/                            # supabase client, queue math, types
src/components/                     # UI kit + live queue panel
```