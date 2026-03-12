---
phase: 04-polish-and-developer-ergonomics
plan: 01
subsystem: ui-ergonomics
tags: [dark-mode, theme, copy-clipboard, firebase-console, stats]

dependency-graph:
  requires: [01-foundation, 02-user-navigation, 03-session-pipeline-and-images]
  provides: [dark-mode-toggle, stats-overview, firebase-deep-links, copy-to-clipboard]
  affects: []

tech-stack:
  added: [next-themes]
  patterns: [theme-provider-wrapper, reusable-action-components]

key-files:
  created:
    - src/components/theme-provider.tsx
    - src/components/mode-toggle.tsx
    - src/components/copy-button.tsx
    - src/components/firebase-link.tsx
    - src/components/ui/dropdown-menu.tsx
  modified:
    - src/app/layout.tsx
    - src/services/firestore.ts
    - src/app/users/page.tsx
    - src/app/users/[uid]/page.tsx
    - src/app/users/[uid]/sessions/[sessionId]/page.tsx
    - src/app/users/[uid]/sessions/[sessionId]/results-grid.tsx

decisions:
  - id: 04-01-dropdown-api
    description: "Used base-ui DropdownMenu API (no asChild prop) since shadcn v4 uses @base-ui/react"
    rationale: "shadcn@latest generates base-ui primitives, not radix; Trigger renders children directly"

metrics:
  duration: 2.5min
  completed: 2026-03-12
---

# Phase 04 Plan 01: Polish and Developer Ergonomics Summary

Dark mode with next-themes (class-based, system default), stats overview with parallel Firestore aggregation, Firebase Console deep links, and copy-to-clipboard buttons across all detail pages.

## Tasks Completed

| Task | Name | Commit | Key Files |
|------|------|--------|-----------|
| 1 | Dark mode infrastructure and reusable components | 379a350 | theme-provider.tsx, mode-toggle.tsx, copy-button.tsx, firebase-link.tsx, layout.tsx |
| 2 | Stats overview and component integration | b9ab628 | firestore.ts, users/page.tsx, [uid]/page.tsx, session page, results-grid.tsx |

## What Was Built

### Dark Mode (ThemeProvider + ModeToggle)
- ThemeProvider wraps app in layout.tsx with `attribute="class"` matching the existing `@custom-variant dark` CSS setup
- ModeToggle in header with Sun/Moon icon dropdown (Light/Dark/System)
- `suppressHydrationWarning` on html tag prevents SSR flash
- next-themes handles persistence via localStorage

### Stats Overview
- `getStats()` function aggregates totalUsers, totalSessions, totalGenerations
- Uses `Promise.all` to parallelize subcollection reads across all users
- Three stat cards rendered server-side at top of users page

### Firebase Console Links
- FirebaseLink component generates deep links to `essence-prod` Firestore documents
- Added to user detail page (user document) and session detail page (session document)
- Opens in new tab with proper `rel="noopener noreferrer"`

### Copy-to-Clipboard Buttons
- CopyButton with ghost icon style, shows checkmark for 2 seconds after copy
- Integrated on: user ID, email, session ID, image URL (in lightbox)
- Wrapped in try-catch for clipboard API safety

## Decisions Made

1. **base-ui DropdownMenu API** -- shadcn v4 generates @base-ui/react primitives instead of radix. DropdownMenuTrigger does not support `asChild`; children are rendered directly inside the trigger element. ModeToggle uses className styling on Trigger directly instead of wrapping a Button.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed ModeToggle for base-ui DropdownMenu API**
- **Found during:** Task 1
- **Issue:** Plan specified `asChild` prop on DropdownMenuTrigger, but shadcn v4 uses @base-ui/react which doesn't support asChild
- **Fix:** Applied styling directly to DropdownMenuTrigger via className instead of wrapping a Button component
- **Files modified:** src/components/mode-toggle.tsx
- **Commit:** 379a350

## Verification

- `npx tsc --noEmit` passes with no errors
- All 4 new components created and integrated
- ThemeProvider wraps app with class-based theme switching
- Stats cards display real aggregated data
- Firebase Console links point to correct document paths
- Copy buttons provide visual feedback with checkmark icon
