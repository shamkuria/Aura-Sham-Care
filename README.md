# Aura Care

Aura Care is a university mental health and counseling platform designed to help students, counselors, and administrators support wellbeing in a secure, structured, and accessible way.

The application combines mood tracking, clinical assessments, counseling workflows, crisis support resources, and admin oversight into one role-aware system for campus wellbeing management.

## Why Aura Care

Students often need a safe and simple way to:
- track their mood over time
- complete mental health check-ins
- request support or counseling appointments
- access helpful resources and crisis information

Counselors and administrators also need a clean workflow to:
- review appointment requests
- manage caseloads and student communication
- monitor trends and system activity
- support students without compromising privacy or data security

## Product overview

Aura Care is built for campuses that want a professional, privacy-conscious wellbeing platform with clear role boundaries and a strong user experience.

### Core user roles

- Student: mood tracking, self-assessments, appointment requests, educational resources
- Counselor: appointment management, student support, session workflow
- Administrator: user management, role provisioning, reporting, system oversight

## Key features

- Role-based access and secure user management
- Daily mood check-ins with trend reporting
- Mental health screening and wellbeing assessment flow
- Counselor appointment scheduling and status handling
- Support resources and emergency contact information
- Responsive design for web and mobile usage
- Supabase-powered data layer with database-level access controls

## UI walkthrough

The product experience is structured around a clear, low-friction flow for each user type. The screens below highlight how the platform supports student support and operational visibility.

### 1. Landing page

The landing experience presents the product’s purpose and sets the tone for a calm, supportive digital environment.

- value proposition for students and campus wellbeing teams
- reassuring visual direction and clear action paths
- onboarding entry to sign in or create an account

Screenshot placeholder:

```md
![Aura Care landing page](./public/landing-page.png)
```

### 2. Authentication and account access

Users sign in or create access through a simple account flow tailored to the campus environment.

- secure sign-in experience
- role-aware access after authentication
- support for password reset and account recovery paths

Screenshot placeholder:

```md
![Authentication screen](./public/auth-screen.png)
```

### 3. Student dashboard

The student dashboard acts as the central space for everyday check-ins and support.

- mood check-in controls
- recent wellbeing trends
- access to appointments, assessments, and resources
- a calm, mobile-friendly interface optimized for daily use

Screenshot placeholder:

```md
![Student dashboard](./public/student-dashboard.png)
```

### 4. Mood tracking and trends

Students can log emotional state and review patterns over time to better understand their wellbeing.

- daily mood logging
- historical charting of mood trends
- quick reflection on recent momentum or changes in mental wellbeing

Screenshot placeholder:

```md
![Mood tracking view](./public/mood-tracker.png)
```

### 5. Mental health assessment flow

The assessment experience helps students reflect on their current wellbeing without feeling overwhelmed.

- guided questionnaires
- immediate scoring and summary feedback
- structured suggestions for next steps or support

Screenshot placeholder:

```md
![Assessment flow](./public/assessment-flow.png)
```

### 6. Appointments and counseling requests

Students can request support and counselors can review, confirm, or update requests.

- counselor selection and scheduling
- appointment status tracking
- clear workflow between student and counselor teams

Screenshot placeholder:

```md
![Appointments screen](./public/appointments-screen.png)
```

### 7. Counselor portal

The counselor workspace is designed for confidential student support and efficient workflow management.

- review assigned appointments
- update status and next actions
- support case management in a single operational view

Screenshot placeholder:

```md
![Counselor portal](./public/counselor-portal.png)
```

### 8. Administrator dashboard

Administrators have a system-level view to monitor operations, users, and program health.

- role management and provisioning
- reporting and wellbeing trends
- oversight of active users and counselors

Screenshot placeholder:

```md
![Admin dashboard](./public/admin-dashboard.png)
```

### 9. Resource and crisis support center

The support center ensures students can find actionable help when they need it most.

