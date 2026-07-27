# Aura Care (Shamcare) - University Mental Health & Counseling Support Platform

Aura Care is a comprehensive, confidential, and role-based student mental health tracking, counseling, and crisis response web platform designed for university campuses across Kenya. The application connects students, campus counselors, and university administrators in a unified ecosystem tailored for academic wellbeing, mood tracking, self-assessment screeners, appointment scheduling, and emergency crisis intervention.

---

## Languages Used in System Development

Aura Care is engineered using a robust multi-language technology stack. Each language fulfills a specific architectural layer, from database definition and backend logic to frontend user experience and deployment automation:

### 1. TypeScript (.ts, .tsx)
- **Role**: Primary application logic, server functions, route handling, state management, and component architecture.
- **Details from Scratch to Production**:
  - Used across the entire full-stack codebase (`src/`) to ensure end-to-end type safety.
  - Combines standard TypeScript logic (`.ts`) for utility functions, custom React hooks (`use-auth.ts`), and Supabase API abstractions with React JSX (`.tsx`) for building reactive UI components.
  - Powering TanStack Start **Server Functions** (`src/lib/admin-ops.ts`) to execute privileged backend RPC calls securely on the server.
  - Enables strict static type-checking (`npx tsc --noEmit`) during build verification to eliminate runtime type errors before production deployment.

### 2. Structured Query Language - SQL & PL/pgSQL
- **Role**: Relational database schema design, security enforcement, automated triggers, and query processing.
- **Details from Scratch to Production**:
  - Located under `supabase/migrations/` to version-control the database evolution from initial table definitions to final production policies.
  - Enforces **Row Level Security (RLS)** policies on all tables (`profiles`, `mood_entries`, `assessments`, `appointments`, `session_notes`, `feedback`), ensuring users only access authorized data at the database level.
  - Written in **PL/pgSQL** for stored procedures and triggers (such as `handle_new_user()` and `has_role()`) that execute directly within the PostgreSQL engine for atomic user provisioning and role verification.

### 3. Cascading Style Sheets - CSS3 (Tailwind CSS v4 Engine)
- **Role**: Visual design system, layout orchestration, typography, animations, and dark/light theme management.
- **Details from Scratch to Production**:
  - Defined in `src/styles.css` using modern CSS custom properties (variables) for theme tokens (primary colors, background accents, muted borders, HSL values).
  - Integrates **Tailwind CSS v4** utility classes within JSX components to build responsive layouts, glassmorphism overlays, custom scrollbars, micro-animations (`animate-fade-up`), and mobile navigation shells.
  - Guarantees high visual contrast, accessibility, and visual presentation across mobile and desktop viewports.

### 4. HyperText Markup Language - HTML5
- **Role**: Document structure, accessibility semantics, DOM element hierarchy, and SEO meta tags.
- **Details from Scratch to Production**:
  - Rendered dynamically via React JSX templates into semantic HTML5 structures (`<header>`, `<main>`, `<nav>`, `<aside>`, `<section>`, `<article>`, `<footer>`).
  - Manages application metadata, viewport rules for mobile devices, OpenGraph sharing properties, and accessibility attributes (`aria-*`, keyboard navigation targets, semantic headings).

### 5. JavaScript Object Notation - JSON
- **Role**: Application configuration, package manifest declarations, API data transfer, and component metadata.
- **Details from Scratch to Production**:
  - Powers `package.json` for dependency version management, project scripts (`dev`, `build`, `preview`), and environment configurations.
  - Configures compiler options in `tsconfig.json` and UI primitive mappings in `components.json`.
  - Serves as the universal data serialization format for client-server HTTP REST and Supabase WebSocket payloads.

### 6. Tom's Obvious Minimal Language - TOML
- **Role**: Runtime environment and CLI tool configuration.
- **Details from Scratch to Production**:
  - Used in `supabase/config.toml` to define local database container ports, authentication parameters, API endpoints, and storage settings.
  - Used in `bunfig.toml` to configure Bun package manager runtime behaviors and module resolution preferences.

### 7. Shell Scripting & Command Languages (PowerShell / Bash)
- **Role**: CLI workflow automation, environment setup, build pipeline execution, and deployment verification.
- **Details from Scratch to Production**:
  - Drives operational scripts for package installation, environment variable synchronization, Supabase migration applications, build bundling (`vite build`), and local preview orchestration.

---

## Core System Architecture and Role-Based Portals

Aura Care enforces strict Role-Based Access Control (RBAC) powered by Supabase Row Level Security (RLS) policies and database functions. The platform provides three specialized interfaces:

### 1. Student Portal
The student interface is designed as an accessible, calm, and private space for daily mental health management:
- **Daily Mood Check-Ins**: Log daily emotional states with notes and review 14-day and 30-day interactive trend analytics.
- **Mental Health Screeners**: Perform educational self-assessments (incorporating GAD-2 / PHQ-2 screening logic) with instant severity score feedback and care guidance.
- **Appointment Scheduling**: Browse available campus counselors, request counseling sessions, and track appointment statuses (Requested, Confirmed, Cancelled, Completed).
- **Interactive Resource Hub**: Access curated campus coping articles, exam stress strategies, grounding exercises, and direct 24/7 emergency hotline dialers (e.g. Kenya Red Cross 1199, Campus Security 0794424861).
- **Post-Session Feedback**: Submit confidential session ratings and comments to assist the counseling administration in improving care quality.

