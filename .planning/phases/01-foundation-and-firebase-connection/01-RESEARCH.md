# Phase 1: Foundation and Firebase Connection - Research

**Researched:** 2026-03-12
**Domain:** Next.js 15 App Router + Firebase Admin SDK + shadcn/ui scaffolding
**Confidence:** HIGH

## Summary

Phase 1 establishes the project scaffold (Next.js 15, TypeScript, Tailwind CSS 4, shadcn/ui) and a secure, read-only Firebase Admin SDK connection to the `essence-prod` Firestore database. The phase must produce a running dev server that can retrieve and display Firestore data, with zero write operations in the codebase.

The standard approach is: scaffold with `create-next-app`, initialize shadcn/ui, install `firebase-admin`, create a singleton Admin SDK initialization module guarded by `import "server-only"`, build typed Firestore read services, and verify the connection with a test page that renders live data.

**Primary recommendation:** Use `firebase-admin` with the `admin.firestore()` chaining API (not the modular client SDK API), wrap it in a singleton with `import "server-only"`, store credentials as individual env vars in `.env.local` (not the JSON key file), and add `firebase-admin` to `serverExternalPackages` in `next.config.ts`.

## Standard Stack

The established libraries/tools for this phase:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 15.x (latest stable) | Full-stack React framework with App Router | Server Components run firebase-admin natively; no separate backend needed |
| React | 19.x | UI library | Ships with Next.js 15 |
| TypeScript | 5.x | Type safety | Ships with Next.js; Firebase types are excellent |
| firebase-admin | 13.x | Server-side Firebase access | Full Firestore read access via service account; runs only on server |
| Tailwind CSS | 4.x | Utility-first CSS | Ships with create-next-app; CSS-first config via `@theme` directive |
| shadcn/ui | latest (CLI v4) | Component library (copy-paste, not dependency) | Standard for React dashboards; built on Radix UI |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| server-only | latest | Build-time guard against client imports | Import at top of any file containing firebase-admin code |
| Lucide React | latest | Icons | Default icon library for shadcn/ui |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| firebase-admin env vars | JSON key file import | Env vars are safer (no file to accidentally commit); JSON file requires .gitignore vigilance |
| server-only package | Manual "use server" directives | server-only gives build-time errors; "use server" only marks server actions, doesn't prevent imports |

**Installation:**
```bash
# 1. Create Next.js project (accept defaults: TypeScript, Tailwind, ESLint, App Router, Turbopack, src/)
npx create-next-app@latest jobpic-viewer --typescript --tailwind --eslint --app --src-dir --turbopack

# 2. Install firebase-admin and server-only guard
npm install firebase-admin server-only

# 3. Initialize shadcn/ui (auto-detects Tailwind v4)
npx shadcn@latest init

# 4. Add initial shadcn/ui components
npx shadcn@latest add button card skeleton
```

## Architecture Patterns

### Recommended Project Structure (Phase 1 scope)
```
src/
  app/
    layout.tsx           # Root layout with metadata
    page.tsx             # Home page (redirect or dashboard landing)
    test/
      page.tsx           # Test page to verify Firebase connection
    globals.css          # Tailwind imports + shadcn/ui theme
  lib/
    firebase-admin.ts    # Admin SDK singleton (import "server-only")
  services/
    firestore.ts         # Read-only Firestore service functions
  types/
    firebase.ts          # TypeScript interfaces for Firestore documents
  components/
    ui/                  # shadcn/ui components (auto-generated)
```

### Pattern 1: Firebase Admin SDK Singleton
**What:** Single initialization module that exports Firestore (and optionally Storage) instances, guarded by `import "server-only"` and the `admin.apps.length` check.
**When to use:** Always -- this is the only way to access Firebase in this project.
**Example:**
```typescript
// src/lib/firebase-admin.ts
// Source: https://firebase.google.com/docs/admin/setup + community patterns
import "server-only";
import admin from "firebase-admin";

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
}

const db = admin.firestore();
const storage = admin.storage();

export { db, storage };
```

