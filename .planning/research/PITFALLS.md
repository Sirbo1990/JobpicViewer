# Domain Pitfalls

**Domain:** Read-only Firebase admin viewer / data browser (local developer tool)
**Project:** JobpicViewer (connecting to essence-prod)
**Researched:** 2026-03-12

---

## Critical Pitfalls

Mistakes that cause data loss, security breaches, or require rewrites.

### Pitfall 1: Admin SDK Bypasses Security Rules -- Accidental Writes to Production

**What goes wrong:** The Firebase Admin SDK is initialized with a service account that has **full read/write access** to your Firebase project. Security Rules do not apply to Admin SDK requests. A developer accidentally calling `.set()`, `.update()`, or `.delete()` -- or a bug in code that constructs a write operation -- will modify production data with zero guardrails.

**Why it happens:** Developers assume Firestore Security Rules protect against writes. They do not. The Admin SDK operates with full privilege regardless of rules. A single typo, a copy-pasted snippet from a tutorial, or an auto-import pulling in a write helper can silently mutate production.

**Consequences:** Production data corruption or deletion. For a product called "essence-prod" with user sessions and generated images, this could mean losing user work permanently.

**Warning signs:**
- Code imports or references to `set()`, `update()`, `delete()`, `add()`, `create()` on Firestore references
- No architectural boundary between "data access" and "data mutation" layers
- Service account has Owner or Editor IAM role

**Prevention (multi-layered):**
1. **IAM restriction (strongest):** Create a custom IAM role for the service account with ONLY read permissions: `datastore.entities.get`, `datastore.entities.list`, `storage.objects.get`, `storage.objects.list`. Omit all write permissions. This is enforced at the Google Cloud level and cannot be bypassed by application code.
2. **Application-layer wrapper:** Create a thin read-only Firestore client wrapper that only exposes `.get()`, `.list()`, and query methods. Never export the raw `admin.firestore()` reference.
3. **Dedicated service account:** Create a separate service account specifically for this viewer tool -- never reuse the production backend's service account which has write access.
4. **Code review gate:** Any PR touching Firebase access should be reviewed for write operations.

**Detection:** Search codebase for `\.set\(`, `\.update\(`, `\.delete\(`, `\.add\(`, `\.create\(` on Firestore references. Automated lint rule recommended.

**Phase relevance:** Must be addressed in Phase 1 (foundation/setup). This is a day-zero concern.

