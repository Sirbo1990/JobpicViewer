# Architecture Patterns

**Domain:** Read-only Firebase admin viewer dashboard (React)
**Researched:** 2026-03-12

## Recommended Architecture

Three-layer architecture: **Firebase Services** -> **Custom Hooks** -> **React Components**

```
+------------------------------------------------------------------+
|                        React Components                          |
|  +------------------+  +------------------+  +-----------------+ |
|  |   UserListPage   |  | UserDetailPage   |  | SessionDetail   | |
|  |  (search, list)  |  | (profile, stats) |  | (pipeline view) | |
|  +--------+---------+  +--------+---------+  +--------+--------+ |
|           |                      |                     |          |
+------------------------------------------------------------------+
            |                      |                     |
+------------------------------------------------------------------+
|                     Custom React Hooks                           |
|  +------------------+  +------------------+  +-----------------+ |
|  |   useUsers()     |  | useUser(id)      |  | useSessions(id) | |
|  | useUserSearch(q) |  | useGenCount(id)  |  | useSession(id)  | |
|  +--------+---------+  +--------+---------+  | useGens(sessId) | |
|           |                      |            +--------+--------+ |
+------------------------------------------------------------------+
            |                      |                     |
+------------------------------------------------------------------+
|                    Firebase Service Layer                        |
|  +----------------------------+  +----------------------------+  |
|  |     firestoreService       |  |     storageService         |  |
|  | - getUsers()               |  | - getImageURL(path)        |  |
|  | - getUser(id)              |  |   (calls getDownloadURL)   |  |
|  | - searchUsers(query)       |  |                            |  |
|  | - getSessions(userId)      |  |                            |  |
|  | - getSession(id)           |  |                            |  |
|  | - getGenerations(sessId)   |  |                            |  |
|  | - getGenerationCount(uid)  |  |                            |  |
|  +-------------+--------------+  +-------------+--------------+  |
|                |                               |                 |
+------------------------------------------------------------------+
                 |                               |
+------------------------------------------------------------------+
|                   Firebase SDK (initialized once)                 |
|  +----------------------------+  +----------------------------+  |
|  |   Firestore instance       |  |   Storage instance         |  |
|  |   (read-only queries)      |  |   (getDownloadURL only)    |  |
|  +----------------------------+  +----------------------------+  |
+------------------------------------------------------------------+
```

## Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| **Firebase Config** (`lib/firebase.ts`) | Initialize Firebase app, export Firestore + Storage instances | Nothing (pure initialization) |
| **Firestore Service** (`services/firestore.ts`) | All Firestore read queries; translates Firestore docs to typed objects | Firebase Config |
| **Storage Service** (`services/storage.ts`) | Resolves Storage paths to download URLs via `getDownloadURL` | Firebase Config |
| **Custom Hooks** (`hooks/useUsers.ts`, etc.) | Manage loading/error/data state; call services; expose clean API to components | Firestore Service, Storage Service |
| **Page Components** (`pages/`) | Route-level components; compose UI from smaller components; call hooks | Custom Hooks |
| **UI Components** (`components/`) | Presentational: UserCard, SessionCard, ImageGallery, SearchBar | Receive props only, no Firebase awareness |
| **Router** (`App.tsx`) | Route definitions, layout shell | Page Components |

### Boundary Rules

1. **Components never import Firebase SDK directly.** All Firebase access goes through the service layer.
2. **Services are plain async functions, not hooks.** They return promises, know nothing about React.
3. **Hooks bridge services and components.** They call services, manage `useState`/`useEffect`, and return `{ data, loading, error }`.
4. **UI components are "dumb."** They receive data via props. No hooks that touch Firebase.

## Data Flow

### Primary Flow: User List -> User Detail -> Session Detail

```
1. UserListPage mounts
   -> useUsers() hook fires
   -> firestoreService.getUsers() queries Firestore `users` collection
   -> Returns User[] with loading/error state
   -> UserListPage renders UserCard components

2. User clicks a UserCard
   -> Navigate to /users/:userId
   -> UserDetailPage mounts
   -> useUser(userId) fetches single user doc
   -> useSessions(userId) fetches subcollection or filtered collection
   -> useGenerationCount(userId) fetches count
   -> Renders profile info + SessionCard list

3. User clicks a SessionCard
   -> Navigate to /users/:userId/sessions/:sessionId
   -> SessionDetailPage mounts
   -> useSession(sessionId) fetches session doc
   -> useGenerations(sessionId) fetches generation docs
   -> For each generation: storageService.getImageURL(path) resolves image URLs
   -> Renders full pipeline: source image -> assets -> generated results + prompts
```

### Image Loading Flow

