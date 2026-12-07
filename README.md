# CivicPulse

**Your Voice. Your City. Your Change.**

CivicPulse is a full-stack civic engagement MVP that connects residents with municipal
departments. Citizens report public infrastructure problems with photos and locations, support
each other's reports, and follow an audited status trail until the work is done. Administrators
verify and route complaints; department staff update progress and upload resolution evidence.

> This is an academic demonstration project. It is not affiliated with any municipal body, and the
> seeded reports shipped in `supabase/seed.sql` are labelled **Demo data** everywhere in the UI.

---

## Stack

| Layer | Technology |
| --- | --- |
| UI | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS, Lucide icons |
| Routing | React Router 6 |
| Forms | React Hook Form + Zod |
| Charts | Recharts |
| Backend | Supabase (PostgreSQL, Auth, Storage) with Row Level Security |

---

## 1. Quick start

```bash
npm install
cp .env.example .env      # then paste your Supabase values
npm run dev
```

Open the printed local URL (http://127.0.0.1:5173).

### Connect Supabase

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. **Project Settings → API**: copy the **Project URL** and the **anon public** key into `.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-key
   ```
3. Open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql) and
   run it. It creates the seven tables, indexes, triggers, the `issue-images` storage bucket and
   every RLS policy. It is idempotent, so re-running is safe.
4. Restart `npm run dev` so Vite reloads the environment variables.
5. In **Authentication → URL Configuration**, set the Site URL to `http://127.0.0.1:5173` and add
   `http://127.0.0.1:5173/reset-password` (plus your deployed URL) to the redirect allow list, so
   the password reset email returns to the app.

Until the two variables exist the app deliberately runs in **configuration mode**: public marketing
pages still render, data sections show a setup notice, and protected routes redirect to
`/setup`. No write is ever faked.

> The `anon` key is a public browser credential. Security comes from RLS. **Never** put the
> `service_role` key in a `VITE_` variable or anywhere in this frontend.

---

## 2. Accounts, roles and the demo administrator

| Role | Can do |
| --- | --- |
| `citizen` | Report issues, upload photos, edit their own open reports, support reports, comment, track status |
| `staff` | Everything a citizen can do, plus update assigned work orders (in progress / resolved), add progress remarks and upload resolution evidence — only for their own department |
| `admin` | Everything above, plus verify, assign departments, change any status, and see city-wide analytics |
| `super_admin` | Everything an admin can do, plus the exclusive Super Admin console (`/super-admin`): every registered account, the role audit trail and the owner record. Exactly one account can hold it |

Registration always creates a **citizen** profile via a database trigger; roles cannot be
self-assigned from the browser.

### The exclusive super admin

The super admin role is not part of registration. It is granted to one Supabase Auth UUID by a
protected database function that only the SQL editor (or the service role) may call:

1. Run [`supabase/migrations/2026-12-05-super-admin.sql`](supabase/migrations/2026-12-05-super-admin.sql)
   once. It adds `super_admin` to the role constraint, creates `platform_owner` (a single-row table)
   and `role_audit_log`, hardens the profile trigger and re-creates the workflow RPCs. Existing
   citizens, staff and admins are untouched.
2. Register your own account in the app. Then copy your UUID from **Profile → Account ID** (or run
   `select id, email, role from public.profiles order by created_at;`).
3. Grant the role:
   ```sql
   select public.grant_super_admin(
     (select id from public.profiles where email = 'you@example.com'),
     'primary owner'
   );
   ```
4. Sign in again (or refresh) and open `/super-admin`.

Why it stays exclusive:

* `platform_owner` has a boolean primary key fixed to `true`, so it can only ever hold one row, and
  the browser has no insert/update/delete privilege or policy on it.
* `public.is_super_admin()` is true only when the caller's profile says `super_admin` **and** the
  owner row names that same account.
* The profile trigger rejects every client-side change to the `super_admin` role (`42501`), even
  from an admin, and the role change is written to `role_audit_log`.
* `public.super_admin_overview()` re-checks the role in the database and raises `42501` for anyone
  else — so hitting `/super-admin` directly, or calling the REST RPC with another account's token,
  returns an error rather than data.
* `grant_super_admin(uuid)` and `revoke_super_admin()` are revoked from `anon` and `authenticated`.

[`supabase/verify-super-admin.sql`](supabase/verify-super-admin.sql) holds the read-only and
negative checks (citizen cannot self-promote, admin cannot grant super admin, direct RPC refused).

### Promote your demo administrator