### Pattern 2: Typed Firestore Service Layer (Read-Only)
**What:** Plain async functions that query Firestore and return typed objects. Only expose `get()` and query methods -- never `set()`, `update()`, `delete()`, `add()`.
**When to use:** Every Firestore access point.
**Example:**
```typescript
// src/services/firestore.ts
import "server-only";
import { db } from "@/lib/firebase-admin";
import type { User, Session } from "@/types/firebase";

export async function getUsers(): Promise<User[]> {
  const snapshot = await db.collection("users").get();
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as User[];
}

export async function getUser(uid: string): Promise<User | null> {
  const doc = await db.collection("users").doc(uid).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() } as User;
}

export async function getUserSessions(uid: string): Promise<Session[]> {
  const snapshot = await db
    .collection("users")
    .doc(uid)
    .collection("sessions")
    .orderBy("created_at", "desc")
    .get();
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Session[];
}
```

### Pattern 3: Server Component Data Fetching
**What:** Server Components call service functions directly at render time. No hooks, no useEffect, no client-side data fetching.
**When to use:** All data display pages.
**Example:**
```typescript
// src/app/test/page.tsx
import { getUsers } from "@/services/firestore";

export default async function TestPage() {
  const users = await getUsers();

  return (
    <div>
      <h1>Firebase Connection Test</h1>
      <p>Found {users.length} users</p>
      <ul>
        {users.map((user) => (
          <li key={user.id}>{user.email}</li>
        ))}
      </ul>
    </div>
  );
}
```

### Pattern 4: Timestamp Serialization at Service Layer
**What:** Convert Firestore `Timestamp` objects to serializable values (ISO strings or Date objects) in the service layer, before data reaches components.
**When to use:** Any field that contains a Firestore Timestamp.
**Example:**
```typescript
// In service layer
import { Timestamp } from "firebase-admin/firestore";

function serializeTimestamp(ts: Timestamp | undefined): string | null {
  if (!ts) return null;
  return ts.toDate().toISOString();
}

// Use when mapping documents:
// createdAt: serializeTimestamp(doc.data().createdAt),
```

### Anti-Patterns to Avoid
- **Importing firebase (client SDK):** This project uses ONLY firebase-admin. Never install or import `firebase`. The client SDK exposes config to the browser and uses completely different API syntax.
- **Using client SDK API syntax with Admin SDK:** Admin SDK uses `db.collection("x").doc("y").get()` chaining, NOT the modular `getDoc(doc(db, "x", "y"))` syntax from the client SDK. These are different APIs.
- **Importing firebase-admin in client components:** Will crash the build. Always guard with `import "server-only"`.
- **Using `onSnapshot()` for real-time listeners:** This is a read-only viewer. Use one-time `get()` calls only.
- **Exposing raw `admin.firestore()` reference:** Wrap in service functions that only expose read operations.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Firebase singleton init | Custom module loading logic | `admin.apps.length` guard pattern | Well-established pattern; handles HMR correctly |
| Private key newline handling | Manual string manipulation | `.replace(/\\n/g, "\n")` on env var | Standard solution for PEM keys in env vars; documented everywhere |
| UI components | Custom buttons/cards/inputs | shadcn/ui `npx shadcn@latest add` | Accessible, themed, tested components |
| Timestamp conversion | Per-component date parsing | Centralized `serializeTimestamp()` utility | Firestore Timestamps are not JSON-serializable; must convert before passing to client |
| Build-time server guard | Runtime checks for `typeof window` | `import "server-only"` package | Build-time error is much better than runtime crash |

**Key insight:** The firebase-admin SDK API is fundamentally different from the firebase client SDK. All code examples, Stack Overflow answers, and tutorials using `import { getDoc } from 'firebase/firestore'` are for the CLIENT SDK and will NOT work with firebase-admin. The Admin SDK uses the chaining pattern: `db.collection().doc().get()`.

## Common Pitfalls

