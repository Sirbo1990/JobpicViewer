# JobpicViewer

## What This Is

A read-only developer dashboard that connects to the Essence production Firebase backend (`essence-prod`) and provides a clean, visually pleasing way to browse users, their sessions, uploaded images, and AI-generated portrait results. Runs locally on a dev server — for the developer only, not end users.

## Core Value

See any user's complete generation pipeline (source image → assets → results + prompts) without clicking through Firebase console.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] User list with search functionality
- [ ] User detail view showing profile data (email, display name, signup date, auth status)
- [ ] Session list per user, organized chronologically
- [ ] Session detail showing full pipeline: source image → selected assets → 10 generated results
- [ ] Prompt text displayed for each generation
- [ ] Generation count per user
- [ ] Images rendered from Firebase Storage (source uploads + generated results)
- [ ] Visually pleasing, well-organized UI/UX
- [ ] Runs locally on dev server
- [ ] Strictly read-only — zero writes to Firebase

### Out of Scope

- Deployment / hosting — local dev server is sufficient
- Any write operations to Firebase — the backend is sacred
- User authentication for the viewer app — it's just for the developer
- Editing or managing user data
- Analytics or reporting dashboards
- Mobile-responsive design — desktop-only is fine

## Context

- The main app ("Essence" / "Jobpic") is a production image generation service where users register, upload a photo, select assets, and generate 10 professional AI portraits per session
- Backend is Firebase (Firestore + Storage) at project `essence-prod`
- Current user base is < 100 users
- The developer currently browses Firebase console manually which is tedious — this app replaces that workflow
- Firebase credentials/permissions are available for read access

## Constraints

- **Data source**: Firebase `essence-prod` — read-only access, no schema changes
- **Environment**: Local dev server only, no deployment infrastructure needed
- **Data model**: Must discover and adapt to existing Firestore collections/subcollections and Storage structure as-is
- **UI quality**: Must be visually pleasing with good UX despite being a developer tool

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Read-only access | Firebase backend is production and must not be modified | — Pending |
| Local dev server only | No need for deployment, developer-only tool | — Pending |
| Research Firebase structure first | Must understand existing collections before building | — Pending |

---
*Last updated: 2026-03-12 after initialization*