1. Register two accounts in the app — one resident, one "officer".
2. In **SQL Editor** run:
   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'your-admin-email@example.com';
   ```
3. (Optional) create a department staff account:
   ```sql
   update public.profiles
   set role = 'staff',
       department_id = (select id from public.departments where name = 'Sanitation')
   where email = 'your-staff-email@example.com';
   ```

There is no hardcoded admin password anywhere in the codebase.

### Sample / demonstration data

After signing up at least one account:

1. Run [`supabase/seed.sql`](supabase/seed.sql). It adds eight departments, nine realistic civic
   reports across roads, garbage, water, streetlights, drainage, sanitation, traffic and parks,
   plus status history, comments, votes and notifications.
2. Every seeded report has `is_demo = true` and renders a **Demo data** badge on cards and detail
   pages, so demonstration content can never be mistaken for a real complaint.
3. Seeded reports are attached to the first registered profile.

---

## 3. Page map

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Landing page: hero, live stats, workflow, categories, recent reports, impact, sample testimonials |
| `/community` | Public | Searchable, filterable, paginated community feed |
| `/issues/:id` | Public | Full report, photo, support button, comments, status timeline, official updates |
| `/setup` | Public | Supabase configuration guide with copyable snippets |
| `/about`, `/contact`, `/privacy`, `/terms` | Public | Informational pages |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Public | Supabase Auth flows |
| `/dashboard` | Signed in | Citizen stats, filtered own reports, recent activity, notifications |
| `/report` | Signed in | Validated reporting form with photo upload and geolocation |
| `/notifications` | Signed in | Inbox with mark-read / mark-all-read |
| `/profile` | Signed in | Display name, password reset, reporting history |
| `/admin` | `admin`, `staff` | City-wide stats, category chart, department workload, complaint table, citizen feedback |
| `/admin/analytics` | `admin`, `staff` | Monthly trend, status donut, category and location breakdowns, department performance |

---

## 4. Database model

```
departments ──┐
              ├──< profiles (id → auth.users.id)
              │        └──< issues (reported_by)
              └──< issues (assigned_department)
                       ├──< comments
                       ├──< votes            (unique per issue + user)
                       ├──< status_history
                       └──< notifications
```

Extra columns beyond the core brief:

- `issues.is_demo` — separates seeded demonstration reports from genuine submissions.
- `issues.reporter_name`, `comments.author_name`, `status_history.updated_by_name` — shortened
  copies of names so public pages never need to expose the `profiles` table.
- `issues.resolution_image_url`, `issues.resolved_at` — completion evidence and closure time.
- `profiles.department_id` — links department staff to the work orders they may update.

Indexes cover status, category, creation date, reporter and department, plus composite
`(status, created_at)` and `(issue_id, created_at)` for feeds and timelines.

---

## 5. Security model

- RLS enabled on **every** table. The browser only ever holds the public anon key.
- `profiles`: a user can read and update only their own row; admins can read all. A trigger blocks
  role and department changes by non-admins, so a citizen cannot promote themselves.
- `issues`: world-readable (they are civic records), inserted only with `reported_by = auth.uid()`
  and `status = 'reported'`. A trigger blocks citizens from touching status, department, resolution
  or reference fields even if they forge an update payload.
- Status changes run through `update_issue_status` / `assign_issue`, `SECURITY DEFINER` functions
  that re-check the caller's role, department and target status inside PostgreSQL, then append to
  `status_history` and notify the reporter.
- `votes` has `unique (issue_id, user_id)`; the client also handles duplicate-key errors, so double
  voting is impossible.
- Storage bucket `issue-images` is public-read with a 5 MB limit and JPEG/PNG/WebP only. Uploads are
  written under `<auth.uid()>/...` and storage policies reject writes to anyone else's folder.
- Reporter names are shortened at insert time (`Ananya Sharma` → `Ananya S.`); emails are only
  visible to the owner and administrators.
- Auth is handled by Supabase; passwords never pass through application code.

---

## 6. Project structure

```
src/
  components/
    layout/      Navbar, Footer, PublicLayout, DashboardLayout, RequireAuth, AuthShell
    issues/      IssueCard, StatusTimeline, OfficerActions
    ui/          Button, Form controls, Primitives, Modal/ConfirmDialog
    SetupNotice.tsx, Logo.tsx
  context/       AuthContext (session + profile + role), ToastProvider
  hooks/         useUnreadNotifications
  lib/           supabase client, typed API layer, analytics maths, constants, utils
  pages/         Home, CommunityIssues, IssueDetails, ReportIssue, CitizenDashboard,
                 AdminDashboard, Analytics, Notifications, Profile, auth pages, Setup, Info, NotFound
supabase/
  schema.sql     tables, indexes, triggers, RPCs, RLS, storage policies
  seed.sql       optional demonstration data (clearly flagged)
```

---

## 7. Verification notes

Run the checks locally:

```bash
npm run typecheck   # TypeScript, no errors expected
npm run build       # production bundle
npm run dev         # http://127.0.0.1:5173
```

With Supabase connected, the intended end-to-end flow is:

1. Register → confirm email (if enabled) → sign in.
2. Report an issue with a photo → see the reference number and detail page.
3. Second account: support the report, comment on it.
4. Admin: verify → assign department → in progress → resolved, watching the timeline and the
   reporter's notifications update after each step.
5. Staff of the assigned department: only sees and updates their own department's work orders.
6. Toggle an issue to resolved and confirm the reporter's notification, resolution rate and charts
   change.

Anything that cannot run without credentials (real auth, uploads, RLS behaviour) must be verified
against your own Supabase project; the repository intentionally does not ship shared keys.
