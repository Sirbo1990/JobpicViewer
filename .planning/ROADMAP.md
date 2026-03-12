# Roadmap: JobpicViewer

## Overview

JobpicViewer delivers a read-only developer dashboard for browsing the essence-prod Firebase backend. The roadmap progresses from establishing a secure Firebase connection, through building the user navigation spine, to delivering the core value -- the visual generation pipeline view (source image, assets, prompt, results) -- and finishing with polish features that improve daily usability.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation and Firebase Connection** - Project scaffolding, secure Firebase Admin SDK connection, CORS setup
- [x] **Phase 2: User Navigation** - User list with search, user detail with profile and session list
- [x] **Phase 3: Session Pipeline and Images** - Session detail showing full generation pipeline with image display and lightbox
- [x] **Phase 4: Polish and Developer Ergonomics** - Dark mode, stats overview, Firebase Console links, copy-to-clipboard

## Phase Details

### Phase 1: Foundation and Firebase Connection
**Goal**: Developer can run the app locally and verify it reads data from Firebase without any write capability
**Depends on**: Nothing (first phase)
**Requirements**: INFRA-01, INFRA-02, INFRA-03
**Success Criteria** (what must be TRUE):
  1. Running `npm run dev` starts a Next.js dev server that loads without errors
  2. The app successfully connects to essence-prod Firestore and retrieves user data (verified by a test page or console output)
  3. The codebase contains zero Firebase write operations -- only read methods (getDoc, getDocs, count) are used
  4. Firebase service account key is excluded from git via .gitignore
**Plans**: 2 plans

Plans:
- [x] 01-01: Next.js project scaffolding with TypeScript, Tailwind, shadcn/ui, and Firebase Admin SDK singleton
- [x] 01-02: Firebase service layer (Firestore read services + TypeScript types) and connection verification

### Phase 2: User Navigation
**Goal**: Developer can browse all users, search by name or email, and drill into any user's profile and session list
**Depends on**: Phase 1
**Requirements**: NAV-01, NAV-02, NAV-03, NAV-04, NAV-05
**Success Criteria** (what must be TRUE):
  1. Opening the app shows a list of all registered users with email and display name
  2. Typing in a search box filters the user list by email or display name in real time
  3. Clicking a user navigates to a detail page showing profile data (email, name, signup date, auth status, credits)
  4. The user detail page shows a chronological list of that user's sessions with status and date
  5. Clicking a session navigates to a session detail page (content delivered in Phase 3)
**Plans**: 2 plans

Plans:
- [x] 02-01: User list page with search/filter and layout shell
- [x] 02-02: User detail page with profile data and session list

### Phase 3: Session Pipeline and Images
**Goal**: Developer can inspect the complete generation pipeline for any session -- source photo, selected assets, prompt text, and all result images at full size
**Depends on**: Phase 2
**Requirements**: SESS-01, SESS-02, SESS-03, SESS-04, SESS-05, IMG-01, IMG-02, IMG-03
**Success Criteria** (what must be TRUE):
  1. Session detail page displays the original uploaded photo from Firebase Storage
  2. Session detail page shows the selected outfit and scene (preset name or custom image)
  3. Session detail page shows the prompt text used for generation
  4. All generated result images display in a grid layout, loaded from their Firebase Storage download URLs
  5. Clicking any image opens a lightbox/fullscreen view for detailed inspection
**Plans**: 2 plans

Plans:
- [x] 03-01: Session detail page with pipeline view (source image, outfit/scene, prompt, metadata)
- [x] 03-02: Image grid, Firebase Storage image loading, and lightbox component

### Phase 4: Polish and Developer Ergonomics
**Goal**: The tool is pleasant to use daily with dark mode, at-a-glance stats, and quick access to Firebase Console and copyable identifiers
**Depends on**: Phase 3
**Requirements**: POL-01, POL-02, POL-03, POL-04
**Success Criteria** (what must be TRUE):
  1. The app has a dark mode theme that can be toggled
  2. A stats overview shows total users, total sessions, and total generations
  3. Any user or session has a link that opens the corresponding document directly in Firebase Console
  4. User IDs, emails, and image URLs can be copied to clipboard with one click
**Plans**: 1 plan

Plans:
- [x] 04-01: Dark mode, stats overview, Firebase Console links, and copy-to-clipboard

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation and Firebase Connection | 2/2 | Complete | 2026-03-12 |
| 2. User Navigation | 2/2 | Complete | 2026-03-12 |
| 3. Session Pipeline and Images | 2/2 | Complete | 2026-03-12 |
| 4. Polish and Developer Ergonomics | 1/1 | Complete | 2026-03-12 |