```
Generation doc in Firestore contains Storage path (e.g., "users/{uid}/sessions/{sid}/result_01.png")
   -> storageService.getImageURL(path) calls getDownloadURL(ref(storage, path))
   -> Returns HTTPS URL with auth token baked in
   -> <img src={url} /> renders the image
   -> URL is long-lived (no expiry concerns for local dev tool)
```

**Key insight:** Since this is a local dev tool with no public users, we use Firebase client SDK `getDownloadURL()` directly -- no need for Cloud Functions or signed URLs. The Firebase client SDK handles auth tokens automatically. CORS must be configured on the Storage bucket to allow `localhost` access.

### Search Flow

```
SearchBar onChange -> debounce (300ms) -> useUserSearch(query)
   -> firestoreService.searchUsers(query)
   -> Client-side filter on fetched users (< 100 users, no need for server-side search)
   -> Returns filtered User[]
```

**Rationale for client-side search:** Firestore does not support full-text search natively. With < 100 users, fetching all users once and filtering client-side is simpler and faster than integrating Algolia or Typesense. If the user base grows past ~500, revisit this.

## Patterns to Follow

### Pattern 1: Service Layer with Typed Returns

**What:** Thin service functions that query Firestore and return typed TypeScript objects. Keep all Firestore-specific code (collection references, query builders, doc snapshots) isolated here.

**Why:** If the Firestore schema changes or you switch to a different backend, only the service layer changes. Components and hooks stay untouched.

```typescript
// services/firestore.ts
import { collection, getDocs, doc, getDoc, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { User, Session, Generation } from '../types';

export async function getUsers(): Promise<User[]> {
  const snapshot = await getDocs(collection(db, 'users'));
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as User));
}

export async function getSessions(userId: string): Promise<Session[]> {
  // Depends on actual Firestore structure -- subcollection or filtered collection
  const snapshot = await getDocs(collection(db, 'users', userId, 'sessions'));
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Session));
}
```

### Pattern 2: Custom Hook with Loading/Error/Data Triple

**What:** Every data-fetching hook returns `{ data, loading, error }`. Components never handle raw promises.

```typescript
// hooks/useUsers.ts
import { useState, useEffect } from 'react';
import { getUsers } from '../services/firestore';
import type { User } from '../types';

export function useUsers() {
  const [data, setData] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    getUsers()
      .then(setData)
      .catch(setError)
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}
```

### Pattern 3: One-Time Fetch, Not Real-Time

**What:** Use `getDocs` / `getDoc` (one-time reads) rather than `onSnapshot` (real-time listeners).

**Why:** This is a read-only viewer. The developer manually navigates to see data. Real-time listeners add complexity (subscription management, cleanup) with no benefit -- the developer can refresh the page if data changes. One-time fetches are simpler and cheaper on the Firebase quota.

### Pattern 4: Lazy Image URL Resolution

**What:** Resolve Storage download URLs only when an image component is about to render, not when fetching the Firestore document.

**Why:** A session might have 10+ generated images. Resolving all URLs upfront creates unnecessary latency. Instead, each `<FirebaseImage path={storagePath} />` component resolves its own URL on mount.

```typescript
// components/FirebaseImage.tsx
function FirebaseImage({ path, alt }: { path: string; alt: string }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    storageService.getImageURL(path).then(setUrl);
  }, [path]);

  if (!url) return <Skeleton />;
  return <img src={url} alt={alt} />;
}
```

## Anti-Patterns to Avoid

### Anti-Pattern 1: Firebase SDK in Components

**What:** Importing `firebase/firestore` directly in React components.

**Why bad:** Couples every component to Firebase. Makes testing hard. Schema changes ripple through entire codebase.

**Instead:** All Firebase calls go through the service layer. Components only know about typed data.

### Anti-Pattern 2: Real-Time Listeners for Read-Only Data

**What:** Using `onSnapshot` everywhere "just in case."

**Why bad:** Creates subscription management complexity (cleanup, memory leaks). For a local dev tool showing mostly-static data, adds no value.

**Instead:** One-time fetches with `getDocs`/`getDoc`. The developer can refresh if needed.

### Anti-Pattern 3: Fetching Everything Upfront

**What:** Loading all users, all sessions, all generations, all images on initial page load.

**Why bad:** Even with < 100 users, loading all nested data creates a slow initial experience and unnecessary Firebase reads.

**Instead:** Fetch progressively as the user navigates deeper: users list -> user detail (sessions) -> session detail (generations + images).

### Anti-Pattern 4: Storing Download URLs in State Management

**What:** Using a global store (Redux, Zustand) to cache all resolved image URLs.

**Why bad:** Overkill for a local dev tool. Download URLs from Firebase are long-lived and the browser caches images naturally.

**Instead:** Let each `FirebaseImage` component resolve its own URL. Browser HTTP caching handles the rest.