**Confidence:** HIGH -- based on [official Firebase documentation](https://firebase.blog/posts/2019/03/firebase-security-rules-admin-sdk-tips/) and [Firebase IAM roles](https://firebase.google.com/docs/projects/iam/roles).

---

### Pitfall 2: Service Account Key Committed to Git

**What goes wrong:** The Firebase service account JSON key file gets committed to version control. Even in a "local-only" tool, if the repo is ever pushed to GitHub (even briefly, even to a private repo), the key is compromised. Bots actively scan GitHub for service account keys.

**Why it happens:** Developer copies the key file into the project root for convenience. `.gitignore` isn't set up yet, or the file has an unexpected name that doesn't match the ignore pattern.

**Consequences:** Full access to production Firebase project by unauthorized parties. Google will often detect this and send alerts, but damage may already be done.

**Warning signs:**
- JSON files with `"type": "service_account"` in project directory
- No `.gitignore` entry for `*.json` service account files
- Key file referenced by relative path in code

**Prevention:**
1. **Store key outside project directory** (e.g., `~/.config/jobpic-viewer/serviceAccountKey.json`)
2. **Use environment variable** for the key path: `GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json`
3. **Add `.gitignore` entries immediately:** `*serviceAccount*.json`, `*firebase-adminsdk*.json`, `*.key.json`
4. **Use Application Default Credentials** instead of a key file where possible (e.g., `gcloud auth application-default login`)

**Phase relevance:** Must be addressed in Phase 1 (project setup). First file created after `package.json`.

**Confidence:** HIGH -- based on [Firebase security checklist](https://firebase.google.com/support/guides/security-checklist) and [Firebase Admin SDK setup docs](https://firebase.google.com/docs/admin/setup).

---

### Pitfall 3: Firebase Storage Signed URL Expiration Breaks Image Display

**What goes wrong:** Images from Firebase Storage display correctly at first, then break after the signed URL expires (max 7 days, often set to minutes or hours). The viewer shows broken images with no indication of why.

**Why it happens:** There are three types of Firebase Storage URLs, each with different lifetimes:
- **Persistent download URLs** (via `getDownloadURL()`): Long-lived, contain a token. Work until token is revoked.
- **Signed URLs** (via `getSignedUrl()`): Expire after a set duration (max 7 days). Most tutorials use these.
- **Public URLs**: Only work if Storage bucket has public access enabled.

Developers often use signed URLs because that's what Admin SDK tutorials show, without realizing they expire.

**Consequences:** Broken images across the dashboard. Users see the viewer as unreliable. If URLs are cached or stored, they silently become invalid.

**Warning signs:**
- Images load on first view but fail on refresh hours later
- Network tab shows 403 or `SignatureDoesNotMatch` errors on image requests
- Using `getSignedUrl()` with short expiration times

**Prevention:**
1. **Prefer persistent download URLs** if images already have download tokens (check if Firestore documents store `downloadURL` fields -- these are likely persistent URLs).
2. **If using signed URLs**, generate them on-demand with reasonable expiration (e.g., 1 hour) and refresh them when the viewer page loads.
3. **Never cache signed URLs** in application state beyond their expiration window.
4. **Add error handling on `<img>` tags** that detects load failures and re-fetches the URL.

**Additional gotcha:** Even with signed URLs, custom metadata (including download tokens) is exposed via HTTP response headers. This is a minor information leak but not a practical concern for a local developer tool.

**Phase relevance:** Must be addressed in the phase that implements image display. Design the URL strategy before building the image grid.

**Confidence:** HIGH -- based on [Firebase Storage download URL guide](https://www.sentinelstand.com/article/guide-to-firebase-storage-download-urls-tokens) and [Google Cloud signed URL docs](https://docs.google.com/storage/docs/access-control/signed-urls).

---

## Moderate Pitfalls

Mistakes that cause performance issues, unexpected costs, or significant rework.

### Pitfall 4: Offset Pagination Causes Billing Explosion

**What goes wrong:** Using Firestore's `.offset(N)` for pagination reads and bills for ALL documents up to the offset, not just the page you want. Browsing to page 100 of a collection (at 20 items/page) reads 2,000 documents but only displays 20.

**Why it happens:** Developers implement standard offset-based pagination (common in SQL databases) without understanding Firestore's billing model. Firestore indexes require reading through all preceding documents to reach the offset.

**Consequences:**
- A developer casually browsing collections could generate thousands of unnecessary reads
- At $0.03 per 100K reads this won't bankrupt you, but it adds up with frequent use
- Performance degrades significantly: page 100 takes noticeably longer than page 1

**Warning signs:**
- Using `.offset()` in any Firestore query
- Page load times increase as you paginate deeper
- Firestore usage dashboard shows reads far exceeding displayed documents

**Prevention:**
1. **Use cursor-based pagination exclusively:** `.startAfter(lastVisibleDocument)` with `.limit(pageSize)`
2. **Paginate on a stable, indexed field** like `createdAt` timestamp or document ID
3. **Keep page sizes reasonable** (20-50 documents)
4. **Accept the tradeoff:** Cursor pagination means no "jump to page N" -- only next/previous. This is acceptable for an admin viewer.

**Phase relevance:** Address when building collection browsing UI. Implement cursor pagination from the start -- retrofitting is painful.

**Confidence:** HIGH -- based on [Firestore pricing docs](https://firebase.google.com/docs/firestore/pricing) and [Firestore pagination guide](https://fireship.io/lessons/firestore-pagination-guide/).

---

### Pitfall 5: Realtime Listeners on Large Collections Cause Memory and Cost Issues

**What goes wrong:** Using `onSnapshot()` realtime listeners on large collections (thousands of documents) causes the initial snapshot to load ALL matching documents into memory, consuming bandwidth and billing for every document read. Subsequent updates re-fire for every change.

**Why it happens:** Realtime listeners feel natural for a "live dashboard." But for a read-only admin viewer, you rarely need live updates -- you need point-in-time snapshots.

**Consequences:**
- Browser tab memory grows unboundedly as listener accumulates changes
- Firestore reads accumulate continuously while the tab is open (the Firebase Console itself has this problem)
- With 10-15+ simultaneous listeners, browser tabs can crash

**Warning signs:**
- Memory usage grows over time while dashboard is idle
- Firestore usage spikes while dashboard is open, even without user interaction
- Using `onSnapshot()` instead of `.get()`

**Prevention:**
1. **Default to `.get()` (one-time fetch)** for all queries. This is a read-only viewer -- realtime is rarely needed.
2. **Add a manual "Refresh" button** instead of automatic live updates.
3. **If realtime is desired for specific views**, scope listeners to small result sets (single document or small filtered queries) and detach them on navigation.
4. **Set reasonable `.limit()` on all queries** -- never query an entire collection.

**Phase relevance:** Core architecture decision. Establish the one-time-fetch pattern in Phase 1 and enforce it.

**Confidence:** HIGH -- based on [Firebase JS SDK memory leak issue #4416](https://github.com/firebase/firebase-js-sdk/issues/4416) and [Firestore billing docs](https://firebase.google.com/docs/firestore/pricing).

---

### Pitfall 6: Fetching Entire Documents When You Need Subset of Fields

**What goes wrong:** Firestore bills per document read, and each document is transferred in full. If documents in the `generations` or `sessions` collections are large (containing embedded image data, large metadata objects, or arrays), fetching full documents for a list view wastes bandwidth and slows rendering.

**Why it happens:** Firestore does not support field-level projection in the same way SQL does. The common pattern is to fetch entire documents. Developers build list views that fetch full documents when they only need 3-4 fields for the table row.

**Consequences:**
- Slow list rendering due to large payloads
- Excessive memory usage in the browser
- Poor perceived performance

**Warning signs:**
- Document sizes over 10KB (check in Firebase Console)
- List views that feel sluggish despite small page sizes
- Network waterfall shows large response payloads for list queries

**Prevention:**
1. **Use Firestore's `select()` (field mask)** in Admin SDK queries to fetch only the fields needed for list views: `collection.select('name', 'createdAt', 'status').get()`
2. **Implement a detail-on-click pattern:** List view fetches minimal fields; clicking a row fetches the full document.
3. **Understand document structure first:** Before building UI, audit the actual document sizes and structures in each collection.

**Phase relevance:** Address when building collection list views. Design the list-vs-detail data fetching strategy early.

**Confidence:** MEDIUM -- `select()` availability in Admin SDK verified via [Firebase Admin SDK docs](https://firebase.google.com/docs/firestore/query-data/get-data), but field-level billing nuances may vary.

---

### Pitfall 7: Multiple Firebase App Initializations

**What goes wrong:** Calling `admin.initializeApp()` multiple times (e.g., on hot module reload during development, or in multiple modules) throws "The default Firebase app already exists" error and crashes the app.

**Why it happens:** In development with hot reloading (Next.js, Vite), module-level initialization code runs multiple times. Each re-execution tries to initialize a new Firebase app.

**Consequences:** App crashes on hot reload during development, disrupting the development workflow constantly.

**Warning signs:**
- "Firebase app already exists" errors in console
- App crashes when saving files during development
- Multiple Firebase connections visible in network tab

**Prevention:**
1. **Guard initialization:**
   ```typescript
   const app = admin.apps.length > 0
     ? admin.apps[0]
     : admin.initializeApp(config);
   ```
2. **Singleton pattern:** Create a single `firebase.ts` module that exports the initialized app, and import it everywhere.
3. **Named apps for testing:** If you need multiple connections (e.g., to different projects), use named apps: `admin.initializeApp(config, 'viewer')`.

**Phase relevance:** Address in Phase 1 (Firebase connection setup). Get this right from the first line of Firebase code.

**Confidence:** HIGH -- this is an extremely well-documented and frequently encountered issue.

---

## Minor Pitfalls

Mistakes that cause annoyance or small delays but are easily fixable.

### Pitfall 8: Not Handling Missing or Deleted Documents Gracefully

**What goes wrong:** The viewer crashes or shows blank screens when a Firestore document reference points to a deleted document, or when a user/session/generation has been removed from the database.

**Why it happens:** Code assumes `.get()` always returns data. In production databases, data gets deleted, references become stale, and edge cases abound.

**Prevention:**
- Always check `snapshot.exists` before accessing `snapshot.data()`
- Show clear "Document not found" states in the UI
- Handle broken cross-references gracefully (e.g., a session referencing a deleted user)

**Phase relevance:** Implement from the start as a coding standard.

**Confidence:** HIGH.

---

### Pitfall 9: Ignoring Firestore Timestamp Serialization

**What goes wrong:** Firestore Timestamp objects don't serialize to JSON cleanly. Passing them directly to a frontend framework (React, etc.) causes "not serializable" errors or displays `[object Object]` instead of dates.

**Why it happens:** Firestore stores dates as `Timestamp` objects with `seconds` and `nanoseconds` fields, not as JavaScript `Date` objects or ISO strings.

**Prevention:**
- Convert Timestamps to JavaScript Dates or ISO strings at the data access layer: `timestamp.toDate()` or `timestamp.toDate().toISOString()`
- Create a serialization utility that transforms all Timestamps in a document before passing to the UI
- If using Next.js, handle this in `getServerSideProps` or API routes before sending to client

**Phase relevance:** Address when building the data access layer. Centralize the conversion.

**Confidence:** HIGH.

---

### Pitfall 10: Building a Generic "Firebase Explorer" Instead of a Purpose-Built Viewer

**What goes wrong:** Developers start building a general-purpose Firestore browser (like the Firebase Console) instead of a focused viewer for their specific collections (users, sessions, generations). Scope creeps dramatically.

**Why it happens:** It feels elegant to build a generic tree browser. But generic approaches require handling arbitrary document structures, recursive subcollections, unknown field types, and flexible querying -- all of which are complex.

**Consequences:** Weeks of work building a generic browser when a purpose-built dashboard with 3-4 hardcoded collection views would take days.

**Prevention:**
1. **Hardcode your collection structure:** Build specific views for `users`, `sessions`, `generations` -- not a generic collection browser.
2. **Use the Firebase Console for ad-hoc exploration:** It already exists and is free.
3. **Focus on what the Console can't do:** Cross-collection views (e.g., "show me this user's sessions with their generated images"), image previews, custom filtering.

**Phase relevance:** Architecture decision in Phase 1. Resist the urge to generalize.

**Confidence:** HIGH -- this is a universal software engineering pitfall, amplified in the Firebase domain.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Project Setup / Firebase Connection | Service account key leak (Pitfall 2), Multiple init (Pitfall 7) | .gitignore first, singleton pattern for Firebase init |
| IAM / Service Account Config | Admin SDK full write access (Pitfall 1) | Create read-only custom IAM role before writing any app code |
| Data Fetching Layer | Realtime listeners (Pitfall 5), Missing select() (Pitfall 6) | Default to .get(), use select() for list views |
| Collection Browsing UI | Offset pagination (Pitfall 4), Full doc fetching (Pitfall 6) | Cursor pagination from day one, list/detail pattern |
| Image Display | Signed URL expiration (Pitfall 3) | Determine URL type stored in Firestore before coding image display |
| Data Rendering | Timestamp serialization (Pitfall 9), Missing docs (Pitfall 8) | Centralized serialization layer, null-safe access patterns |
| Scope / Architecture | Generic browser trap (Pitfall 10) | Hardcode known collections, build purpose-specific views |

---

## Summary: Top 3 Things to Get Right on Day One

1. **Read-only IAM role for the service account.** This is the only true guardrail against accidental production writes. Application-layer protections are defense-in-depth, not primary defense.

2. **One-time fetches (.get()), not realtime listeners (.onSnapshot()).** This is a viewer, not a live dashboard. The simplicity and cost savings are significant.

3. **Purpose-built views for known collections, not a generic browser.** You know the schema. Use that knowledge. Let the Firebase Console handle ad-hoc exploration.

---

## Sources

- [Firebase Security Rules and Admin SDK Tips](https://firebase.blog/posts/2019/03/firebase-security-rules-admin-sdk-tips/) -- Admin SDK bypasses rules
- [Firebase IAM Roles](https://firebase.google.com/docs/projects/iam/roles) -- Role-based access control
- [Firebase Security Checklist](https://firebase.google.com/support/guides/security-checklist) -- Key management
- [Firebase Admin SDK Setup](https://firebase.google.com/docs/admin/setup) -- Initialization patterns
- [Guide to Firebase Storage Download URLs](https://www.sentinelstand.com/article/guide-to-firebase-storage-download-urls-tokens) -- URL types and expiration
- [Firestore Pricing](https://firebase.google.com/docs/firestore/pricing) -- Read operation billing
- [Firestore Pagination Guide](https://fireship.io/lessons/firestore-pagination-guide/) -- Cursor vs offset
- [Firebase JS SDK Memory Issue #4416](https://github.com/firebase/firebase-js-sdk/issues/4416) -- Listener memory leaks
- [Firebase IAM Permissions](https://firebase.google.com/docs/projects/iam/permissions) -- Custom role creation
