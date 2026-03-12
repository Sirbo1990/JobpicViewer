# Feature Landscape

**Domain:** Read-only Firebase admin/data viewer dashboard (Firestore + Storage) for an AI portrait generation app
**Researched:** 2026-03-12
**Confidence:** MEDIUM-HIGH (based on established patterns in admin tooling, Firestore viewers, and image gallery UX)

## Context

This is a developer-only, read-only dashboard for browsing < 100 users of an AI portrait generation app. The data model is: Users -> Sessions -> Generations (source image, selected assets, prompt, 10 AI-generated portrait results). The tool must be visually pleasing and optimized for inspecting the image pipeline.

---

## Table Stakes

Features users expect. Missing any of these makes the tool feel broken or useless.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **User list view** | Core navigation entry point; every admin tool starts with a list of entities | Low | Table or card layout showing key user info (name/email, generation count, join date) |
| **User search / filter** | With even 50 users, scrolling a flat list is painful; search is muscle memory for developers | Low | Client-side search is fine for < 100 users. Filter by name/email at minimum |
| **User detail view** | Clicking a user must show their full profile and sessions; this is the primary drill-down | Low | Profile info + list of sessions |
| **Session list per user** | Sessions are the core data unit; must be browsable per user | Low | Show session date, asset count, generation count per session |
| **Session detail view** | The whole point of the tool -- seeing what happened in a session | Medium | Source image, selected assets, and all generation results |
| **Image display with thumbnails** | Cannot inspect an image pipeline without seeing images; thumbnails for browsing, full-size on click | Medium | Lazy-loaded thumbnails that expand to full resolution. Firebase Storage URLs with proper auth tokens |
| **Full-size image viewer / lightbox** | Developers need to inspect image quality at full resolution; thumbnails alone are insufficient | Medium | Click-to-expand with zoom capability. Keyboard nav (arrow keys) between images in a set |
| **Generation detail (prompt + results)** | Each generation has a prompt and 10 results; seeing them together is essential for debugging | Medium | Show prompt text alongside the 10 generated portraits in a grid |
| **Source -> output pipeline view** | The core value: tracing source image through selected assets to final AI outputs | Medium | Visual flow showing: source image -> selected assets -> prompt -> generated results |
| **Loading states** | Firebase fetches are async; blank screens destroy trust in the tool | Low | Skeleton screens or spinners for all data-fetching states |
| **Error states** | Failed image loads, missing documents, permission errors must be surfaced, not silently swallowed | Low | Graceful fallbacks: broken image placeholders, error messages with document paths |
| **Responsive layout** | Developer tools get used on various screen sizes; broken layouts at common widths are unacceptable | Low | Does not need mobile support, but should work well from 1280px to ultrawide |
| **Navigation breadcrumbs** | Users -> User -> Session -> Generation is 4 levels deep; losing context is disorienting | Low | Breadcrumb trail: Users / John Doe / Session #3 / Generation #7 |
| **Generation count per user** | Explicitly requested; must be visible in the user list as a summary stat | Low | Aggregate count shown on user cards/rows |

## Differentiators

Features that elevate this from "functional" to "actually pleasant to use." Not expected, but valued -- especially for a tool described as needing to be "visually pleasing."

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Side-by-side image comparison** | Compare source vs. generated output, or two generations against each other; hugely useful for QA | Medium | Split-view or overlay slider comparing two images |
| **Image grid with adjustable density** | Let the developer control thumbnail size: small grid for overview, large for inspection | Low | Simple slider or toggle: compact / comfortable / expanded |
| **Quick stats dashboard** | At-a-glance metrics: total users, total sessions, total generations, avg generations per user | Low | Summary cards on the home/users page |
| **Session timeline / chronological view** | See a user's sessions ordered by date with visual timeline markers | Low | Vertical timeline component showing session history |
| **Prompt text search** | Search across all prompts to find specific generation patterns or debug prompt issues | Medium | Full-text search across prompt strings; useful for finding problematic prompts |
| **Image zoom with pan** | Inspect fine details of AI-generated portraits (artifacts, quality issues) | Medium | Pinch-to-zoom or scroll-to-zoom with click-and-drag panning |
| **Keyboard navigation** | Arrow keys to navigate between images in a generation, between sessions, etc. | Low | Power-user feature that makes rapid inspection much faster |
| **Dark mode** | Developer preference; especially relevant when viewing images (dark background makes colors pop) | Low | CSS variable-based theming; dark mode is arguably better default for image inspection |
| **Copy document path / ID** | Quick copy of Firestore document path or user ID for debugging in Firebase Console | Low | Click-to-copy buttons on IDs and paths |
| **Direct link to Firebase Console** | One-click link to view the same document in the Firebase Console | Low | Constructed URL: console.firebase.google.com/project/{id}/firestore/data/{path} |
| **Batch image gallery view** | View ALL generations across all sessions for a user in one scrollable gallery | Medium | Flattened view useful for seeing a user's complete output history |
| **Color-coded generation status** | Visual indicators for success/failure/pending states if applicable | Low | Badge or border color on generation cards |
| **Lazy image loading with blur-up** | Progressive image loading: blurred placeholder -> full image; feels polished | Medium | Requires generating blur hashes or using tiny thumbnails as placeholders |

## Anti-Features

