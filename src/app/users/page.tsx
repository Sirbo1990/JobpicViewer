import { getUsers, getStats } from "@/services/firestore";
import { Card, CardContent } from "@/components/ui/card";
import { UserListClient } from "./user-list-client";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const [users, stats] = await Promise.all([getUsers(), getStats()]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">Total Users</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.totalSessions}</div>
            <p className="text-xs text-muted-foreground">Total Sessions</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.totalGenerations}</div>
            <p className="text-xs text-muted-foreground">Total Generations</p>
          </CardContent>
        </Card>
      </div>
      <UserListClient users={users} />
    </div>
  );
}
