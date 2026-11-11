# Polymath

A learning application for Polish grade 5, with Mathematics, Geography and Biology prototypes. The current local release is **0.3.0**.

## Start here

- [Grade-5 curriculum and chapter plan](docs/curriculum/grade-5/README.md)
- [Documentation index](docs/README.md)
- [Version 3 changes](docs/releases/0.3.0.md)
- [Question and session architecture](docs/number-lab-architecture.md)

For the local mathematics notebook, run `npm install` and `npm run dev:local`, then open <http://127.0.0.1:3100/dev/matematyka>. It stores answers and feedback on this laptop without requiring the application database. Keep the same checkout and browser profile to retain drafts; disk-backed history is restored automatically.

The authenticated application uses PostgreSQL and admin-managed accounts. Existing Geography and Biology activities are partial prototypes; curriculum plans do not imply all chapters are implemented. The legacy English module is retained.

Private learner data and generated design explorations remain local in ignored directories. See the documentation index for storage boundaries.

## 🚀 Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, Server Actions)
- **Language:** TypeScript
- **Database:** PostgreSQL (managed by Coolify on the lr15a platform in production)
- **ORM:** [Prisma 7](https://www.prisma.io/)
- **Auth:** [Auth.js v5](https://authjs.dev/) with a Credentials provider (bcrypt)
- **Styling:** Tailwind CSS v4
- **Testing:** Vitest (unit) + Playwright (E2E)
- **Math Rendering:** KaTeX (for LaTeX equations)

---

## 🏗 Architecture: The "Renderer" Pattern

Polymath separates **Content Data** from **Display Logic**. Instead of rigid database columns for every question type, we use a polymorphic approach.

### Database Schema

We use a `JSON` column to store the content payload, defined by an `ItemType`.

```prisma
enum ItemType {
  TEXT           // Simple Q&A (e.g., Vocabulary)
  SINGLE_CHOICE  // One correct option from a list
  MATH_EQ        // LaTeX Formulas (e.g., Algebra)
  GEOMETRY       // SVG Shapes (e.g., Geometry)
}

model Item {
  id      String   @id @default(uuid())
  type    ItemType @default(TEXT)
  content Json     // Flexible payload
  // ...
}
```

### Content Payloads

The frontend `QuizRunner` component switches its rendering logic based on the `type`.

| Type              | Description                    | JSON Structure Example                                                  |
| :---------------- | :----------------------------- | :---------------------------------------------------------------------- |
| **TEXT**          | Standard string matching.      | `{"prompt": "Mouse", "answer": "Mice", "hint": "pl: Mysz"}`             |
| **SINGLE_CHOICE** | One correct option from a list | `{"prompt": "...", "options": [...], "answer": "..."}`                  |
| **MATH_EQ**       | Renders LaTeX via KaTeX.       | `{"latex": "2x + 4 = 12", "instruction": "Solve for x", "answer": "4"}` |
| **GEOMETRY**      | Renders SVG shapes.            | `{"shape": "rect", "props": {"w": 10, "h": 5}, "answer": "50"}`         |

---

## 🛠️ Quick Start

### Prerequisites

- Node.js 24+ installed
- PostgreSQL running locally

### 1. Clone & Install

```bash
git clone https://github.com/pawel-kncck/polymath.git
cd polymath
npm install
```

### 2. Database Setup

```bash
# Install PostgreSQL (macOS)
brew install postgresql@16
brew services start postgresql@16

# Create database
createdb polymath_dev
```

### 3. Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
# PostgreSQL connection string
DATABASE_URL="postgresql://postgres@localhost:5432/polymath_dev"

# Auth.js v5 — full URL of the deployed app (no trailing slash)
AUTH_URL="http://localhost:3000"

# Generate with: openssl rand -base64 32
AUTH_SECRET="your-random-secret-string"

# Admin bootstrapped by `npm run db:seed` (idempotent upsert)
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="at-least-8-characters"
```

### 4. Initialize Database

```bash
# Apply migrations
npx prisma migrate dev

# Seed modules + bootstrap the admin user
npm run db:seed

# (Optional) View data in Prisma Studio
npm run db:studio
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with the admin credentials you set in `.env`.

Additional users are created from `/admin/users` (admin-only).

---

## Persistent local testing (port 3100)

Use `npm run dev:local` to start the full app at http://127.0.0.1:3100.
This leaves port 3000 available for other applications. Set
`AUTH_URL="http://127.0.0.1:3100"` in `.env`; use the same hostname when signing in.

The local setup uses PostgreSQL 16, the `polymath_dev` database, and a dedicated
`polymath_local` application role. Homebrew runs PostgreSQL as a login service:

```bash
brew services start postgresql@16
# Use the project's Node 24 runtime on Apple Silicon Homebrew:
export PATH="/opt/homebrew/opt/node@24/bin:$PATH"
npm run dev:local
```

The database lives outside this checkout in Homebrew's PostgreSQL data directory.
Accounts, module permissions, and saved results survive restarting the app,
PostgreSQL, or the Mac. Keep `.env` for the connection settings and stable auth
secret. `npm run db:reset` erases that data; ordinary startup does not reset or
reseed anything. Keep database backups before migrations or other updates.
The initial setup backup is `.local/backups/2026-11-04-setup.dump` (ignored by
Git); it was restored successfully into a temporary database to verify recovery.
For a future recovery, create a new local database and use PostgreSQL 16's
`pg_restore --no-owner --exit-on-error -d <new-local-database> <backup-file>`.
Point `.env` at that database only after checking the restored data.

For a fresh local database, after configuring `.env`:

```bash
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

The seed creates only the admin; lesson content is bundled with the code.
Sign in as the admin, create students at `/admin/users`, and grant module access.
This machine's initial setup includes `admin@polymath.test`, `student@polymath.test`,
and `student2@polymath.test`, with all current modules granted to both students.
Their generated passwords are in the ignored, private `.env.accounts.txt` file
and corresponding `.env` variables. New modules need new access grants.
Use separate browser profiles to keep multiple accounts signed in simultaneously.

```bash
npm test -- --run
npm run test:e2e -- --workers=2
```

Playwright defaults to port 3100 and can start `dev:local` automatically. To test
an already running server on another port, set `PLAYWRIGHT_BASE_URL` explicitly.
The authenticated result test reads `ADMIN_EMAIL`, `ADMIN_PASSWORD`,
`LOCAL_STUDENT_EMAIL`, `LOCAL_STUDENT_PASSWORD`, `LOCAL_STUDENT2_EMAIL`, and
`LOCAL_STUDENT2_PASSWORD` from `.env`. It only permits a loopback browser URL and
skips when these accounts are not configured. It completes a biology mission,
checks the saved result from a fresh browser, verifies student isolation and
admin access, and deliberately leaves the completed attempt in local history.
For repeated automated runs, use separate test accounts/database from manual
practice data. The `/dev/biology` and `/dev/geography` routes still use browser
storage; use `/learn/biology` and `/learn/geography` for account-backed progress.

---

## Geography: grade 5 local preview

The Polish **Atlas odkrywcy** experience covers map symbols and orientation,
scale and distances, contour lines and heights, and route planning. Four original
lessons include interactive SVG maps, a scale ruler, a relief/contour model,
24 questions with explanations, four badges, and up to 320 points. Source photos
in `sources/` inspired the topic selection; their images and text are not served
or reproduced in the lessons.

```bash
npm ci
npm run dev:geography
```

Open http://127.0.0.1:3000/dev/geography. This preview needs no database or account.
The launcher generates the Prisma client and supplies temporary development
configuration without creating or changing an `.env` file. Set `PORT` to use a
different local port. The preview route returns **404 in production**.

The integrated route is `/learn/geography`, also reached through the Geography
subject. Admins grant students the four `geo-*` modules using the existing access
panel. Content is in Polish. Authenticated attempts are graded on the server and
saved to the existing result history, with retry-safe attempt IDs. No database
migration is needed.

Points use each mission's best score: 10 per correct answer plus a one-time
20-point completion award. A score of at least 5/6 earns that mission's badge.
Preview progress stays in browser storage. Signed-in progress is initialized
from saved account results and cached separately per user in browser storage;
it is a learning reward, not a competitive or tamper-proof currency.

```bash
npm test -- --run src/features/geography
# With the preview running (default port 3000):
npx playwright install chromium
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npm run test:e2e -- e2e/geography.spec.ts
```

## 📜 Available Scripts

### Development
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

### Database
- `npx prisma migrate dev` - Create and apply a new migration
- `npm run db:seed` - Seed modules + bootstrap admin from env vars
- `npm run db:reset` - Reset and reseed database (⚠️ destructive)
- `npm run db:studio` - Open Prisma Studio GUI

### Testing
- `npm test` - Run unit tests (Vitest)
- `npm run test:ui` - Open Vitest UI
- `npm run test:e2e` - Run E2E tests (Playwright)
- `npm run test:e2e:ui` - Open Playwright UI

---

## 🧪 Testing

Polymath has comprehensive test coverage with both unit and end-to-end tests.

### Unit Tests

```bash
npm test
```

Test suites cover the quiz state hook, server actions for modules and results, and auth helpers.

### E2E Tests

```bash
npm run test:e2e
```

---

## 📦 Project Structure

```
polymath/
├── prisma/
│   ├── schema.prisma             # Database schema
│   ├── migrations/               # Committed migration history
│   └── seed.ts                   # Modules + admin bootstrap
├── src/
│   ├── app/
│   │   ├── page.tsx              # Home (module listing)
│   │   ├── signin/               # Email + password login
│   │   ├── admin/users/          # Admin user management
│   │   └── quiz/[moduleId]/      # Quiz flow
│   ├── actions/                  # Server actions
│   ├── components/
│   │   ├── quiz/                 # Quiz UI components
│   │   └── renderers/            # Content type renderers
│   ├── hooks/useQuiz.ts          # Quiz state management
│   ├── i18n/                     # PL / EN messages
│   ├── lib/
│   │   ├── auth.ts               # Auth.js + Credentials provider
│   │   ├── auth.config.ts        # Edge-safe config for middleware
│   │   ├── auth-utils.ts         # requireAuth / requireAdmin
│   │   └── db.ts                 # Prisma client
│   └── middleware.ts             # Route protection + admin guard
├── e2e/                          # Playwright E2E tests
├── Dockerfile                    # Next.js + Prisma 7 production image
├── deploy-test.sh                # Local Docker build/run test
├── DEPLOYMENT_CHECKLIST.md       # Pre-deploy verification
└── CLAUDE.md                     # AI assistant instructions
```

---

## 🚢 Deployment

This app deploys to the lr15a.pl platform via Coolify (Hetzner). Pushing to `main` triggers an automatic production deploy — there is no staging.

See [`CLAUDE.md`](./CLAUDE.md) for the deployment rules and [`DEPLOYMENT_CHECKLIST.md`](./DEPLOYMENT_CHECKLIST.md) for the pre-push checklist.

### Existing production app

Read [the infrastructure handoff](docs/INFRASTRUCTURE.md) for shared
database boundaries and deployment checks.
Polymath is already provisioned: maintain its existing Coolify application and
`polymath_db`; do not recreate the shared PostgreSQL service. Infrastructure
operations and findings belong in the sibling `../infra-lr15a` checkout.

---

## 🔧 Development

### Adding New Question Types

1. Add new `ItemType` enum value in `prisma/schema.prisma`
2. Define content interface in `src/types/content.ts`
3. Create renderer component in `src/components/renderers/`
4. Update `QuizRunner` to use new renderer
5. Add seed data for new type
6. Write tests for new renderer

### Database Schema Changes

```bash
# Make changes to prisma/schema.prisma

# Create and apply a new migration (commit the generated files)
npx prisma migrate dev --name <description>

# Prisma client is regenerated automatically
```

---

## 🐛 Troubleshooting

### Database connection issues
- Verify `DATABASE_URL` in `.env`
- Check PostgreSQL is running: `brew services list`
- Test with Prisma Studio: `npm run db:studio`

### Can't sign in
- Make sure `npm run db:seed` ran and the admin user exists
- Verify the password in `.env` matches what you're typing
- Reset by editing `.env` and re-running `npm run db:seed` (upsert is idempotent)

### Build errors
- Clear `.next` folder: `rm -rf .next`
- Reinstall dependencies: `rm -rf node_modules && npm install`

### Tests failing
- Ensure database is migrated and seeded
- Run suites individually to isolate issues

---

## 🗺️ Roadmap

- [x] **Phase 1 (MVP):** English Plurals Module (Text Renderer)
- [x] **Auth + admin:** email/password + user management UI
- [ ] **Phase 2:** Math Module (KaTeX Integration)
- [ ] **Phase 3:** Analytics Dashboard for Admin/Parent
- [ ] **Phase 4:** Geometry Module (SVG Renderer)
- [ ] **Phase 5:** "Mistake Repeater" mode (train only on failed items)

---

## 📝 License

This project is for personal educational use.

### Biology learning experience (local)

Run `npm run dev:biology`, then open <http://127.0.0.1:3000/dev/biology>.
This development-only preview needs no account or running database and saves
progress in this browser. If the geography preview is already running, simply
open the biology URL on that same server. Set `PORT=3001` to use another port.

The Polish grade-5 course contains five original missions inspired by the themes
in `sources/biology/`: life and organization, scientific investigations,
microscopy, chemical ingredients, and animal cells. Each has a short lesson,
an interactive activity, and six questions with explanations. Activities include
a five-level organism explorer, a controlled seed experiment, adjustable
microscope magnification/focus, ingredient cards, and a selectable cell diagram.
Illustrations are original SVG schematics; experiment results are explicitly
labelled illustrative data. Reference photos are not shipped as application assets.

Students can earn five badges (at least 5/6 in a mission) and 400 points total.
Completion earns 20 points once per mission and each best correct answer earns
10; retries only award improvements. Biology and geography progress are separate.
The authenticated route is `/learn/biology`, with normal module access controls
and server-graded, retry-safe result persistence. The development preview returns
404 in production. No database schema change is required.

Checks: `npx vitest run src/features/biology/` and, with the local preview running,
`PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npm run test:e2e -- e2e/biology.spec.ts`.