Features to explicitly NOT build. This is a read-only developer tool for < 100 users. Scope discipline is critical.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Any write/edit/delete operations** | Explicitly read-only. Adding writes introduces risk of accidental data modification, requires confirmation dialogs, audit trails, etc. Massive scope increase for zero value | View data in dashboard, modify via Firebase Console when needed |
| **User authentication / role-based access** | < 100 users, developer-only tool. Auth adds complexity (login flow, session management, role definitions) for a tool that can just run locally or behind a VPN | Deploy behind network-level access control (VPN, Cloudflare Access, or just run locally) |
| **Real-time data subscriptions** | Firestore onSnapshot adds complexity (connection management, listener cleanup, real-time UI updates). Data doesn't change frequently enough to justify it | Fetch-on-navigate with optional manual refresh button |
| **Data export (CSV, JSON)** | Scope creep. Firebase Console and Firefoo already do this well | Link to Firebase Console for export needs |
| **Charts and analytics** | This is a data browser, not a BI tool. Building charts means choosing a charting library, designing visualizations, aggregating data -- all tangential to the core mission | Simple count/stat numbers are sufficient. Use BigQuery or dedicated analytics for trends |
| **Pagination for user list** | < 100 users. Pagination adds state management complexity (page tracking, URL params) for no benefit | Load all users in one query. Client-side filtering is sufficient |
| **Full-text search backend** | No need for Algolia/Elasticsearch for < 100 users | Client-side filtering with simple string matching |
| **Notification system** | No one needs to be notified about anything in a read-only viewer | Not applicable |
| **Caching layer (Redis, etc.)** | < 100 users means < 100 user documents and a few hundred sessions. Firestore handles this fine without caching infrastructure | Rely on browser caching and Firestore's built-in caching |
| **Mobile-responsive design** | Developer tool used on desktop. Mobile layout work for something no one will use on a phone | Support 1280px+ screens only. Don't waste time on mobile breakpoints |
| **Internationalization (i18n)** | Internal developer tool with a known user base | English only |
| **Image processing / manipulation** | View images, don't transform them. Adding crop/resize/filter is pure scope creep | Display images as-is from Storage |
| **User-facing settings / preferences** | Persist dark mode toggle in localStorage at most. No settings page, no preference database | Single localStorage key for theme if dark mode is built |

## Feature Dependencies

```
User List (entry point)
  |-> User Search/Filter (enhances User List)
  |-> User Detail View (requires User List)
       |-> Session List (requires User Detail)
       |    |-> Session Timeline (enhances Session List)
       |-> Generation Count (aggregated on User Detail and User List)
       |-> Batch Image Gallery (requires User Detail + all Sessions loaded)
       |
       |-> Session Detail View (requires Session List)
            |-> Source Image Display (requires Session Detail)
            |-> Selected Assets Display (requires Session Detail)
            |-> Generation Detail (requires Session Detail)
            |    |-> Prompt Text (part of Generation Detail)
            |    |-> Generated Images Grid (part of Generation Detail)
            |    |-> Prompt Search (requires Generation Detail data)
            |
            |-> Pipeline View: source -> assets -> generations (requires all above)
            |-> Side-by-Side Comparison (requires image display infrastructure)

Image Infrastructure (cross-cutting)
  |-> Thumbnail Loading (base requirement)
  |-> Lightbox / Full-size Viewer (requires thumbnails)
  |-> Zoom + Pan (enhances Lightbox)
  |-> Keyboard Navigation (enhances Lightbox)
  |-> Lazy Loading with Blur-up (enhances Thumbnail Loading)

Navigation (cross-cutting)
  |-> Breadcrumbs (requires routing hierarchy)
  |-> Loading States (all views)
  |-> Error States (all views)
```

## MVP Recommendation

For MVP, build the complete navigation spine with basic image viewing:

**Must ship (Phase 1 -- the tool is useless without these):**
1. User list with search/filter and generation counts
2. User detail view with session list
3. Session detail view showing source image, selected assets, and all generations
4. Generation detail with prompt text and 10-image grid
5. Lightbox for full-size image viewing
6. Breadcrumb navigation
7. Loading and error states

**High-value additions (Phase 2 -- makes it pleasant):**
1. Pipeline view (source -> assets -> generated results visual flow)
2. Dark mode (better for image inspection, makes it feel polished)
3. Side-by-side image comparison
4. Image zoom with pan in lightbox
5. Quick stats on home page
6. Copy document path / Firebase Console links

**Defer to post-MVP or never:**
- Prompt search across all generations (nice but not blocking)
- Session timeline visualization (cosmetic)
- Batch gallery view (can be added later if needed)
- Lazy loading with blur-up (polish, not function)

## Sources

- [Firefoo - Firestore GUI Client](https://www.firefoo.com/) -- Feature reference for Firestore data browsing
- [Firestudio - Firestore GUI](https://firestudio.app/) -- Alternative Firestore viewer features
- [Retool Firebase Admin Panel](https://retool.com/use-case/firebase-admin-panel) -- Admin panel feature patterns
- [Firebase Admin Tool](https://firebaseadmin.com/) -- Desktop Firebase management features
- [Gallery Design Patterns - UI Patterns](https://ui-patterns.com/patterns/Gallery) -- Image gallery UX patterns
- [Dashboard Design Mistakes - Caspio](https://www.caspio.com/blog/web-dashboard-mistakes/) -- Dashboard anti-patterns
- [Dashboard Design Disasters - Raw Studio](https://raw.studio/blog/dashboard-design-disasters-6-ux-mistakes-you-cant-afford-to-make/) -- UX mistakes to avoid
- [The Hidden Complexity of Table Stakes Features](https://www.uptechstudio.com/blog/the-hidden-complexity-of-table-stakes-features/) -- Table stakes feature analysis