### 2. Counselor Portal
An administrative and clinical workspace for campus counselors and therapists:
- **Client Roster and Schedules**: View incoming student appointment requests, confirm session times, manage cancellations, and log completed visits.
- **Confidential Session Notes**: Draft and store clinical session notes protected by database-level security policies that prevent student visibility.
- **Student Profile Insights**: Review student contact info, emergency contacts, and past assessment histories to prepare for counseling sessions.

### 3. Administrator Dashboard
A centralized management console for university administrators:
- **Anonymized System Analytics**: Monitor campus-wide wellbeing trends, assessment severity distributions, and mood entry volume without compromising individual student privacy.
- **Role Provisioning**: Dynamically assign and update user roles (Student, Counselor, Admin).
- **Staff Onboarding**: Provision counselor credentials and manage active campus staff accounts.

---

## Responsive Layout and Mobile Optimization

Aura Care features a full-bleed, responsive design optimized for mobile phones, tablets, and desktop displays:
- **Desktop Layout**: Fixed side-navigation bar (`AppShell`) providing persistent access to core portal modules.
- **Mobile Navigation**: Sticky top header with a slide-out drawer (`Sheet`) containing all role-specific navigation links, crisis support banners, and profile controls.
- **Mobile Quick-Access Bar**: Fixed bottom navigation bar enabling one-tap access to primary portal pages on handheld devices.

---

## Technology Stack

- **Full-Stack Framework**: TanStack Start (React full-stack SSR framework with TanStack Router)
- **Frontend Library**: React 19, TypeScript, Tailwind CSS, Radix UI Primitives, Lucide Icons, Recharts
- **Database & Authentication**: Supabase (PostgreSQL, Row Level Security, Custom Triggers, Database RPCs)
- **State Management & Fetching**: TanStack React Query v5
- **Validation**: Zod schema validation
- **Build & Development Tools**: Vite, Bun / npm, ESLint, Prettier

---

## Repository Structure

```text
├── .agents/               # Custom workspace skills and instructions
├── public/                # Public visual assets, favicons, and hero banner graphics
│   ├── kenyan-students.png
│   ├── kenyan-students-continental.png
│   └── campus-counseling-ambiance.png
├── src/
│   ├── components/
│   │   ├── app-shell.tsx  # Responsive navigation shell (Desktop Sidebar + Mobile Drawer & Bottom Bar)
│   │   └── ui/            # Reusable Radix UI & Tailwind CSS components
│   ├── integrations/
│   │   └── supabase/      # Supabase client, server initialization, and TypeScript types
│   ├── lib/
│   │   ├── admin-ops.ts   # Secure server functions for administrative user management
│   │   ├── use-auth.ts    # React hooks for authentication, user profiles, and roles
│   │   └── utils.ts       # UI class merging utility helpers
│   ├── routes/
│   │   ├── _authenticated/# Protected routes (Dashboard, Assessment, Appointments, Resources, Admin, Counselor)
│   │   ├── auth.tsx       # Authentication view (Sign in, Account creation, Password recovery notice)
│   │   ├── index.tsx      # Full-bleed landing page featuring campus hero visual assets
│   │   └── __root.tsx     # TanStack Router root layout configuration
│   ├── server.ts          # Server-side rendering entry point
│   ├── start.ts           # Middleware and router initialization
│   └── styles.css         # Custom CSS tokens and animations
└── supabase/
    └── migrations/        # SQL schema definitions, database triggers, RLS policies, and RPC functions
```

---

## Database Architecture and Security Standards

### 1. Row Level Security (RLS)
Security policies strictly govern data access at the database level:
- **Profiles**: Users can read and update their own profiles. Counselors and administrators have read access to student profiles for appointment coordination.
- **Session Notes**: Restricted exclusively to the authoring counselor. Students cannot read session notes under any condition.
- **Anonymized Metrics**: Administrators access system analytics via aggregate queries that exclude personal identifiers.

### 2. Automated User Provisioning Trigger
A PostgreSQL trigger (`on_auth_user_created`) automatically executes on user signup to populate the `profiles` table and assign the default `'student'` role in `user_roles`.

### 3. Password and Credential Safety
- In compliance with data protection standards (CWE-532 and OWASP guidelines), plain-text passwords are never logged, stored in cleartext, or displayed in administrative logs.
- Password recovery and credentials support instructions guide users to contact campus administrative and support staff directly.

---

## Local Development and Setup

### Prerequisites
- Node.js (v18 or higher) or Bun
- Supabase project (Cloud instance or local Supabase CLI setup)

### Environment Configuration
Create a `.env` file in the project root directory with your Supabase credentials:

```env
SUPABASE_URL="https://your-supabase-project.supabase.co"
SUPABASE_PUBLISHABLE_KEY="your-supabase-publishable-key"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-key"
```

### Installation

1. Install project dependencies:
   ```bash
   npm install
   ```
   *or using Bun:*
   ```bash
   bun install
   ```

2. Start the local development server:
   ```bash
   npm run dev
   ```

3. Open your browser and navigate to `http://localhost:3000`.

### Production Build Verification

To verify type safety and build the production bundle:
```bash
npm run build
```

To preview the built application:
```bash
npm run preview
```
