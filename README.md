# Aura Care (Shamcare)

Aura Care (internally named Shamcare) is a comprehensive, modern student wellbeing and counseling support application designed to provide a confidential, secure, and serene space for student mental health tracking, screeners, and professional care.

Built with a state-of-the-art full-stack TypeScript framework, Aura Care leverages **TanStack Start**, **React**, and **Supabase** for user authentication, database management, and row-level security.

---

## 🌟 Key Features & Role-Based Workflows

Aura Care implements a strict role-based access control system supporting three user roles: **Students**, **Counselors**, and **Administrators**.

### 1. Student Portal
Designed as a soft-minimal, warm space for daily reflection and care access:
*   **Daily Mood Check-ins:** Log feelings with note-taking. View 14-day and 30-day interactive reflection charts (powered by Recharts).
*   **Self-Assessments:** A short educational screener (based on GAD-2 / PHQ-2) to measure anxiety and depression severity, offering recommendations based on results.
*   **Session Bookings:** Request sessions with specific campus counselors and view appointment calendars with real-time status updates (Requested, Confirmed, Cancelled, Completed).
*   **Care Feedback:** Submit confidential post-session ratings (1–5 stars) and comments to the care team.
*   **Resource Hub:** Instantly access emergency hotlines (e.g., 24/7 Crisis Lifeline 988) and campus-curated articles/guides.

### 2. Counselor Portal
An optimized dashboard for campus therapists and counseling staff:
*   **Student Rosters:** View students who have booked appointments.
*   **Confidential Session Notes:** Author and save session notes. Fully protected by database policies so that students cannot view them.
*   **Session Management:** Confirm incoming session requests, cancel appointments, or mark completed sessions.
*   **Calendar View:** A structured view of upcoming student counseling hours.

### 3. Administrator Dashboard
A platform overview focused on user management and anonymized care metrics:
*   **Anonymized Analytics:** Visual statistics showing system-wide mood check-ins (last 14 days) and wellbeing assessment severity distributions.
*   **User Role Management:** Dynamically change roles (Student, Counselor, Admin) for any registered user.
*   **Counselor Provisioning:** Create counselor accounts directly with automated temporary password generation and email-based onboarding.

---

## 🛠️ Technology Stack

*   **Framework:** [TanStack Start](https://tanstack.com/router/latest/docs/start/overview) (Full-stack React routing & SSR framework)
*   **Frontend UI:** React 19, Tailwind CSS v4, Lucide Icons, Radix UI Primitives, and Recharts
*   **Database & Auth:** [Supabase](https://supabase.com) (PostgreSQL, Row Level Security, Custom Database Functions & Triggers)
*   **State Management & Fetching:** TanStack React Query v5
*   **Development Tools:** Vite, ESLint, Prettier, Bun/npm

---

## 📂 Project Structure

```text
├── .agents/               # Workspace agent instructions and skills
├── supabase/
│   ├── config.toml        # Supabase CLI project configurations
│   └── migrations/        # SQL migration files defining schemas, triggers, and RLS policies
└── src/
    ├── components/
    │   ├── ui/            # Reusable Radix + Tailwind CSS custom UI primitives
    │   └── app-shell.tsx  # Main layout wrapper containing the navigation menu & auth details
    ├── hooks/             # Custom client React hooks
    ├── integrations/
    │   └── supabase/      # Client & server initialization files and TypeScript schemas
    ├── lib/
    │   ├── admin-ops.ts   # Secure server functions for administrative actions (e.g. promoting roles)
    │   ├── use-auth.ts    # React hooks for session retrieval, profiles, and user roles
    │   └── utils.ts       # Tailwind CSS style merging and UI helpers
    ├── routes/
    │   ├── _authenticated/# Protected routes (Dashboard, Appointments, Assessment, Portal, Admin)
    │   ├── auth.tsx       # Auth route handling Sign-In, Sign-Up, and password recovery
    │   ├── index.tsx      # Calm marketing landing page
    │   └── __root.tsx     # TanStack Router root route & layout config
    ├── server.ts          # Server-side entrypoint for SSR/rendering error handling
    ├── start.ts           # App startup config & middleware registers
    └── styles.css         # Aura Care custom theme tokens (colors, animations, fonts)
```

---

## 🔒 Security & Database Design

The database schema and access controls are defined within the `supabase/migrations/` directory:
*   **Row Level Security (RLS):** All tables (`profiles`, `user_roles`, `mood_entries`, `assessments`, `appointments`, `session_notes`, `feedback`, `resources`) enforce strict policies:
    *   *Profiles:* Users can view/update their own profile. Counselors/admins can view student profiles.
    *   *Session Notes:* Only the authoring counselor can select, insert, or update a note. Students have zero read access to these notes.
    *   *Aggregate Data:* Admins can read anonymized mood check-in counts and assessment severity levels for charts, but cannot trace them to individual student tables.
*   **Automated Signup Trigger:** A PostgreSQL trigger (`on_auth_user_created`) fires `handle_new_user()` on sign-up to automatically insert profile records and assign the default `'student'` role.
*   **Server Actions:** Sensitive commands (like provisioning new counselor accounts or altering database roles) are handled via TanStack Start **Server Functions** in `src/lib/admin-ops.ts`, which run on the server using a high-privilege `supabaseAdmin` client after validating admin claims.

---

## 🚀 Local Development

### Prerequisites
*   Node.js (v18+ recommended) or Bun
*   A Supabase project (local CLI setup or cloud instance)

### 1. Configuration
Create a `.env` file in the root directory and add your Supabase credentials:
```env
SUPABASE_URL="your-supabase-url"
SUPABASE_PUBLISHABLE_KEY="your-anon-or-publishable-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
```

### 2. Install dependencies
```bash
npm install
# or using Bun
bun install
```

### 3. Run the development server
```bash
npm run dev
# or
bun dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

### 4. Build and Preview
```bash
npm run build
npm run preview
```

