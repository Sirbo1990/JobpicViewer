# Phase 2: User Navigation - Research

**Researched:** 2026-03-12
**Domain:** Next.js App Router pages, dynamic routes, client-side search filtering, shadcn/ui components
**Confidence:** HIGH

## Summary

Phase 2 builds the user navigation spine: a user list page with real-time search filtering (NAV-01, NAV-02), a user detail page showing profile data (NAV-03) with a session list (NAV-04), and clickable session links to a placeholder detail page (NAV-05). All data fetching uses the existing server-side Firestore service layer from Phase 1.

The standard approach is: server components fetch all users/sessions via existing service functions, pass data as props to a thin client component for search filtering, use Next.js App Router dynamic routes (`/users/[uid]`) for the detail page, and use shadcn/ui table/card/input/badge components for presentation. With <100 users, client-side filtering after a full server fetch is the simplest and most appropriate pattern -- no server-side search or pagination needed.

**Primary recommendation:** Keep the architecture simple. Server components fetch data, a small `"use client"` wrapper handles the search input state, and Next.js dynamic routes handle navigation. Use shadcn/ui `table`, `input`, `badge`, and `card` components. Do NOT introduce TanStack Table or any complex data table library -- the dataset is tiny and a simple `.filter()` is sufficient.

## Standard Stack

### Core (already installed -- no new dependencies)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 16.1.6 | App Router with dynamic routes and server components | Already installed; provides `[uid]` dynamic segments, layouts, Link |
| React | 19.2.3 | UI rendering with server/client component split | Already installed; `"use client"` for search input state |
| shadcn/ui | base-nova style | UI components (table, input, badge, card) | Already configured; `npx shadcn@latest add` for new components |
| lucide-react | 0.577.0 | Icons (Search, User, ArrowRight, etc.) | Already installed via shadcn/ui |

### Supporting (new shadcn/ui components to add)
| Component | Purpose | When to Use |
|-----------|---------|-------------|
| `table` | User list display with columns | User list page -- email, status, credits, date |
| `input` | Search box for filtering | User list page search bar |
| `badge` | Status indicators (active/suspended, session status) | User list and session list status chips |
| `separator` | Visual dividers | User detail page section separation |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Simple `.filter()` | TanStack Table (`@tanstack/react-table`) | TanStack is overkill for <100 rows; adds dependency, "use client" complexity, and boilerplate for no benefit |
| Server component + client filter wrapper | `searchParams` URL-based filtering | URL params would cause full server re-render on each keystroke; client-side state is instant |
| Flat route `/users/[uid]` | Route group `(dashboard)/users/[uid]` | Route groups add complexity with no current benefit; keep flat |

**Installation:**
```bash
# Add needed shadcn/ui components (no new npm packages needed)
npx shadcn@latest add table input badge separator
```

## Architecture Patterns

### Recommended Project Structure (Phase 2 additions)
```
src/
  app/
    layout.tsx              # Update: add app shell with sidebar/header
    page.tsx                # Update: redirect to /users or show user list directly
    users/
      page.tsx              # Server component: fetches users, renders UserListClient
      user-list-client.tsx  # Client component: search input + filtered table
    users/[uid]/
      page.tsx              # Server component: fetches user + sessions, renders detail
    sessions/[uid]/[sessionId]/
      page.tsx              # Placeholder page for Phase 3
  components/
    ui/                     # shadcn/ui components (existing + new)
    app-shell.tsx           # Layout shell with header/nav (shared across pages)
    user-table.tsx          # Presentational: user table rows
    session-list.tsx        # Presentational: session list for user detail
  services/
    firestore.ts            # Existing -- may need minor additions
  types/
    firebase.ts             # Existing -- may need displayName field
```

### Pattern 1: Server Component Fetches, Client Component Filters
**What:** The page (server component) fetches all data, then passes it as serializable props to a `"use client"` component that manages search state and filters the list.
**When to use:** Any page that needs real-time filtering on pre-fetched data.
**Example:**
```typescript
// src/app/users/page.tsx (server component)
import { getUsers } from "@/services/firestore";
import { UserListClient } from "./user-list-client";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const users = await getUsers();
  return <UserListClient users={users} />;
}
```

