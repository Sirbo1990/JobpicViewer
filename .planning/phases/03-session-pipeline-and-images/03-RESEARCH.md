# Phase 3: Session Pipeline and Images - Research

**Researched:** 2026-03-12
**Domain:** Firebase Storage image display, Next.js image handling, lightbox UI
**Confidence:** HIGH

## Summary

Phase 3 replaces the placeholder session detail page with a full pipeline view: source photo, outfit/scene presets, prompt text, and result images with lightbox. The existing codebase already has the data layer in place -- `getUserSessions` returns `SessionInputs` (with `originalImage`, outfit, scene) and `SessionResult[]` (with `imageUrl`). A new `getSession` service function is needed to fetch a single session by ID.

The image URLs stored in Firestore are persistent Firebase download URLs with embedded tokens (format: `https://firebasestorage.googleapis.com/v0/b/BUCKET/o/PATH?alt=media&token=TOKEN`). These URLs work directly in `<img>` tags without CORS configuration. The CORS concern noted in STATE.md is a non-issue for standard `<img>` tag display -- CORS only applies to `fetch()`/XHR requests and canvas operations, not to browser-native image loading.

**Primary recommendation:** Use plain `<img>` tags (or `next/image` with `unoptimized`) for all Firebase Storage images. Build the lightbox with shadcn Dialog rather than adding a third-party lightbox library. No Firebase Storage Admin SDK calls needed -- use the download URLs already stored in Firestore.

## Standard Stack

### Core (already installed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 16.1.6 | App framework, server components | Already in project |
| shadcn/ui | 4.0.5 | UI components (Card, Badge, Dialog) | Already in project |
| Tailwind CSS | 4.x | Styling, responsive grid | Already in project |
| lucide-react | 0.577.0 | Icons (X close, ZoomIn, etc.) | Already in project |

### New Components Needed
| Component | Source | Purpose | How to Add |
|-----------|--------|---------|------------|
| Dialog | shadcn/ui | Lightbox overlay for fullscreen image view | `npx shadcn@latest add dialog` |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| shadcn Dialog lightbox | yet-another-react-lightbox | Full-featured (zoom, nav, keyboard) but adds dependency; overkill for dev tool |
| Plain `<img>` | `next/image` with `unoptimized` | next/image adds lazy loading + layout shift prevention but requires `remotePatterns` config; Next.js 16 has known issues with storage.googleapis.com domains |
| Plain `<img>` | `next/image` optimized | Would optimize images but requires server-side image processing setup and CORS; unnecessary for local dev tool |

**No new npm packages needed.** shadcn Dialog uses @base-ui/react which is already installed.

## Architecture Patterns

### Service Layer Addition

Add a `getSession` function to fetch a single session document:

```
firestore path: users/{uid}/sessions/{sessionId}
```

The existing `getUserSessions` fetches all sessions for a user. Phase 3 needs a single session fetch by ID for the detail page.

### Session Detail Page Structure

```
src/app/users/[uid]/sessions/[sessionId]/
  page.tsx                    # Server component - fetches session, renders pipeline
  image-lightbox.tsx          # Client component - Dialog-based image viewer
```

The page itself is a server component (fetches data). Only the lightbox needs to be a client component (for click handling and state).

### Pipeline Layout Pattern

The session detail should follow a top-to-bottom pipeline flow:

```
[Breadcrumb: Users > email > Session]

[Session Metadata Card]
  - Status badge, date, credits used, style

[Pipeline Section]
  [Source Photo]         [Outfit Selection]    [Scene Selection]
  (originalImage)        (preset name or       (preset name or
                          custom image)         custom image)

[Prompt Text Card]
  - The prompt used for generation

[Results Grid]
  - Responsive grid of all generated images
  - Click any image -> lightbox/fullscreen
```

### Image Display Pattern

All images use standard `<img>` tags with Tailwind classes:

```tsx
// For source/input images - fixed aspect ratio container
<div className="aspect-square overflow-hidden rounded-lg border">
  <img
    src={session.inputs.originalImage}
    alt="Original uploaded photo"
    className="h-full w-full object-cover"
    loading="lazy"
  />
</div>

// For result images in grid
<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
  {session.results?.map((result) => (
    <button key={result.index} onClick={() => openLightbox(result.index)}>
      <img
        src={result.imageUrl}
        alt={`Result ${result.index + 1}`}
        className="aspect-square w-full object-cover rounded-lg"
        loading="lazy"
      />
    </button>
  ))}
</div>
```

### Lightbox Pattern (Client Component with shadcn Dialog)

