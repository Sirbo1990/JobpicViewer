import Link from "next/link";
import { getUser, getSession } from "@/services/firestore";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

function formatDateTime(isoString: string | null): string {
  if (!isoString) return "\u2014";
  return new Date(isoString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusVariant(
  status: string
): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "complete":
      return "default";
    case "generating":
    case "pending":
      return "secondary";
    case "error":
      return "destructive";
    default:
      return "outline";
  }
}

function ImagePlaceholder({ label }: { label: string }) {
  return (
    <div className="flex aspect-square items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground">
      {label}
    </div>
  );
}

function MetaField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{children}</dd>
    </div>
  );
}

function OutfitDisplay({
  outfit,
}: {
  outfit: { type: string; presetId?: string; customImage?: string; description?: string };
}) {
  if (outfit.type === "keep_original") {
    return (
      <div>
        <h3 className="mb-2 text-sm font-semibold">Outfit</h3>
        <div className="flex aspect-square items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground">
          Keep original
        </div>
        {outfit.description && (
          <p className="mt-2 text-xs text-muted-foreground">{outfit.description}</p>
        )}
      </div>
    );
  }

  if (outfit.type === "custom" && outfit.customImage) {
    return (
      <div>
        <h3 className="mb-2 text-sm font-semibold">Outfit (Custom)</h3>
        <div className="aspect-square overflow-hidden rounded-lg border">
          <img
            src={outfit.customImage}
            alt="Custom outfit"
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>
        {outfit.description && (
          <p className="mt-2 text-xs text-muted-foreground">{outfit.description}</p>
        )}
      </div>
    );
  }

  // preset or fallback
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">Outfit (Preset)</h3>
      <div className="flex aspect-square flex-col items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground">
        <span>{outfit.presetId ?? "Unknown preset"}</span>
      </div>
      {outfit.description && (
        <p className="mt-2 text-xs text-muted-foreground">{outfit.description}</p>
      )}
    </div>
  );
}

function SceneDisplay({
  scene,
}: {
  scene: { type: string; presetId?: string; customImage?: string; description?: string };
}) {
  if (scene.type === "custom" && scene.customImage) {
    return (
      <div>
        <h3 className="mb-2 text-sm font-semibold">Scene (Custom)</h3>
        <div className="aspect-square overflow-hidden rounded-lg border">
          <img
            src={scene.customImage}
            alt="Custom scene"
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>
        {scene.description && (
          <p className="mt-2 text-xs text-muted-foreground">{scene.description}</p>
        )}
      </div>
    );
  }

  // preset or fallback
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">Scene (Preset)</h3>
      <div className="flex aspect-square flex-col items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground">
        <span>{scene.presetId ?? "Unknown preset"}</span>
      </div>
      {scene.description && (
        <p className="mt-2 text-xs text-muted-foreground">{scene.description}</p>
      )}
    </div>
  );
}

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ uid: string; sessionId: string }>;
}) {
  const { uid, sessionId } = await params;

  const [user, session] = await Promise.all([
    getUser(uid),
    getSession(uid, sessionId),
  ]);

  const userLabel = user?.email ?? uid;

  if (!session) {
    return (
      <div className="space-y-6">
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link href="/users" className="hover:text-foreground">
            Users
          </Link>
          <span>/</span>
          <Link href={`/users/${uid}`} className="hover:text-foreground">
            {userLabel}
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium">Session</span>
        </nav>
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Session not found.{" "}
            <Link href={`/users/${uid}`} className="underline hover:text-foreground">
              Back to user
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const resultCount = session.results?.length ?? 0;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/users" className="hover:text-foreground">
          Users
        </Link>
        <span>/</span>
        <Link href={`/users/${uid}`} className="hover:text-foreground">
          {userLabel}
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium">
          {session.name || `Session ${sessionId.slice(0, 8)}`}
        </span>
      </nav>

      {/* Deleted banner */}
      {session.is_deleted && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          This session was deleted by the user.
        </div>
      )}

      {/* Session Metadata */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <span>{session.name || "Untitled Session"}</span>
            <Badge variant={getStatusVariant(session.status)}>
              {session.status}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
            <MetaField label="Style">
              <span className="capitalize">{session.style}</span>
            </MetaField>
            <MetaField label="Credits Used">
              <span className="font-mono">{session.credits_used}</span>
            </MetaField>
            <MetaField label="Created">
              {formatDateTime(session.created_at)}
            </MetaField>
            <MetaField label="Completed">
              {formatDateTime(session.completed_at)}
            </MetaField>
            <MetaField label="Session ID">
              <span className="font-mono text-xs">{session.id}</span>
            </MetaField>
          </dl>
          {session.status === "error" && session.error_message && (
            <div className="mt-4 rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {session.error_message}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pipeline Inputs */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">
          Pipeline Inputs
        </h2>
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Source Photo */}
          <div>
            <h3 className="mb-2 text-sm font-semibold">Source Photo</h3>
            {session.inputs.originalImage ? (
              <div className="aspect-square overflow-hidden rounded-lg border">
                <img
                  src={session.inputs.originalImage}
                  alt="Original uploaded photo"
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
            ) : (
              <ImagePlaceholder label="No source image" />
            )}
          </div>

          {/* Outfit */}
          <OutfitDisplay outfit={session.inputs.outfit} />

          {/* Scene */}
          <SceneDisplay scene={session.inputs.scene} />
        </div>
      </div>

      {/* Prompt */}
      {session.prompt && (
        <Card>
          <CardHeader>
            <CardTitle>Prompt</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm">{session.prompt}</p>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">
          Results ({resultCount})
        </h2>
        {resultCount === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No results yet.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {session.results!.map((result) => (
              <div
                key={result.index}
                className={`relative aspect-square overflow-hidden rounded-lg border bg-muted ${
                  result.index === session.starredIndex
                    ? "ring-2 ring-yellow-400"
                    : ""
                }`}
              >
                {result.imageUrl ? (
                  <img
                    src={result.imageUrl}
                    alt={`Result ${result.index + 1}`}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                    No image
                  </div>
                )}
                {result.index === session.starredIndex && (
                  <div className="absolute top-1.5 right-1.5 rounded-full bg-yellow-400 px-1.5 py-0.5 text-xs font-bold text-yellow-900">
                    *
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
