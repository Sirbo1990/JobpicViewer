# Requirements: JobpicViewer

**Defined:** 2026-03-12
**Core Value:** See any user's complete generation pipeline (source image → assets → results + prompts) without clicking through Firebase console.

## v1 Requirements

### Navigation

- [x] **NAV-01**: User can view a list of all registered users
- [x] **NAV-02**: User can search users by email or display name
- [x] **NAV-03**: User can view a user's detail page showing profile data (email, name, signup date, auth status, credits)
- [x] **NAV-04**: User can view a list of sessions for a specific user
- [x] **NAV-05**: User can click into a session to see its full detail (images load only on click, not preloaded)

### Session & Pipeline

- [x] **SESS-01**: Session detail shows the source/original uploaded photo
- [x] **SESS-02**: Session detail shows the selected outfit and scene presets
- [x] **SESS-03**: Session detail shows the prompt text used for generation
- [x] **SESS-04**: Session detail shows all generated result images in a grid
- [x] **SESS-05**: Session detail shows session status and metadata (date, credits used)

### Images

- [x] **IMG-01**: Result images displayed in a responsive grid layout
- [x] **IMG-02**: Clicking an image opens a lightbox/fullscreen view
- [x] **IMG-03**: Images load from Firebase Storage persistent download URLs

### Polish

- [x] **POL-01**: Dark mode theme
- [x] **POL-02**: Stats overview (total users, total sessions, total generations)
- [x] **POL-03**: Quick links to open any document/user in Firebase Console
- [x] **POL-04**: Copy-to-clipboard for user IDs, emails, and image URLs

### Infrastructure

- [x] **INFRA-01**: Connects to Firebase `essence-prod` via Admin SDK (server-side)
- [x] **INFRA-02**: Strictly read-only — zero write operations
- [x] **INFRA-03**: Runs on local dev server (Next.js dev mode)

## v2 Requirements

### Navigation Enhancements

- **NAV-06**: Breadcrumb navigation (Users > User > Session)
- **NAV-07**: Transaction history view per user

### Image Enhancements

- **IMG-04**: Side-by-side comparison (source photo vs generated results)
- **IMG-05**: Image zoom/pan for detail inspection

## Out of Scope

| Feature | Reason |
|---------|--------|
| Write operations to Firebase | Backend is production and sacred — read-only only |
| Deployment / hosting | Local dev server is sufficient for developer-only tool |
| Authentication for the viewer | Single developer use, no need for login |
| Mobile-responsive design | Desktop-only developer tool |
| Real-time listeners | One-time fetches are simpler and cheaper for read-only use |
| Generic Firebase browser | Purpose-built views for known collections, not a generic tool |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| INFRA-01 | Phase 1 | Complete |
| INFRA-02 | Phase 1 | Complete |
| INFRA-03 | Phase 1 | Complete |
| NAV-01 | Phase 2 | Complete |
| NAV-02 | Phase 2 | Complete |
| NAV-03 | Phase 2 | Complete |
| NAV-04 | Phase 2 | Complete |
| NAV-05 | Phase 2 | Complete |
| SESS-01 | Phase 3 | Complete |
| SESS-02 | Phase 3 | Complete |
| SESS-03 | Phase 3 | Complete |
| SESS-04 | Phase 3 | Complete |
| SESS-05 | Phase 3 | Complete |
| IMG-01 | Phase 3 | Complete |
| IMG-02 | Phase 3 | Complete |
| IMG-03 | Phase 3 | Complete |
| POL-01 | Phase 4 | Complete |
| POL-02 | Phase 4 | Complete |
| POL-03 | Phase 4 | Complete |
| POL-04 | Phase 4 | Complete |

**Coverage:**
- v1 requirements: 20 total
- Mapped to phases: 20
- Unmapped: 0 ✓

---
*Requirements defined: 2026-03-12*
*Last updated: 2026-03-12 after Phase 4 completion*
