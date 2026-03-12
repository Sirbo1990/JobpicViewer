import { getUsers } from "@/services/firestore";
import { UserListClient } from "./user-list-client";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const users = await getUsers();
  return <UserListClient users={users} />;
}
