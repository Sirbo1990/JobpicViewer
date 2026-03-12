import Link from "next/link";
import { getUser } from "@/services/firestore";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ uid: string; sessionId: string }>;
}) {
  const { uid, sessionId } = await params;

  const user = await getUser(uid);
  const userLabel = user?.email ?? uid;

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
        <span className="text-foreground font-medium">Session</span>
      </nav>

      {/* Placeholder */}
      <Card>
        <CardHeader>
          <CardTitle>Session Detail</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Session ID</dt>
              <dd className="mt-0.5 font-mono text-sm">{sessionId}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">User ID</dt>
              <dd className="mt-0.5 font-mono text-sm">{uid}</dd>
            </div>
          </dl>
          <p className="mt-6 text-sm text-muted-foreground">
            Full session pipeline view will be implemented in Phase 3.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