### Pitfall 1: Wrong Firebase SDK API Syntax
**What goes wrong:** Developer copies code using `getDoc()`, `getDocs()`, `collection()`, `doc()` from `firebase/firestore` (client SDK). These do not exist in firebase-admin.
**Why it happens:** The vast majority of Firebase tutorials and AI-generated code use the client SDK. The project ARCHITECTURE.md itself contains client SDK patterns that contradict the Admin SDK decision.
**How to avoid:** Admin SDK uses `db.collection("name").doc("id").get()` chaining pattern. Never import from `firebase/firestore`. Only import from `firebase-admin` or `firebase-admin/firestore`.
**Warning signs:** Import statements containing `firebase/firestore`, function calls like `getDoc()`, `getDocs()`, `collection()`, `doc()` as standalone functions.

### Pitfall 2: Private Key PEM Parsing Failure
**What goes wrong:** `Error: Invalid PEM formatted message` when initializing firebase-admin.
**Why it happens:** The private key in `.env.local` contains literal `\n` strings instead of actual newlines. Environment variable parsing treats `\n` as two characters, not a newline.
**How to avoid:** Always apply `.replace(/\\n/g, "\n")` when reading `FIREBASE_PRIVATE_KEY` from env vars. Store the key in `.env.local` wrapped in double quotes with `\n` as escape sequences.
**Warning signs:** App crashes on startup with PEM-related errors.

### Pitfall 3: Firebase Admin Bundled into Client Code
**What goes wrong:** Build fails with Node.js module errors (`fs`, `net`, `tls` not found) or the service account credentials leak to the browser.
**Why it happens:** A client component imports a module that transitively imports firebase-admin. Next.js tries to bundle it for the browser.
**How to avoid:** (1) Add `import "server-only"` to every file that imports firebase-admin. (2) Add `firebase-admin` to `serverExternalPackages` in `next.config.ts`. (3) Never import service files in client components.
**Warning signs:** Build errors mentioning missing Node.js built-in modules.

### Pitfall 4: Multiple Firebase App Initialization (HMR)
**What goes wrong:** `FirebaseAppError: The default Firebase app already exists` during development.
**Why it happens:** Next.js hot module replacement re-executes module-level code. Without the guard, `initializeApp()` runs multiple times.
**How to avoid:** Always use the `admin.apps.length > 0 ? admin.apps[0] : admin.initializeApp(config)` pattern.
**Warning signs:** App crashes on file save during development.

### Pitfall 5: Storage Bucket Name Confusion
**What goes wrong:** Storage operations fail because the bucket name is wrong.
**Why it happens:** There's a discrepancy in project docs: FIREBASE_DATA_MODEL.md says `essence-prod.firebasestorage.app` (the new format), while STACK.md and ARCHITECTURE.md reference `essence-prod.appspot.com` (the legacy format). These may or may not resolve to the same bucket.
**How to avoid:** Use the bucket name from FIREBASE_DATA_MODEL.md (`essence-prod.firebasestorage.app`) as it was derived from the actual Firebase project. Verify by checking the Firebase Console > Storage page. For Phase 1, storage access is not required -- defer until Phase 3.
**Warning signs:** 404 or permission errors when accessing storage.

### Pitfall 6: Accidental Write Operations
**What goes wrong:** Admin SDK has full read/write access. A stray `set()`, `update()`, or `delete()` call mutates production data.
**Why it happens:** Admin SDK bypasses all Firestore Security Rules. Copy-pasted code snippets may include write operations.
**How to avoid:** (1) Service layer only exposes `get()` and query methods. (2) Never export the raw `db` reference outside the service layer. (3) Grep codebase for `.set(`, `.update(`, `.delete(`, `.add(`, `.create(` on Firestore references as a verification step.
**Warning signs:** Any import of write-related methods.

## Code Examples

### Firebase Admin Initialization (Complete)
```typescript
// src/lib/firebase-admin.ts
// Source: https://firebase.google.com/docs/admin/setup
import "server-only";
import admin from "firebase-admin";

function getFirebaseAdmin() {
  if (admin.apps.length > 0) {
    return admin.apps[0]!;
  }

  return admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID!,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL!,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  });
}

const app = getFirebaseAdmin();
const db = admin.firestore();
const storage = admin.storage();

export { db, storage };
```