```typescript
// src/app/users/user-list-client.tsx (client component)
"use client";
import { useState } from "react";
import type { User } from "@/types/firebase";

export function UserListClient({ users }: { users: User[] }) {
  const [search, setSearch] = useState("");

  const filtered = users.filter(
    (u) =>
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.displayName ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <Input placeholder="Search by email or name..." value={search} onChange={(e) => setSearch(e.target.value)} />
      {/* render filtered users in a table */}
    </div>
  );
}
```

### Pattern 2: Dynamic Route with Awaited Params (Next.js 16)
**What:** In Next.js 16, `params` is a Promise that must be awaited. Dynamic route `[uid]` provides the user ID.
**When to use:** User detail page, session detail page.
**Example:**
```typescript
// Source: Context7 /vercel/next.js v16.1.6
// src/app/users/[uid]/page.tsx
import { getUser, getUserSessions } from "@/services/firestore";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ uid: string }>
}) {
  const { uid } = await params;
  const user = await getUser(uid);
  if (!user) notFound();

  const sessions = await getUserSessions(uid);
  return (
    <div>
      {/* Profile card + session list */}
    </div>
  );
}
```

### Pattern 3: App Shell Layout
**What:** A shared layout component wrapping all pages with consistent header/navigation. The root layout renders the shell; nested pages render inside it.
**When to use:** Root layout -- provides the "app" feeling with title bar and navigation context.
**Example:**
```typescript
// src/app/layout.tsx
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen bg-background">
          <header className="border-b px-6 py-3">
            <h1 className="text-lg font-semibold">JobpicViewer</h1>
          </header>
          <main className="px-6 py-6">{children}</main>
        </div>
      </body>
    </html>
  );
}
```

### Pattern 4: Navigation with Next.js Link
**What:** Use `next/link` for all internal navigation. Clicking a user row links to `/users/[uid]`. Clicking a session links to `/sessions/[uid]/[sessionId]`.
**When to use:** All clickable navigation elements.
**Example:**
```typescript
import Link from "next/link";

// In user table row:
<Link href={`/users/${user.id}`}>
  {user.email}
</Link>

// In session list:
<Link href={`/sessions/${user.id}/${session.id}`}>
  {session.name}
</Link>
```

### Anti-Patterns to Avoid
- **Fetching data in client components:** All Firestore access must happen in server components. The client component only receives serialized data via props.
- **Using `useEffect` for data fetching:** Server components call service functions directly. No `useEffect` + `fetch()` pattern.
- **Over-engineering the search:** With <100 users, a simple string `.filter()` on email/name is all that's needed. Do not add debouncing, server-side search, Firestore queries with `where()`, or search indexes.
- **Creating API routes for data:** No need for `/api/users` routes. Server components call the service layer directly.
- **Using `useRouter` for navigation:** Use `<Link>` for declarative navigation. `useRouter` is for programmatic navigation only (not needed here).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Data table with sorting/filtering | TanStack Table setup with column defs | Simple `<table>` with `.filter()` + `.sort()` | <100 rows; TanStack adds ~30KB + significant boilerplate for zero benefit |
| Status badges | Custom colored spans | shadcn/ui `Badge` with variant | Consistent styling, accessible |
| Search input | Custom input with icon | shadcn/ui `Input` + lucide `Search` icon | Styled, accessible, consistent |
| Card layout for profile | Custom div styling | shadcn/ui `Card` + `CardHeader` + `CardContent` | Structured, themed |
| Loading states | Custom spinners | shadcn/ui `Skeleton` (already installed) | Consistent loading UX |
| Date formatting | Manual date string manipulation | `new Date(isoString).toLocaleDateString()` or `Intl.DateTimeFormat` | Built-in, locale-aware |

