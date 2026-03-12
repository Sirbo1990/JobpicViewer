# Technology Stack

**Project:** JobpicViewer (Read-only Firebase Admin Dashboard)
**Researched:** 2026-03-12

## Decision: Next.js over Vite+React

**Recommendation: Next.js** (confidence: HIGH)

The critical constraint is that Firebase Admin SDK requires server-side execution (service account credentials must never reach the browser). This leaves two options:

| Approach | Pros | Cons |
|----------|------|------|
| **Next.js** (Server Components + API Routes) | Single project, Admin SDK runs in server components, no separate backend, built-in image optimization | Heavier framework than needed for a dev tool |
| **Vite + React + Express backend** | Faster dev server startup, lighter | Two processes, CORS config, more boilerplate for what is essentially a simple read-only dashboard |

Next.js wins because server components eliminate the need for a separate backend process. Firebase Admin SDK calls live directly in server components and route handlers. For a local dev tool, the "heavier framework" downside is irrelevant -- you are the only user.

## Recommended Stack

### Core Framework

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| **Next.js** | 15.x (stable LTS) | Full-stack React framework | Server components for Firebase Admin SDK; single project; no separate backend needed. Use 15.x over 16.x for stability -- 16 is too new (Dec 2025) and 15.x is battle-tested. | HIGH |
| **React** | 19.x | UI library | Ships with Next.js 15; required for shadcn/ui | HIGH |
| **TypeScript** | 5.x | Type safety | Non-negotiable for any new project; Firebase types are excellent | HIGH |

### Firebase

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| **firebase-admin** | 13.x | Server-side Firebase access | Read Firestore collections, generate signed Storage URLs. Runs ONLY in server components and route handlers. Never in client code. | HIGH |

**Do NOT install `firebase` (client SDK).** You do not need it. The Admin SDK provides everything for read-only server-side access. Using the client SDK would require exposing Firebase config to the browser, which is unnecessary for a local dev tool.

### UI Layer

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| **shadcn/ui** | latest (CLI v4) | Component library | Copy-paste components, not a dependency. Tailwind-native. Gorgeous defaults. The standard for React dashboards in 2025-2026. 65k+ GitHub stars. | HIGH |
| **Tailwind CSS** | 4.x | Utility-first CSS | Ships with shadcn/ui setup. v4 is stable (v4.2 released Feb 2026). CSS-first config via `@theme` -- no JS config file needed. | HIGH |
| **Radix UI** | unified `radix-ui` package | Accessible primitives | shadcn/ui is built on Radix. As of Feb 2026, uses single `radix-ui` package instead of individual `@radix-ui/react-*` packages. | HIGH |
| **next-themes** | latest | Dark/light mode toggle | Two-line integration with shadcn/ui. `useTheme` hook + `ThemeProvider`. | HIGH |
| **Lucide React** | latest | Icons | Default icon library for shadcn/ui. Consistent, comprehensive. | HIGH |

### Data Display

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| **@tanstack/react-table** | 8.x | Data tables | Headless table library. Sorting, filtering, pagination built-in. Pairs perfectly with shadcn/ui's DataTable component. | HIGH |
| **Recharts** | 3.x | Charts/visualizations | Simple API, React-native, wide adoption (3700+ dependents). v3.8 is current. Good enough for session counts, usage trends. Only add if you need charts -- defer until needed. | MEDIUM |

### Firebase Storage / Image Display

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| **@google-cloud/storage** | (bundled with firebase-admin) | Generate signed URLs for images | Firebase Admin SDK bundles this. Use `bucket.file(path).getSignedUrl()` to generate temporary read URLs for images in Storage. | HIGH |
| **Next.js Image** | (built-in) | Optimized image rendering | `next/image` with `unoptimized` prop for Firebase Storage URLs (external images). Lazy loading, responsive sizing for free. | HIGH |

### Development Tools

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| **ESLint** | 9.x | Linting | Ships with Next.js. Flat config format. | HIGH |
| **Prettier** | 3.x | Code formatting | Consistent formatting, Tailwind plugin for class sorting. | HIGH |
| **prettier-plugin-tailwindcss** | latest | Tailwind class sorting | Auto-sorts utility classes. Quality-of-life improvement. | MEDIUM |

## What NOT to Use

