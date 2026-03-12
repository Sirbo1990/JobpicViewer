import { getUsers } from "@/services/firestore";

export const dynamic = "force-dynamic"; // Disable caching -- always fetch fresh

export default async function TestPage() {
  try {
    const users = await getUsers();
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Firebase Connection Test</h1>
        <p className="text-green-600 font-semibold mb-2">
          Connected to essence-prod successfully!
        </p>
        <p className="mb-4">Found {users.length} users</p>
        <ul className="space-y-2">
          {users.slice(0, 10).map((user) => (
            <li key={user.id} className="text-sm border rounded p-2">
              <span className="font-mono text-xs text-gray-500">{user.id}</span>
              <br />
              {user.email} — {user.credits} credits — {user.status}
            </li>
          ))}
        </ul>
        {users.length > 10 && (
          <p className="mt-4 text-sm text-gray-500">
            ...and {users.length - 10} more users
          </p>
        )}
      </div>
    );
  } catch (error) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Firebase Connection Test</h1>
        <p className="text-red-600 font-semibold">Connection failed!</p>
        <pre className="mt-2 text-sm bg-red-50 p-4 rounded overflow-auto">
          {error instanceof Error ? error.message : "Unknown error"}
        </pre>
      </div>
    );
  }
}
