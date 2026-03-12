---
phase: 01-foundation-and-firebase-connection
plan: 01
subsystem: infra
tags: [next.js, firebase-admin, tailwind-v4, shadcn-ui, typescript]

# Dependency graph
requires:
  - phase: none
    provides: first plan in project
provides:
  - Next.js 15 project scaffold with App Router and src directory
  - Firebase Admin SDK singleton (db, storage exports)
  - shadcn/ui with button, card, skeleton components
  - Environment config pattern for Firebase credentials
affects: [01-02, 02-navigation-and-user-browsing, 03-pipeline-detail-view, 04-polish-and-deployment]

# Tech tracking
tech-stack:
  added: [next.js 16.1.6, react 19, tailwind-css 4, shadcn/ui, firebase-admin, server-only]
  patterns: [server-only guard for admin SDK, singleton with HMR protection, env-based credentials]

key-files:
  created: [src/lib/firebase-admin.ts, .env.example, .env.local, src/components/ui/button.tsx, src/components/ui/card.tsx, src/components/ui/skeleton.tsx]
  modified: [next.config.ts, .gitignore, src/app/page.tsx, src/app/globals.css, package.json]

key-decisions:
  - "Used default import for firebase-admin (no modular imports available)"
  - "Added .env.example exception to .gitignore so template is committed"
  - "Project scaffolded as lowercase 'jobpicviewer' due to npm naming restriction"

patterns-established:
  - "Firebase Admin singleton: import from src/lib/firebase-admin.ts for db/storage access"
  - "server-only guard: all Firebase code must be server-side only"
  - "Environment variables: FIREBASE_* prefix for all Firebase config"

# Metrics
duration: 5min
completed: 2026-03-12
---

# Phase 1 Plan 1: Project Scaffold and Firebase Admin Summary

**Next.js 15 scaffold with Tailwind v4, shadcn/ui components, and Firebase Admin SDK singleton using env-based service account credentials**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-12T16:06:41Z
- **Completed:** 2026-03-12T16:11:47Z
- **Tasks:** 2
- **Files modified:** 13

## Accomplishments
- Next.js 15 project with TypeScript, Tailwind CSS 4, ESLint, App Router, src directory
- Firebase Admin SDK installed and configured as serverExternalPackages
- shadcn/ui initialized with button, card, skeleton components
- Firebase Admin singleton with server-only guard and HMR-safe initialization
- Environment config with .env.local (gitignored) and .env.example (committed)

## Task Commits

Each task was committed atomically:

1. **Task 1: Scaffold Next.js project and install dependencies** - `918955b` (feat)
2. **Task 2: Create Firebase Admin SDK singleton and environment config** - `e042547` (feat)

## Files Created/Modified
- `src/lib/firebase-admin.ts` - Firebase Admin SDK singleton exporting db and storage
- `src/lib/utils.ts` - shadcn/ui utility (cn function)
- `src/components/ui/button.tsx` - shadcn Button component
- `src/components/ui/card.tsx` - shadcn Card component
- `src/components/ui/skeleton.tsx` - shadcn Skeleton component
- `src/app/page.tsx` - Minimal landing page showing "JobpicViewer"
- `src/app/globals.css` - Updated with shadcn/ui theme variables
- `next.config.ts` - Added serverExternalPackages for firebase-admin
- `.gitignore` - Added Firebase key patterns and .env.example exception
- `.env.local` - Firebase credentials (gitignored)
- `.env.example` - Template showing required env vars
- `components.json` - shadcn/ui configuration
- `package.json` - Dependencies including firebase-admin and server-only

## Decisions Made
- Used default import for firebase-admin since it has not adopted modular imports
- Added `!.env.example` exception to `.gitignore` since the default `.env*` pattern was catching it
- Project npm name is lowercase `jobpicviewer` due to npm naming restrictions (directory remains `JobpicViewer`)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] npm naming restriction required lowercase project name**
- **Found during:** Task 1 (create-next-app)
- **Issue:** `create-next-app` refused to create project named "JobpicViewer" due to npm uppercase restriction
- **Fix:** Scaffolded as `jobpicviewer` in temp directory, then merged with existing .git and .planning
- **Files modified:** package.json (name field)
- **Verification:** Dev server starts cleanly
- **Committed in:** 918955b (Task 1 commit)

**2. [Rule 3 - Blocking] .env.example caught by .env* gitignore pattern**
- **Found during:** Task 2 (environment config)
- **Issue:** `.env*` pattern in .gitignore was preventing .env.example from being tracked
- **Fix:** Added `!.env.example` negation rule to .gitignore
- **Files modified:** .gitignore
- **Verification:** `git check-ignore .env.example` returns nothing (not ignored)
- **Committed in:** e042547 (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (2 blocking)
**Impact on plan:** Both fixes necessary to complete tasks. No scope creep.

## Issues Encountered
- shadcn/ui `init --yes` flag still prompted for component library selection; used `--defaults` flag instead

## User Setup Required
None - credentials already configured from existing service account key file.

## Next Phase Readiness
- Dev server runs cleanly with Firebase Admin SDK ready
- db and storage exports available for service layer consumption in Plan 02
- shadcn/ui components available for UI building in later phases

---
*Phase: 01-foundation-and-firebase-connection*
*Completed: 2026-03-12*