| Technology | Why Not |
|------------|---------|
| **`firebase` (client SDK)** | You have NO client-side Firebase needs. Admin SDK handles everything server-side. Client SDK would expose config to browser unnecessarily. |
| **NextAuth / Auth.js** | No authentication needed. This is a local dev tool. YOU are the only user. |
| **Prisma / Drizzle** | No SQL database. Firestore is your data store, accessed via Admin SDK. |
| **Redux / Zustand** | No complex client state. Server components fetch data; minimal client interactivity. React's built-in `useState` is sufficient for UI state (tabs, filters). |
| **Tremor** | Built on Recharts + Radix, so it is a layer on top of what you already have. Adds dependency weight for marginal benefit. Use shadcn/ui components + Recharts directly. |
| **D3.js** | Overkill. You need bar charts and line charts, not custom data visualizations. Recharts covers this. |
| **Next.js 16** | Too new (released Dec 2025). Cache Components paradigm is unnecessary for a simple dashboard. Stick with 15.x for stability and ecosystem compatibility. |
| **SWR / React Query** | Server components fetch data at render time. No need for client-side data fetching/caching libraries. If you need client-side refresh, a simple `router.refresh()` suffices. |

## Alternatives Considered

| Category | Recommended | Alternative | Why Not Alternative |
|----------|-------------|-------------|---------------------|
| Framework | Next.js 15 | Vite + React + Express | Two processes, CORS setup, more boilerplate for same result |
| Framework | Next.js 15 | Remix / React Router 7 | Less ecosystem support for Firebase Admin pattern; Next.js server components are cleaner fit |
| UI | shadcn/ui | Material UI | Heavier, less customizable, opinionated styling that is harder to tweak |
| UI | shadcn/ui | Ant Design | Better for enterprise CRUD apps, but heavier and less visually modern |
| Charts | Recharts | Chart.js | Not React-native; requires wrapper. Recharts composes as JSX. |
| Tables | TanStack Table | AG Grid | AG Grid is overkill (and commercial license for advanced features). TanStack Table + shadcn DataTable is free and sufficient. |

## Project Initialization

```bash
# Create Next.js project with TypeScript and Tailwind
npx create-next-app@latest jobpic-viewer --typescript --tailwind --eslint --app --src-dir

# Initialize shadcn/ui
npx shadcn@latest init

# Core dependencies
npm install firebase-admin

# shadcn/ui components (add as needed)
npx shadcn@latest add button card table tabs badge avatar separator skeleton input

# Data table support
npm install @tanstack/react-table

# Dark mode
npm install next-themes

# Charts (defer until needed)
# npm install recharts

# Dev tools
npm install -D prettier prettier-plugin-tailwindcss
```

## Environment Configuration

```bash
# .env.local (never committed)
FIREBASE_PROJECT_ID=essence-prod
FIREBASE_CLIENT_EMAIL=<service-account-email>
FIREBASE_PRIVATE_KEY="<service-account-private-key>"
FIREBASE_STORAGE_BUCKET=essence-prod.appspot.com
```

**Service account setup:** Download from Firebase Console > Project Settings > Service Accounts > Generate New Private Key. Extract `client_email` and `private_key` into `.env.local`.

## Architecture Note

All Firebase access happens in:
1. **Server Components** -- direct Firestore reads at render time
2. **Route Handlers** (`app/api/...`) -- for operations that need to return raw data (e.g., signed image URLs)

Zero Firebase code in client components. This is enforced by never installing the client SDK.

## Sources

- [Next.js Blog / Releases](https://nextjs.org/blog) -- Next.js 15.x stable, 16.x latest
- [Firebase Admin Node.js SDK on npm](https://www.npmjs.com/package/firebase-admin) -- v13.7.0 current
- [shadcn/ui Changelog](https://ui.shadcn.com/docs/changelog) -- CLI v4, unified Radix UI package
- [Tailwind CSS v4.0 Blog](https://tailwindcss.com/blog/tailwindcss-v4) -- v4.2.0 current
- [TanStack Table](https://tanstack.com/table/latest) -- v8.21.3 current
- [Recharts on npm](https://www.npmjs.com/package/recharts) -- v3.8.0 current
- [Vite vs Next.js 2026 Comparison](https://designrevision.com/blog/vite-vs-nextjs) -- framework decision rationale
- [Firebase Storage Signed URLs Guide](https://www.sentinelstand.com/article/guide-to-firebase-storage-download-urls-tokens) -- Storage access pattern
- [shadcn/ui Dark Mode Docs](https://ui.shadcn.com/docs/dark-mode/next) -- next-themes integration