```tsx
"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

interface ImageLightboxProps {
  images: { index: number; imageUrl: string }[];
  selectedIndex: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

export function ImageLightbox({ images, selectedIndex, onClose, onNavigate }: ImageLightboxProps) {
  if (selectedIndex === null) return null;
  const current = images[selectedIndex];

  return (
    <Dialog open={selectedIndex !== null} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[90vw] max-h-[90vh] p-0">
        <DialogTitle className="sr-only">Image preview</DialogTitle>
        <img
          src={current.imageUrl}
          alt={`Result ${current.index + 1}`}
          className="max-w-full max-h-[85vh] object-contain"
        />
        {/* Left/right navigation buttons if multiple images */}
      </DialogContent>
    </Dialog>
  );
}
```

### Anti-Patterns to Avoid
- **Do NOT use Firebase Storage Admin SDK to generate signed URLs:** The download URLs with tokens are already stored in Firestore. No need for server-side URL generation.
- **Do NOT use `next/image` with optimization:** This is a local dev tool. Image optimization adds complexity (remotePatterns config, possible Next.js 16 bugs) for zero benefit.
- **Do NOT fetch images via JavaScript:** Use `<img>` tags. Fetching via `fetch()` would require CORS configuration.
- **Do NOT add a third-party lightbox library:** shadcn Dialog provides everything needed for a simple dev tool lightbox.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Image lightbox overlay | Custom modal with portal | shadcn Dialog component | Handles focus trap, escape key, overlay click, accessibility |
| Responsive image grid | Custom CSS grid system | Tailwind grid utilities | `grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4` |
| Image lazy loading | IntersectionObserver code | Native `loading="lazy"` | Browser-native, zero JS |
| Status badges | Custom colored spans | Existing Badge component | Already used in Phase 2 |
| Metadata display | Custom layout | Existing Card component | Already used in Phase 2 |

## Common Pitfalls

### Pitfall 1: CORS Panic
**What goes wrong:** Assuming CORS must be configured before any images display
**Why it happens:** STATE.md notes CORS as a Phase 3 blocker, and Firebase docs emphasize CORS for "downloading data in the browser"
**How to avoid:** Standard `<img>` tags do NOT enforce CORS. CORS only applies to fetch/XHR and canvas operations. Firebase download URLs with tokens work directly in `<img>` tags from any origin. CORS configuration is only needed if you want to download/manipulate image data via JavaScript.
**Warning signs:** Images display fine in `<img>` tags; only fails if using `fetch()` to download

### Pitfall 2: Missing or Empty Image URLs
**What goes wrong:** Session data may have missing `originalImage`, empty `results` array, or null `imageUrl`
**Why it happens:** Sessions in pending/generating/error states won't have results. Some fields may be incomplete.
**How to avoid:** Always provide fallback UI for missing images (placeholder with "No image" text). Check `session.status` before expecting results. Handle `session.results` being undefined or empty array.
**Warning signs:** Blank spaces where images should be, broken image icons

### Pitfall 3: Broken Images from Revoked Tokens
**What goes wrong:** Firebase download URLs use tokens that can be revoked. If a token is revoked, the URL returns 403.
**Why it happens:** Admin action in Firebase Console
**How to avoid:** Add `onError` handler to `<img>` tags to show a fallback. This is unlikely for a read-only dev tool but good defensive practice.
**Warning signs:** Images that were loading suddenly return 403

### Pitfall 4: Large Image Files
**What goes wrong:** Original photos and generated results can be several MB each. A session with 10 results could load 50+ MB of images.
**Why it happens:** Firebase stores full-resolution images
**How to avoid:** Use `loading="lazy"` on all images. Consider showing thumbnails in grid and full-size only in lightbox. For a local dev tool on localhost, bandwidth is not a real concern.
**Warning signs:** Slow page loads on poor connections

### Pitfall 5: Next.js 16 Params Must Be Awaited
**What goes wrong:** TypeScript error or runtime crash accessing params
**Why it happens:** Next.js 16 changed params to Promise
**How to avoid:** Already handled in Phase 2: `const { uid, sessionId } = await params;`
**Warning signs:** Type errors in the page component

### Pitfall 6: Dialog Accessibility
**What goes wrong:** Lightbox dialog missing title causes accessibility warning
**Why it happens:** shadcn Dialog requires DialogTitle for accessibility
**How to avoid:** Include `<DialogTitle className="sr-only">Image preview</DialogTitle>` with visually-hidden class
**Warning signs:** Console warnings about missing dialog title

## Code Examples

### Single Session Fetch (Service Layer)