### Environment Variables (.env.local)
```bash
# .env.local -- NEVER commit this file
FIREBASE_PROJECT_ID=essence-prod
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-fbsvc@essence-prod.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEv...rest-of-key...\n-----END PRIVATE KEY-----\n"
FIREBASE_STORAGE_BUCKET=essence-prod.firebasestorage.app
```

### .gitignore Entries (Firebase-specific)
```gitignore
# Firebase service account keys
*serviceAccount*.json
*firebase-adminsdk*.json
*.key.json

# Environment files
.env.local
.env*.local
```

### next.config.ts Configuration
```typescript
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["firebase-admin"],
};

export default nextConfig;
```

### TypeScript Types for Firestore Documents
```typescript
// src/types/firebase.ts
export interface User {
  id: string;
  email: string;
  credits: number;
  status: string; // "active" | "suspended"
  onboardingCompleted: boolean;
  createdAt: string | null; // Serialized from Timestamp
  updatedAt: string | null; // Serialized from Timestamp
}

export interface Session {
  id: string;
  name: string;
  status: string; // "pending" | "generating" | "complete" | "error"
  style: string; // "professional" | "casual"
  inputs: SessionInputs;
  results?: SessionResult[];
  starredIndex: number;
  prompt?: string;
  is_deleted: boolean;
  is_shared: boolean;
  credits_used: number;
  error_message?: string;
  completed_at: string | null;
  created_at: string | null;
}

export interface SessionInputs {
  originalImage: string;
  outfit: {
    type: string; // "keep_original" | "preset" | "custom"
    presetId?: string;
    customImage?: string;
    description?: string;
  };
  scene: {
    type: string; // "preset" | "custom"
    presetId?: string;
    customImage?: string;
    description?: string;
  };
}

export interface SessionResult {
  index: number;
  imageUrl: string;
}

export interface Transaction {
  id: string;
  type: string; // "usage" | "purchase" | "bonus"
  amount: number;
  balanceAfter: number;
  sessionId?: string;
  description: string;
  status: string; // "pending" | "confirmed" | "refunded"
  planId?: string;
  price?: number;
  currency?: string;
  created_at: string | null;
}
```

