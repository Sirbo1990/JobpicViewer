# Project Research Summary

**Project:** JobpicViewer
**Domain:** Read-only Firebase admin dashboard for AI portrait generation app (essence-prod)
**Researched:** 2026-03-12
**Confidence:** HIGH

## Executive Summary

JobpicViewer is a developer-only, read-only data browser for the "essence-prod" Firebase project — an AI portrait generation app where users upload photos, select outfits and scenes, and receive 6 AI-generated portrait results per session. The data model is well-documented: `users/{uid}/sessions/{sessionId}` with an `inputs` map (original image, outfit, scene) and a `results` array of image URLs. The primary use case is visual inspection of the full generation pipeline: source photo -> selected assets -> AI-generated outputs. The recommended approach is Next.js 15 with Firebase Admin SDK running exclusively in server components, shadcn/ui for components, and a strict three-layer architecture (service -> hooks -> components) that enforces read-only access throughout.

The most important architectural decision is where Firebase access lives. Because the Firebase Admin SDK requires service account credentials that must never reach the browser, all Firestore and Storage operations run in Next.js server components and route handlers — eliminating the need for a separate backend process. Images are served via persistent download URLs (already stored in Firestore's `results[].imageUrl` field as `https://firebasestorage.googleapis.com/...?alt=media&token=...`), not signed URLs, which avoids expiration issues. With fewer than 100 users and a shallow 3-level hierarchy (user -> session -> generation), there is no need for pagination, full-text search infrastructure, real-time listeners, or global state management.

The key risks are security-related and must be addressed before writing any application code: (1) the Admin SDK has full read/write access to production data regardless of Firestore Security Rules, so a dedicated read-only IAM role must be created immediately, and (2) the service account key must never be committed to git. The CORS configuration on the Storage bucket is a Phase 1 blocker — without it, image loading silently fails. Scope discipline is critical: resist building a generic Firestore browser; instead hardcode the known collections and build purpose-specific views for users, sessions, and generations.

---

## Key Findings

### Recommended Stack

Next.js 15.x with TypeScript and the Firebase Admin SDK is the clear recommendation. Server components handle all Firebase access at render time, eliminating the need for a separate API server. shadcn/ui with Tailwind CSS 4.x provides the component layer — it is the standard for React dashboards in 2025-2026 and is copy-paste based (not a heavy dependency). TanStack Table handles the user list with sorting and filtering. Dark mode via next-themes is a two-line integration and is strongly recommended for image inspection.

Do NOT install the Firebase client SDK (`firebase` package). The Admin SDK handles everything server-side. Do NOT add Redux, Zustand, SWR, React Query, or NextAuth — local `useState` is sufficient for UI state, and there is no authentication requirement for a local dev tool.

**Core technologies:**
- **Next.js 15.x**: Full-stack React framework — server components run Firebase Admin SDK, no separate backend needed
- **firebase-admin 13.x**: Server-side Firestore + Storage access — runs ONLY in server components and route handlers, never in client code
- **TypeScript 5.x**: Type safety — non-negotiable; Firebase types are excellent
- **shadcn/ui (CLI v4)**: Component library — copy-paste, Tailwind-native, 65k+ GitHub stars, standard for dashboards
- **Tailwind CSS 4.x**: Utility-first CSS — ships with shadcn/ui; CSS-first config via `@theme`
- **@tanstack/react-table 8.x**: Data tables — headless, pairs with shadcn/ui DataTable component
- **next-themes**: Dark/light mode — two-line integration, better for image inspection
- **Lucide React**: Icons — default for shadcn/ui

**Defer until needed:**
- **Recharts 3.x**: Charts — only if summary stats visualizations are requested

See [STACK.md](./STACK.md) for full rationale and initialization commands.

### Expected Features

The tool has a clear 4-level navigation hierarchy: Users -> User Detail -> Session Detail -> Generation Detail. Every feature derives from this spine. The primary value proposition is the image pipeline view: displaying the source photo, selected outfit/scene assets, and the 6 AI-generated results together in one view.

The actual data model (from FIREBASE_DATA_MODEL.md) clarifies several points:
- Sessions contain `inputs.originalImage` (Storage URL), `inputs.outfit`, `inputs.scene`, `results[]` (array of `{ index, imageUrl }`), `prompt`, `starredIndex`, and `status`
- Result images are already stored as persistent download URLs in Firestore — no URL generation needed at display time
- Sessions have a `status` field (`pending`/`generating`/`complete`/`error`) that warrants color-coded status badges
- The `is_deleted` soft-delete flag means queries should filter `is_deleted == false`

**Must have (table stakes):**
- User list with search/filter and generation counts — entry point; useless without it
- User detail view with session list — primary drill-down
- Session detail view — source image, selected outfit/scene, all result images, prompt text
- Generation pipeline view: source -> assets -> results — the core value of the tool
- Full-size image lightbox with keyboard navigation — cannot inspect AI image quality at thumbnail size
- Breadcrumb navigation (Users / John Doe / Session #3) — 4 levels deep without breadcrumbs is disorienting
- Loading and error states with skeleton screens — Firebase fetches are async; blank screens destroy trust
- Status badges on sessions (pending/generating/complete/error)

**Should have (makes it pleasant):**
- Dark mode — better for image inspection; images pop on dark backgrounds
- Quick stats on home page (total users, sessions, generations)
- Copy document path / direct Firebase Console link — essential for debugging
- Image zoom with pan in lightbox — inspecting AI portrait artifacts requires more than thumbnail view
- Starred result indicator (`starredIndex` field) — shows which result the user preferred
- Side-by-side image comparison — source vs. result, or two results against each other

**Defer to post-MVP or never:**
- Session timeline visualization (cosmetic)
- Prompt text search across all generations (nice but not blocking)
- Batch gallery view per user (can be added if needed)
- Lazy loading with blur-up (polish, not function)
- Transaction history view (not core to image pipeline inspection)

See [FEATURES.md](./FEATURES.md) for full feature dependency tree and anti-feature list.

### Architecture Approach

The architecture is a strict three-layer system: Firebase Services -> Custom Hooks -> React Components. All Firebase access is isolated in a service layer (`services/firestore.ts`, `services/storage.ts`); custom hooks bridge services and components by managing loading/error/data state; page components compose UI from presentational components that are entirely Firebase-unaware. This isolation means Firebase schema changes only touch the service layer.

Data fetching uses one-time reads (`getDocs`/`getDoc`) throughout — not real-time listeners. The user base is small and the data is mostly static from the viewer's perspective; real-time listeners add complexity and Firebase quota costs with no benefit. Images resolve lazily: each `<FirebaseImage path={...} />` component resolves its own URL on mount rather than pre-fetching all URLs when a session document loads.

**Major components:**
1. **Firebase Config** (`lib/firebase.ts`) — initializes Admin SDK once, exports `db` and `storage` instances; singleton pattern required to survive hot reloads
2. **Service Layer** (`services/firestore.ts`, `services/storage.ts`) — all Firestore read operations and Storage URL resolution; typed return values; no React awareness
3. **Custom Hooks** (`hooks/useUsers.ts`, `useUser.ts`, `useSessions.ts`, `useSession.ts`, `useGenerations.ts`) — `{ data, loading, error }` pattern for every data source
4. **Page Components** (`pages/UserListPage.tsx`, `UserDetailPage.tsx`, `SessionDetailPage.tsx`) — route-level, compose UI from hooks + presentational components
5. **Presentational Components** (`components/UserCard.tsx`, `SessionCard.tsx`, `GenerationCard.tsx`, `FirebaseImage.tsx`, `Lightbox.tsx`) — pure props, no Firebase awareness
6. **Router** (`App.tsx`) — nested routes matching the Users -> Sessions -> Generations hierarchy

See [ARCHITECTURE.md](./ARCHITECTURE.md) for file structure, code patterns, and build order.

### Critical Pitfalls

1. **Admin SDK bypasses Security Rules — accidental production writes** — Create a custom read-only IAM role for the service account (permissions: `datastore.entities.get`, `datastore.entities.list`, `storage.objects.get`, `storage.objects.list`). Never reuse the production backend's service account. Never export the raw `admin.firestore()` reference from the service layer. This is the only true guardrail; application-layer protections are defense-in-depth only.

2. **Service account key committed to git** — Store the key file outside the project directory (`~/.config/jobpic-viewer/`). Add `.gitignore` entries (`*serviceAccount*.json`, `*firebase-adminsdk*.json`) as the first file created. Set up `.env.local` with environment variables referencing the key path, not the key content itself.

3. **CORS not configured on Storage bucket** — Image loading silently fails without CORS configured for `localhost`. This is a Phase 1 blocker. Run `gsutil cors set cors.json gs://essence-prod.firebasestorage.app` before attempting any image display. The Storage bucket is `essence-prod.firebasestorage.app` (not the older `.appspot.com` format).

4. **Real-time listeners instead of one-time fetches** — Using `onSnapshot()` instead of `getDocs()`/`getDoc()` causes memory growth, continuous Firebase reads while the tab is open, and potential tab crashes with 10+ simultaneous listeners. Establish the one-time-fetch pattern in Phase 1 and enforce it throughout.

5. **Multiple Firebase app initializations on hot reload** — Use the singleton guard pattern: `const app = admin.apps.length > 0 ? admin.apps[0] : admin.initializeApp(config)`. This must be in place from the first line of Firebase code.

See [PITFALLS.md](./PITFALLS.md) for 10 total pitfalls with prevention strategies.

---

## Implications for Roadmap

Based on the combined research, the following phase structure is recommended. The architecture's clear dependency layers (Firebase config -> services -> hooks -> pages) map cleanly to build phases. Security and CORS concerns create hard blockers that make Phase 1 non-negotiable before any data display work begins.

### Phase 1: Foundation and Firebase Connection

**Rationale:** Firebase connection, security configuration, and CORS setup are hard blockers for everything else. Nothing works until the Admin SDK is initialized and Storage CORS allows localhost access. Security (read-only IAM, gitignore) must be established before any application code is written — retrofitting security is dangerous with production data.

**Delivers:** A working, secure Firebase connection verified with a test query; project scaffolding complete; images loadable from Storage in a browser.

**Addresses:** User list (prerequisite) from FEATURES.md table stakes.

**Avoids:**
- Pitfall 1 (accidental writes via Admin SDK) — read-only IAM role created before app code
- Pitfall 2 (service account key in git) — .gitignore set up before any files are added
- Pitfall 3 (CORS blocking images) — configured as part of setup
- Pitfall 7 (multiple initializations) — singleton pattern from day one

**Tasks:**
- Initialize Next.js 15 project with TypeScript and Tailwind
- Set up shadcn/ui
- Create read-only IAM service account for the viewer
- Configure `.gitignore` and `.env.local`
- Implement Firebase Admin SDK singleton (`lib/firebase.ts`)
- Configure Storage CORS for localhost
- Verify connection: test query against `users` collection and confirm results
- Define TypeScript types for User, Session, Generation

### Phase 2: Data Layer (Services and Hooks)

**Rationale:** Services and hooks are the contract between Firebase and the UI. Building them before pages ensures the data contract is clean and typed. Services can be validated independently with `console.log` before any UI is built. This phase has no UI dependencies — it can be built and tested in isolation.

**Delivers:** A complete, typed data access layer covering all collections needed by the viewer; hooks for users, sessions, and generations ready to be consumed by page components.

**Addresses:** Establishes foundation for all table-stakes features from FEATURES.md.

**Avoids:**
- Pitfall 4 (offset pagination) — cursor-based pagination implemented from the start if needed
- Pitfall 5 (real-time listeners) — one-time fetch pattern enforced at service layer
- Pitfall 6 (full document fetches for list views) — list vs. detail fetch pattern designed here
- Pitfall 9 (Timestamp serialization) — centralized Timestamp -> ISO string conversion in service layer

**Tasks:**
- `services/firestore.ts`: `getUsers()`, `getUser(id)`, `getSessions(userId)`, `getSession(id)`, `getGenerations(sessionId)` — filter `is_deleted == false` on sessions
- `services/storage.ts`: URL resolution (note: `results[].imageUrl` already contains persistent download URLs; this may be a no-op for results)
- Custom hooks: `useUsers`, `useUser`, `useSessions`, `useSession`, `useGenerations` — all returning `{ data, loading, error }`
- Null-safe document access throughout (check `snapshot.exists` before `snapshot.data()`)

### Phase 3: Core Navigation Shell (User List and User Detail)

**Rationale:** User list is the entry point — the tool is unusable without it. User detail is the first drill-down. These two pages together establish the navigation pattern (breadcrumbs, routing, layout) used by all subsequent phases.

**Delivers:** Functional user list with search/filter and generation counts; user detail with session list; breadcrumb navigation; loading and error states; the complete navigation skeleton.

**Addresses:**
- User list with search/filter and generation counts (table stakes)
- User detail view with session list (table stakes)
- Navigation breadcrumbs (table stakes)
- Loading states, error states (table stakes)

**Avoids:**
- Pitfall 8 (missing documents) — error states show "User not found" rather than crashing
- Pitfall 10 (generic browser) — build specific views for `users` collection, not a tree explorer

**Tasks:**
- Layout shell with breadcrumb component
- `UserListPage.tsx`: user table/cards, client-side search (< 100 users, no server search needed), generation count badge
- `UserDetailPage.tsx`: profile info, session list with status badges and dates
- `UserCard.tsx`, `SessionCard.tsx` presentational components
- Skeleton loaders and error fallbacks for all async states

### Phase 4: Session Detail and Image Pipeline View

**Rationale:** This is the core value of the tool — the visual inspection of the full generation pipeline. It is the most complex phase because it involves image loading, the multi-step pipeline display, and the lightbox. Building it after the navigation shell means the routing and data patterns are already established.

**Delivers:** Complete session detail view showing source image, selected outfit/scene assets, prompt text, and all result images; lightbox for full-size viewing with keyboard navigation; starred result indicator.

**Addresses:**
- Session detail view (table stakes)
- Source -> output pipeline view (table stakes)
- Image display with thumbnails (table stakes)
- Full-size image viewer / lightbox (table stakes)
- Generation detail with prompt + results (table stakes)

**Avoids:**
- Pitfall 3 (signed URL expiration) — use persistent download URLs already in `results[].imageUrl`; no URL regeneration needed

**Tasks:**
- `SessionDetailPage.tsx`: pipeline view (source image -> outfit/scene assets -> results grid)
- `FirebaseImage.tsx`: lazy image component with skeleton placeholder and error fallback
- `GenerationCard.tsx`: prompt text + result images grid (up to 6 results)
- Lightbox component with keyboard navigation (arrow keys between results)
- Starred result visual indicator (`starredIndex` field)
- Status badge (pending/generating/complete/error) with color coding

### Phase 5: Polish and Developer Ergonomics

**Rationale:** With the full functional pipeline complete, polish features dramatically improve daily usability without risk to core functionality. These features are well-understood and low-risk; they can be added or skipped based on actual usage experience.

**Delivers:** Dark mode, quick stats dashboard, image zoom/pan in lightbox, copy-to-clipboard for document IDs/paths, direct Firebase Console links, side-by-side image comparison.

**Addresses:**
- Dark mode (differentiator)
- Quick stats dashboard (differentiator)
- Copy document path / Firebase Console links (differentiator)
- Image zoom with pan (differentiator)
- Side-by-side comparison (differentiator)

**Tasks:**
- Dark mode via next-themes (ThemeProvider + useTheme hook)
- Stats cards on home page (total users, sessions, generations — aggregate queries)
- Click-to-copy buttons on user IDs, session IDs, document paths
- Firebase Console deep links (constructed URLs to Firestore documents)
- Zoom/pan in lightbox (CSS transform or a lightweight library)
- Side-by-side comparison view for two selected images

### Phase Ordering Rationale

- Phase 1 before everything: Firebase connection is a hard blocker; security cannot be retrofitted safely with production data
- Phase 2 before Phase 3: Service layer is the contract; building pages without a tested data layer means UI and data problems are tangled
- Phase 3 before Phase 4: Navigation spine must exist before detail views; routing, breadcrumbs, and layout patterns are reused by Phase 4
- Phase 4 is the core value: the image pipeline view is why this tool exists; it builds on all prior phases
- Phase 5 is pure additive: polish features have no functional dependencies and can be selectively included

### Research Flags

Phases with standard, well-documented patterns (skip `/gsd:research-phase`):
- **Phase 1:** Next.js project setup, shadcn/ui init, and Firebase Admin SDK initialization are extremely well-documented with official guides
- **Phase 3:** User list with search, TanStack Table integration with shadcn/ui, and React Router nested routes are standard patterns
- **Phase 5:** Dark mode with next-themes is a two-line integration; copy-to-clipboard is a single browser API call

Phases that may benefit from targeted research during planning:
- **Phase 2 (data layer):** Verify actual Firestore document sizes before implementing list/detail fetch strategy; check whether `results[].imageUrl` always contains persistent download URLs or if some sessions use Storage paths that require resolution
- **Phase 4 (image display):** Confirm that all existing session images in essence-prod have valid download tokens; test CORS behavior with the actual Storage bucket before building the image grid

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All technology choices verified against official docs and npm; versions confirmed current as of research date |
| Features | HIGH | Data model (FIREBASE_DATA_MODEL.md) confirms exact field names and types; no guesswork about what data is available |
| Architecture | HIGH | Three-layer pattern is well-established for Firebase/React; client SDK vs Admin SDK distinction is clearly documented |
| Pitfalls | HIGH | Most pitfalls are based on official Firebase documentation; IAM, CORS, and initialization issues are extremely well-documented |
| Data Model | HIGH | FIREBASE_DATA_MODEL.md provides the actual production schema with field names, types, and Storage paths |

**Overall confidence:** HIGH

### Gaps to Address

- **Result image URL format:** The data model shows `results[]` as `{ index: number, imageUrl: string }` with persistent download URLs. Verify this holds for all existing sessions before Phase 4 — if any sessions used a different URL format (or store Storage paths instead of download URLs), the image display approach needs adjustment.

- **Generation count strategy:** FEATURES.md calls for showing generation counts on user list. The data model has sessions as a subcollection, not a denormalized count on the user document. Phase 2 must decide: (a) fetch all sessions and count client-side, (b) use Firestore `count()` aggregation queries (Admin SDK supports this), or (c) accept that this stat requires an extra query per user. With < 100 users, option (a) is simplest.

- **Session count vs. result count:** "Generation count" may mean number of sessions OR total number of result images across sessions. Clarify with product intent before Phase 2. The data model suggests "session" is the billable unit (1 credit = 1 session = up to 6 results).

- **is_deleted filter:** Sessions have an `is_deleted` soft-delete flag. Viewer should query `is_deleted == false` (or potentially show deleted sessions with a visual indicator). Decision needed in Phase 2.

---

## Sources

### Primary (HIGH confidence)

- [Firebase Admin Node.js SDK on npm](https://www.npmjs.com/package/firebase-admin) — v13.7.0 current, server-side usage patterns
- [Firebase Admin SDK Setup Docs](https://firebase.google.com/docs/admin/setup) — initialization, service account setup
- [Firebase IAM Roles](https://firebase.google.com/docs/projects/iam/roles) — read-only custom role permissions
- [Firebase Security Rules and Admin SDK](https://firebase.blog/posts/2019/03/firebase-security-rules-admin-sdk-tips/) — Admin SDK bypasses rules
- [Firebase Storage Download Files Docs](https://firebase.google.com/docs/storage/web/download-files) — getDownloadURL API
- [Firebase Storage Download URL Guide](https://www.sentinelstand.com/article/guide-to-firebase-storage-download-urls-tokens) — URL types and expiration
- [Firestore Pricing Docs](https://firebase.google.com/docs/firestore/pricing) — read billing model
- [Tailwind CSS v4.0 Blog](https://tailwindcss.com/blog/tailwindcss-v4) — v4.2 confirmed stable
- [shadcn/ui Changelog](https://ui.shadcn.com/docs/changelog) — CLI v4, unified Radix UI package
- [TanStack Table](https://tanstack.com/table/latest) — v8.21.3 current
- [Next.js Blog](https://nextjs.org/blog) — 15.x stable, 16.x too new
- **FIREBASE_DATA_MODEL.md** — actual production schema for essence-prod (highest confidence source)

### Secondary (MEDIUM confidence)

- [Firestore Pagination Guide](https://fireship.io/lessons/firestore-pagination-guide/) — cursor vs offset pagination
- [Firebase JS SDK Memory Issue #4416](https://github.com/firebase/firebase-js-sdk/issues/4416) — listener memory leaks
- [React Firebase Hooks patterns](https://dev.to/itselftools/seamlessly-fetch-data-in-real-time-with-firebase-and-react-hooks-2g5) — custom hook patterns
- [Vite vs Next.js 2026 Comparison](https://designrevision.com/blog/vite-vs-nextjs) — framework decision rationale
- [Firefoo Firestore GUI](https://www.firefoo.com/) — feature reference for Firestore viewer UX
- [Retool Firebase Admin Panel](https://retool.com/use-case/firebase-admin-panel) — admin panel feature patterns

---
*Research completed: 2026-03-12*
*Ready for roadmap: yes*