- emergency and support line access
- wellbeing articles and guidance
- calm, direct information architecture for sensitive moments

Screenshot placeholder:

```md
![Support resources page](./public/resources-page.png)
```

## Tech stack

- Frontend: React, TypeScript, TanStack Router, Tailwind CSS
- Server/runtime: TanStack Start, Vite
- Data/auth: Supabase, PostgreSQL, Row Level Security
- Validation: Zod
- UI primitives: Radix UI, Lucide icons, Recharts

## Project structure

```text
.
├── public/                     # Static assets and branding files
├── scripts/                   # Utility scripts
├── src/
│   ├── components/            # Shared UI and shell layout
│   ├── hooks/                 # Reusable frontend hooks
│   ├── integrations/          # External service integrations
│   │   └── supabase/          # Supabase client and types
│   ├── lib/                   # App logic, utilities, and server-side helpers
│   ├── routes/                # File-based routing structure
│   ├── router.tsx             # Router configuration
│   ├── server.ts              # Server bootstrap
│   ├── start.ts               # App startup configuration
│   ├── styles.css             # Global styling and theme tokens
│   └── routeTree.gen.ts       # Generated route tree
├── supabase/
│   ├── config.toml            # Supabase local config
│   └── migrations/            # SQL schema, policies, and migration history
├── AGENTS.md                  # Local project guidance
├── README.md                  # Product and developer documentation
├── package.json               # Scripts and dependency configuration
├── pnpm-lock.yaml             # Lockfile for consistent installs
├── bunfig.toml                # Bun runtime configuration
├── components.json            # UI component metadata
├── tsconfig.json              # TypeScript configuration
├── vite.config.ts             # Vite configuration
├── eslint.config.js           # Linting rules
├── public/manifest.webmanifest # PWA manifest
└── ...
```

## Getting started

### Prerequisites

Before running the project locally, make sure you have:
- Node.js 18+ or Bun
- pnpm or npm available
- A Supabase project configured
- Access to project environment variables

### Install dependencies

```bash
pnpm install
```

If you prefer npm:

```bash
npm install
```

### Environment setup

Create a local environment file based on your deployment setup and provide the required Supabase values.

```bash
copy .env.example .env
```

Then update the values for:
- Supabase URL
- publishable key
- service role key
- any additional local configuration needed by the app

### Start the app locally

```bash
pnpm dev
```

The app usually runs at:

```text
http://localhost:3000
```

## Available scripts

```bash
dev          Start the local development server
build        Create a production build
preview      Preview the production build locally
lint         Run ESLint checks
format       Format the source files with Prettier
```

## Development workflow

Use the repository in a straightforward workflow:

1. Create a feature branch.
2. Make small, focused changes.
3. Validate locally with the relevant checks.
4. Keep database migrations and application logic aligned.
5. Update documentation when behavior changes.

### Important project guidance

- Keep changes intentional and easy to review.
- Do not rewrite shared git history.
- If you add or change database tables or auth behavior, update the related migration and route logic together.
- Validate the app before shipping.

## Security and privacy

This project handles sensitive wellbeing data. In practice, that means:
- access must be role-based and restricted
- secrets and production credentials should never be committed
- database policies should remain the first defense for data access
- user data should be handled with confidentiality in mind at every layer

## Deployment notes

Production deployment should include:
- valid environment variables for all services
- secure secret management
- database migration handling
- monitoring and error reporting
- a review of access rules for student, counselor, and admin roles

## Contributing

Contributions are welcome. Keep pull requests focused and consistent with the project’s architecture and UX standards.

Before submitting work:
- verify the app still builds locally
- run the relevant validation commands
- document any user-facing changes
- keep the PR scoped to one concern whenever possible

## License

This project is distributed under the repository’s applicable license. See the project license file for terms and usage details.

## Support

For setup or implementation questions, use the project’s preferred internal communication or support channel and reference the relevant routes, schema changes, and deployment configuration involved.

