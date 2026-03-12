import { notFound } from "next/navigation";
import Link from "next/link";
import { getUser, getUserSessions } from "@/services/firestore";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CopyButton } from "@/components/copy-button";
import { FirebaseLink } from "@/components/firebase-link";

export const dynamic = "force-dynamic";

function formatDate(isoString: string | null): string {
  if (!isoString) return "\u2014";
  return new Date(isoString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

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
    case "active":
      return "default";
    case "suspended":
      return "destructive";
    default:
      return "secondary";
  }
}

function getSessionStatusVariant(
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

function ProfileField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{children}</dd>
    </div>
  );
}

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ uid: string }>;
}) {
  const { uid } = await params;

  const user = await getUser(uid);
  if (!user) notFound();

  const sessions = await getUserSessions(uid);
  const visibleSessions = sessions.filter((s) => !s.is_deleted);

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/users" className="hover:text-foreground">
          Users
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium">{user.email}</span>
      </nav>

      {/* Profile Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-3">
              <span>{user.displayName ?? user.email}</span>
              <Badge variant={getStatusVariant(user.status)}>{user.status}</Badge>
            </CardTitle>
            <FirebaseLink path={`users/${uid}`} />
          </div>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3 lg:grid-cols-4">
            <ProfileField label="User ID">
              <span className="inline-flex items-center gap-1">
                <span className="font-mono text-xs">{user.id}</span>
                <CopyButton value={user.id} label="user ID" />
              </span>
            </ProfileField>
            <ProfileField label="Email">
              <span className="inline-flex items-center gap-1">
                {user.email}
                <CopyButton value={user.email} label="email" />
              </span>
            </ProfileField>
            <ProfileField label="Display Name">
              {user.displayName ?? "\u2014"}
            </ProfileField>
            <ProfileField label="Credits">
              <span className="font-mono">{user.credits}</span>
            </ProfileField>
            <ProfileField label="Onboarding">
              {user.onboardingCompleted ? "Completed" : "Not completed"}
            </ProfileField>
            <ProfileField label="Signed Up">{formatDate(user.createdAt)}</ProfileField>
            <ProfileField label="Last Updated">{formatDate(user.updatedAt)}</ProfileField>
          </dl>
        </CardContent>
      </Card>

      {/* Sessions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">Sessions</h2>
          <span className="text-sm text-muted-foreground">
            {visibleSessions.length} session{visibleSessions.length !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Style</TableHead>
                <TableHead className="text-right">Credits</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Completed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleSessions.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-muted-foreground py-8"
                  >
                    No sessions found.
                  </TableCell>
                </TableRow>
              ) : (
                visibleSessions.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell>
                      <Link
                        href={`/users/${uid}/sessions/${session.id}`}
                        className="font-medium text-foreground hover:underline"
                      >
                        {session.name || session.id}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getSessionStatusVariant(session.status)}>
                        {session.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {session.style}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {session.credits_used}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDateTime(session.created_at)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDateTime(session.completed_at)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