## Suggested File Structure

```
src/
  lib/
    firebase.ts              # Firebase app init, export db + storage
  types/
    index.ts                 # User, Session, Generation type definitions
  services/
    firestore.ts             # All Firestore read operations
    storage.ts               # getDownloadURL wrapper
  hooks/
    useUsers.ts              # useUsers(), useUserSearch()
    useUser.ts               # useUser(id)
    useSessions.ts           # useSessions(userId)
    useSession.ts            # useSession(sessionId)
    useGenerations.ts        # useGenerations(sessionId)
  components/
    Layout.tsx               # App shell: sidebar/header
    UserCard.tsx             # User list item
    SessionCard.tsx          # Session list item
    GenerationCard.tsx       # Single generation: images + prompt
    FirebaseImage.tsx        # Lazy image loader from Storage path
    SearchBar.tsx            # Debounced search input
    LoadingState.tsx         # Skeleton / spinner
    ErrorState.tsx           # Error display
  pages/
    UserListPage.tsx         # /users - list + search
    UserDetailPage.tsx       # /users/:id - profile + sessions
    SessionDetailPage.tsx    # /users/:id/sessions/:sid - full pipeline
  App.tsx                    # Router + Layout
  main.tsx                   # Entry point
```

## Build Order (Dependencies)

The architecture has clear dependency layers that dictate build order:

```
Phase 1: Foundation (no dependencies)
  1. Firebase config (lib/firebase.ts)
  2. TypeScript types (types/index.ts)
  3. Router skeleton (App.tsx with empty routes)

Phase 2: Service Layer (depends on Phase 1)
  4. Firestore service (services/firestore.ts)
  5. Storage service (services/storage.ts)
  -- Can be validated independently with console.log --

Phase 3: Hooks (depends on Phase 2)
  6. useUsers hook
  7. useUser, useSessions hooks
  8. useGenerations hook

Phase 4: Core UI (depends on Phase 3)
  9.  Layout shell
  10. UserListPage + UserCard
  11. SearchBar integration

Phase 5: Detail Views (depends on Phase 4)
  12. UserDetailPage + SessionCard
  13. SessionDetailPage + GenerationCard + FirebaseImage
  14. Full pipeline visualization (source -> assets -> results)
```

**Critical path:** Firebase config must be verified working (correct credentials, CORS configured) before anything else. If Firebase connection fails, nothing works.

## Technology Decisions (Architecture-Relevant)

| Decision | Choice | Rationale |
|----------|--------|-----------|
| State management | None (local state + hooks) | < 100 users, no shared state needs. React's built-in state is sufficient. |
| Data fetching | Custom hooks over react-query/SWR | Simple one-time fetches don't need caching/revalidation libraries. Reduces dependencies. |
| Routing | React Router v6+ | Standard choice, supports nested routes matching the User -> Session -> Generation hierarchy. |
| Image loading | Lazy per-component resolution | Avoids upfront URL resolution overhead. Browser caches naturally. |
| Search | Client-side filter | < 100 users makes server-side search unnecessary. Firestore lacks native full-text search. |
| Firebase SDK | Modular v9+ (tree-shakeable imports) | Smaller bundle, current best practice. Use `import { getFirestore } from 'firebase/firestore'` not `firebase.firestore()`. |

## CORS Configuration Requirement

Firebase Storage requires CORS configuration for browser-based access. This must be set up before image loading will work.

```json
[
  {
    "origin": ["http://localhost:5173", "http://localhost:3000"],
    "method": ["GET"],
    "maxAgeSeconds": 3600
  }
]
```

Applied via: `gsutil cors set cors.json gs://essence-prod.appspot.com`

This is a **Phase 1 blocker** -- if CORS is not configured, image loading will silently fail.

## Sources

- [Firebase Storage download files docs](https://firebase.google.com/docs/storage/web/download-files) -- getDownloadURL API reference (HIGH confidence)
- [Firebase Storage download URLs and tokens guide](https://www.sentinelstand.com/article/guide-to-firebase-storage-download-urls-tokens) -- URL types and security considerations (MEDIUM confidence)
- [Firestore data model docs](https://firebase.google.com/docs/firestore/data-model) -- collections/subcollections structure (HIGH confidence)
- [React Firebase Hooks patterns](https://dev.to/itselftools/seamlessly-fetch-data-in-real-time-with-firebase-and-react-hooks-2g5) -- custom hook patterns (MEDIUM confidence)
- [react-firebase-hooks library](https://www.npmjs.com/package/react-firebase-hooks) -- existing hook abstractions (MEDIUM confidence)
- [Firebase web SDK setup](https://firebase.google.com/docs/web/setup) -- modular SDK v9+ patterns (HIGH confidence)