**Key insight:** This is a developer tool for <100 users. Every UI decision should favor simplicity and readability over feature richness. A plain HTML table with Tailwind classes is perfectly sufficient.

## Common Pitfalls

### Pitfall 1: Missing `displayName` in User Type
**What goes wrong:** NAV-02 requires search by "display name" but the current `User` type has no `displayName` field. The Firestore documents may or may not have this field.
**Why it happens:** Phase 1 mapped only the fields observed in the initial data exploration. The `displayName` field (common in Firebase Auth-backed apps) may exist in Firestore documents but wasn't mapped.
**How to avoid:** Check if `displayName` exists in Firestore user documents. If it does, add it to the `User` type and `getUsers()` service function. If it doesn't, use email as the only searchable field and note this in the UI ("Search by email").
**Warning signs:** Search by name never matches anything.

### Pitfall 2: Forgetting `await params` in Next.js 16
**What goes wrong:** `params.uid` returns `undefined` or a Promise object instead of the string value.
**Why it happens:** Next.js 16 changed `params` to be a Promise. Code that worked in Next.js 14/15 (`const { uid } = params`) fails silently.
**How to avoid:** Always `const { uid } = await params` in page and layout components.
**Warning signs:** Dynamic route pages show "not found" or render with undefined values.

### Pitfall 3: Non-Serializable Props to Client Components
**What goes wrong:** React error about non-serializable values being passed from server to client components.
**Why it happens:** Firestore Timestamps or other non-plain objects leak through the service layer.
**How to avoid:** The existing service layer already serializes Timestamps to ISO strings. Verify all data passed to client components is plain JSON (strings, numbers, booleans, arrays, plain objects).
**Warning signs:** Hydration errors or "cannot serialize" warnings in console.

### Pitfall 4: Search Not Working on Initial Render
**What goes wrong:** The filtered list is empty or shows all users regardless of search input.
**Why it happens:** Case sensitivity in comparison, or filtering on a field that's undefined/null.
**How to avoid:** Always `.toLowerCase()` both the search query and the field value. Use nullish coalescing for optional fields: `(u.displayName ?? "").toLowerCase()`.
**Warning signs:** Search works for exact-case matches only, or never filters.

### Pitfall 5: Layout Shift When Navigating Between Pages
**What goes wrong:** The page "jumps" or re-renders the entire shell when navigating from user list to user detail.
**Why it happens:** Not using a shared layout, or the layout component re-renders on every navigation.
**How to avoid:** Use the root layout for the app shell (header/nav). Next.js preserves layout state between navigations within the same layout group.
**Warning signs:** Header flickers or page transitions feel jarring.

### Pitfall 6: Session Route Structure Conflicts with Phase 3
**What goes wrong:** The session detail route chosen now doesn't work when Phase 3 adds content.
**Why it happens:** Choosing a route like `/users/[uid]/sessions/[sessionId]` vs `/sessions/[uid]/[sessionId]` has implications for layout nesting and breadcrumbs.
**How to avoid:** Use `/users/[uid]` for user detail and `/users/[uid]/sessions/[sessionId]` for session detail. This creates a natural hierarchy that supports breadcrumbs (Phase 4) and keeps user context in the URL.
**Warning signs:** Awkward URL structure that doesn't reflect the data hierarchy.

## Code Examples

### Adding shadcn/ui Components
```bash
# Run from project root
npx shadcn@latest add table input badge separator
```

### Simple Client-Side Search Filter
```typescript
// Utility function for filtering users
function filterUsers(users: User[], query: string): User[] {
  if (!query.trim()) return users;
  const q = query.toLowerCase();
  return users.filter(
    (u) =>
      u.email.toLowerCase().includes(q) ||
      (u.displayName ?? "").toLowerCase().includes(q)
  );
}
```

### Badge Variants for Status
```typescript
// Map status to badge variant
function getStatusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "active": return "default";
    case "suspended": return "destructive";
    default: return "secondary";
  }
}

// Map session status to badge variant
function getSessionStatusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "complete": return "default";
    case "generating": return "secondary";
    case "error": return "destructive";
    case "pending": return "outline";
    default: return "secondary";
  }
}
```