```typescript
// Add to src/services/firestore.ts
export async function getSession(uid: string, sessionId: string): Promise<Session | null> {
  const doc = await db
    .collection("users")
    .doc(uid)
    .collection("sessions")
    .doc(sessionId)
    .get();
  if (!doc.exists) return null;
  const data = doc.data()!;
  return {
    id: doc.id,
    name: data.name ?? "",
    status: data.status ?? "pending",
    style: data.style ?? "professional",
    inputs: data.inputs ?? {
      originalImage: "",
      outfit: { type: "keep_original" },
      scene: { type: "preset" },
    },
    results: data.results,
    starredIndex: data.starredIndex ?? -1,
    prompt: data.prompt,
    is_deleted: data.is_deleted ?? false,
    is_shared: data.is_shared ?? false,
    credits_used: data.credits_used ?? 0,
    error_message: data.error_message,
    completed_at: serializeTimestamp(data.completed_at),
    created_at: serializeTimestamp(data.created_at),
  };
}
```

### Responsive Image Grid with Click Handler

```tsx
// Client component for interactive grid
"use client";
import { useState } from "react";

interface ResultsGridProps {
  results: { index: number; imageUrl: string }[];
}

export function ResultsGrid({ results }: ResultsGridProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {results.map((result, i) => (
          <button
            key={result.index}
            onClick={() => setLightboxIndex(i)}
            className="group relative aspect-square overflow-hidden rounded-lg border bg-muted"
          >
            <img
              src={result.imageUrl}
              alt={`Result ${result.index + 1}`}
              className="h-full w-full object-cover transition-transform group-hover:scale-105"
              loading="lazy"
            />
          </button>
        ))}
      </div>
      {/* Lightbox dialog here */}
    </>
  );
}
```

### Handling Missing Images

```tsx
function ImageWithFallback({ src, alt, className }: { src: string; alt: string; className?: string }) {
  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-muted text-muted-foreground text-sm ${className}`}>
        No image
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={(e) => {
        (e.target as HTMLImageElement).style.display = "none";
        // Could show fallback
      }}
    />
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `next/image` with `remotePatterns` | Plain `<img>` or `unoptimized` for dev tools | Next.js 16 introduced issues with some storage domains | Simplifies config, avoids bugs |
| Client-side Firebase SDK for download URLs | Download URLs already stored in Firestore documents | N/A (app design) | No Storage SDK calls needed at all |
| Third-party lightbox libraries | shadcn Dialog component | shadcn v4 | Fewer dependencies, consistent styling |

## Open Questions

1. **Exact Firestore field values for outfit/scene presets**
   - What we know: `inputs.outfit.type` can be "keep_original", "preset", or "custom"; `inputs.scene.type` can be "preset" or "custom"
   - What's unclear: What actual preset IDs exist, whether there's a lookup table for preset names, or if descriptions are stored inline
   - Recommendation: Inspect a few actual session documents at runtime. Display the raw `presetId` and `description` fields as-is. If a preset name lookup is needed, it can be added later.

2. **Number of result images per session**
   - What we know: PROJECT.md says "10 generated results per session"
   - What's unclear: Whether all sessions have exactly 10, or if some have fewer
   - Recommendation: Build the grid to handle any number of results (0 to N). The grid layout with `grid-cols-5` naturally handles 10 images in 2 rows.

3. **Image dimensions and aspect ratios**
   - What we know: Source photos are user uploads (variable aspect ratio). Generated results are likely consistent aspect ratios.
   - What's unclear: Exact dimensions of generated images
   - Recommendation: Use `object-cover` with `aspect-square` for grid thumbnails. Lightbox shows full image with `object-contain`.

## Sources

### Primary (HIGH confidence)
- MDN Web Docs - HTMLImageElement crossOrigin property: confirms `<img>` tags do not enforce CORS by default
- Firebase official docs - Download URLs use persistent tokens that do not expire
- Next.js docs - `next/image` component, `unoptimized` prop, `remotePatterns` configuration
- shadcn/ui docs - Dialog component with DialogContent, DialogTitle

### Secondary (MEDIUM confidence)
- Next.js GitHub Issue #88873 - Next.js 16 Image Optimization bug with storage.googleapis.com domains
- yet-another-react-lightbox v3.29.1 - confirmed React 19 compatible (not needed but evaluated)
- Sentinel Stand guide - Firebase Storage download URL format and token behavior

### Tertiary (LOW confidence)
- Community reports on Firebase Storage CORS requirements (some conflate `<img>` display with fetch-based download)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - all libraries already installed, only shadcn Dialog component needs adding
- Architecture: HIGH - follows established patterns from Phase 1-2, server component page + client component for interactivity
- Image loading: HIGH - verified that `<img>` tags don't need CORS, download URLs in Firestore are persistent
- Lightbox approach: MEDIUM - shadcn Dialog pattern is well-documented but specific image lightbox implementation is custom
- Pitfalls: HIGH - verified CORS non-issue, async params pattern already established

**Research date:** 2026-03-12
**Valid until:** 2026-04-12 (stable domain, no fast-moving dependencies)