### Connection Verification Test Page
```typescript
// src/app/test/page.tsx
import { getUsers } from "@/services/firestore";

export const dynamic = "force-dynamic"; // Disable caching for test page

export default async function TestPage() {
  try {
    const users = await getUsers();
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Firebase Connection Test</h1>
        <p className="text-green-600 mb-2">Connected successfully!</p>
        <p>Found {users.length} users in essence-prod</p>
        <ul className="mt-4 space-y-1">
          {users.slice(0, 10).map((user) => (
            <li key={user.id} className="text-sm text-muted-foreground">
              {user.email} (credits: {user.credits})
            </li>
          ))}
        </ul>
      </div>
    );
  } catch (error) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Firebase Connection Test</h1>
        <p className="text-red-600">Connection failed!</p>
        <pre className="mt-2 text-sm bg-red-50 p-4 rounded">
          {error instanceof Error ? error.message : "Unknown error"}
        </pre>
      </div>
    );
  }
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `tailwind.config.js` (JS config) | `@theme` directive in CSS (Tailwind v4) | Jan 2025 | No JS config file needed; CSS-first theming |
| `@radix-ui/react-*` individual packages | Single `radix-ui` package | Feb 2026 | shadcn/ui handles this automatically |
| `serverComponentsExternalPackages` | `serverExternalPackages` | Next.js 15 | Config key renamed; old name still works but deprecated |
| `import admin from 'firebase-admin'` | Same (no modular rewrite for Admin SDK) | Ongoing | Unlike client SDK, Admin SDK has NOT adopted modular imports; use default import |
| `firebase-admin` cert from JSON file | Env vars with `.replace(/\\n/g, "\n")` | Best practice | Avoids committing key files; standard for deployment |

**Deprecated/outdated:**
- ARCHITECTURE.md patterns using `import { getDoc } from 'firebase/firestore'` -- these are client SDK patterns and MUST NOT be used. The Admin SDK uses `db.collection().doc().get()`.
- `essence-prod.appspot.com` bucket reference in STACK.md and ARCHITECTURE.md -- the actual bucket per FIREBASE_DATA_MODEL.md is `essence-prod.firebasestorage.app`.

## Open Questions

1. **Service account key location**
   - What we know: FIREBASE_DATA_MODEL.md references the key file at `01_MySmile_Files/essence-prod-firebase-adminsdk-fbsvc-c2006e1bd7.json`
   - What's unclear: Whether this file is accessible on the developer's machine, and its exact absolute path
   - Recommendation: The planner should include a task step to locate the key file, extract `client_email` and `private_key` values, and populate `.env.local`. The key file itself should NOT be copied into the project directory.

2. **Storage bucket name**
   - What we know: FIREBASE_DATA_MODEL.md says `essence-prod.firebasestorage.app` (new format); other docs say `essence-prod.appspot.com` (legacy format)
   - What's unclear: Which one the Admin SDK expects, or if both resolve to the same bucket
   - Recommendation: Use `essence-prod.firebasestorage.app` from the data model doc. Storage access is Phase 3; defer verification until then.

3. **CORS configuration for Storage**
   - What we know: STATE.md flags this as a Phase 1 concern for Phase 3 unblocking
   - What's unclear: Whether the developer has `gsutil` installed and appropriate permissions
   - Recommendation: Include CORS setup as an optional task in Phase 1. It is not required for Phase 1 success criteria but unblocks Phase 3 image loading. The command is: `gsutil cors set cors.json gs://essence-prod.firebasestorage.app`

## Sources

### Primary (HIGH confidence)
- [Firebase Admin SDK Setup](https://firebase.google.com/docs/admin/setup) - Initialization patterns, credential configuration
- [Firestore Get Data (Admin SDK)](https://docs.cloud.google.com/firestore/docs/query-data/get-data) - Admin SDK query syntax (`db.collection().doc().get()`)
- [Next.js serverExternalPackages](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverExternalPackages) - Config for firebase-admin bundling
- [shadcn/ui Next.js Installation](https://ui.shadcn.com/docs/installation/next) - CLI setup with Tailwind v4
- [shadcn/ui Tailwind v4 Guide](https://ui.shadcn.com/docs/tailwind-v4) - v4-specific setup notes
- Project's own FIREBASE_DATA_MODEL.md - Collection schemas, bucket name, service account details

### Secondary (MEDIUM confidence)
- [Firebase Private Key in Env Vars](https://www.benmvp.com/blog/initializing-firebase-admin-node-sdk-env-vars/) - `.replace(/\\n/g, "\n")` pattern
- [Firebase Admin with Next.js](https://www.jamesshopland.com/blog/nextjs-firebase-admin-sdk/) - `server-only` import pattern
- [Firebase Storage URL Guide](https://www.sentinelstand.com/article/guide-to-firebase-storage-download-urls-tokens) - Signed URLs vs download tokens
- [Next.js create-next-app CLI](https://nextjs.org/docs/app/api-reference/cli/create-next-app) - Default options and flags

### Tertiary (LOW confidence)
- Storage bucket name resolution (`firebasestorage.app` vs `appspot.com`) -- needs manual verification in Firebase Console

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries verified via official docs; versions confirmed
- Architecture: HIGH - Admin SDK singleton + server-only guard is well-documented pattern; Admin SDK chaining API confirmed via official Firestore docs
- Pitfalls: HIGH - All pitfalls verified via official documentation and well-known community issues
- Code examples: HIGH - Admin SDK API syntax verified against official Google Cloud Firestore docs (not client SDK)

**Research date:** 2026-03-12
**Valid until:** 2026-04-12 (stable stack, slow-moving dependencies)