### Date Formatting Utility
```typescript
// Format ISO string for display
function formatDate(isoString: string | null): string {
  if (!isoString) return "—";
  return new Date(isoString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
```

### User Detail Profile Card Structure
```typescript
// Profile data layout using shadcn/ui Card
<Card>
  <CardHeader>
    <CardTitle>{user.email}</CardTitle>
    <CardDescription>UID: {user.id}</CardDescription>
  </CardHeader>
  <CardContent>
    <dl className="grid grid-cols-2 gap-4 text-sm">
      <div>
        <dt className="text-muted-foreground">Status</dt>
        <dd><Badge variant={getStatusVariant(user.status)}>{user.status}</Badge></dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Credits</dt>
        <dd>{user.credits}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Signed Up</dt>
        <dd>{formatDate(user.createdAt)}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Onboarding</dt>
        <dd>{user.onboardingCompleted ? "Complete" : "Incomplete"}</dd>
      </div>
    </dl>
  </CardContent>
</Card>
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `params` as plain object | `params` as Promise (must await) | Next.js 15+ | All dynamic route pages must `await params` |
| `searchParams` as plain object | `searchParams` as Promise | Next.js 15+ | All pages reading query params must `await searchParams` |
| Pages Router `getServerSideProps` | App Router server components with direct async calls | Next.js 13+ | No more prop-drilling from data fetching functions; call services directly in component body |

**Deprecated/outdated:**
- Using `params.uid` directly without `await` -- must use `const { uid } = await params` in Next.js 16
- `getServerSideProps` / `getStaticProps` -- replaced by server component data fetching in App Router

## Open Questions

1. **Does `displayName` exist in Firestore user documents?**
   - What we know: The current `User` type has `email` but no `displayName`. NAV-02 requires search by "display name."
   - What's unclear: Whether the Firestore `users` collection documents contain a `displayName` (or `display_name` or `name`) field.
   - Recommendation: During implementation, check the actual Firestore documents. If a name field exists, add it to the User type and service layer. If not, the search box should be labeled "Search by email" and NAV-02 is partially satisfied. This is a LOW risk item since the existing test page connects to live data.

2. **Session route nesting decision**
   - What we know: Sessions belong to users (`users/{uid}/sessions/{sessionId}`)
   - What's unclear: Whether `/users/[uid]/sessions/[sessionId]` or a flatter route is better for Phase 3 and Phase 4
   - Recommendation: Use `/users/[uid]/sessions/[sessionId]` to mirror the Firestore hierarchy. This naturally supports breadcrumbs and keeps the user context visible in the URL.

## Sources

### Primary (HIGH confidence)
- Context7 `/vercel/next.js` v16.1.6 - Dynamic routes, params as Promise, layouts, Link navigation, server/client component patterns
- Context7 `/shadcn/ui` - Table, Input, Badge components, data table filtering patterns
- Existing codebase (`src/services/firestore.ts`, `src/types/firebase.ts`) - Service layer API, type definitions, established patterns

### Secondary (MEDIUM confidence)
- shadcn/ui data table documentation - Confirmed TanStack Table is the "official" approach for complex tables, but explicitly noted as overkill for simple cases
- Next.js App Router migration guide - Server-to-client data passing patterns

### Tertiary (LOW confidence)
- `displayName` field existence in Firestore -- needs runtime verification against live data

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - No new dependencies needed; all libraries already installed and verified in Phase 1
- Architecture: HIGH - Patterns verified via Context7 for Next.js 16 and shadcn/ui; server component + client filter wrapper is well-documented
- Pitfalls: HIGH - `await params` requirement verified in Context7 for Next.js 16; serialization concerns already addressed in Phase 1
- Code examples: HIGH - All patterns verified against Context7 documentation for current versions

**Research date:** 2026-03-12
**Valid until:** 2026-04-12 (stable stack, no fast-moving dependencies)
