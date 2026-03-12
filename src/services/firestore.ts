import "server-only";
import { db } from "@/lib/firebase-admin";
import { Timestamp } from "firebase-admin/firestore";
import type { User, Session, Transaction } from "@/types/firebase";

function serializeTimestamp(ts: unknown): string | null {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  return null;
}

export async function getStats() {
  const usersSnap = await db.collection("users").get();

  const sessionPromises = usersSnap.docs.map(async (userDoc) => {
    const sessionsSnap = await userDoc.ref.collection("sessions").get();
    let userGenerations = 0;
    for (const sessionDoc of sessionsSnap.docs) {
      const results = sessionDoc.data().results;
      if (Array.isArray(results)) {
        userGenerations += results.length;
      }
    }
    return { sessions: sessionsSnap.size, generations: userGenerations };
  });

  const results = await Promise.all(sessionPromises);
  let totalSessions = 0;
  let totalGenerations = 0;
  for (const r of results) {
    totalSessions += r.sessions;
    totalGenerations += r.generations;
  }

  return { totalUsers: usersSnap.size, totalSessions, totalGenerations };
}

export async function getUsers(): Promise<User[]> {
  const snapshot = await db.collection("users").get();
  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      email: data.email ?? "",
      displayName: data.displayName ?? data.display_name ?? null,
      credits: data.credits ?? 0,
      status: data.status ?? "active",
      onboardingCompleted: data.onboardingCompleted ?? false,
      createdAt: serializeTimestamp(data.createdAt),
      updatedAt: serializeTimestamp(data.updatedAt),
    };
  });
}

export async function getUser(uid: string): Promise<User | null> {
  const doc = await db.collection("users").doc(uid).get();
  if (!doc.exists) return null;
  const data = doc.data()!;
  return {
    id: doc.id,
    email: data.email ?? "",
    displayName: data.displayName ?? data.display_name ?? null,
    credits: data.credits ?? 0,
    status: data.status ?? "active",
    onboardingCompleted: data.onboardingCompleted ?? false,
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

export async function getSession(
  uid: string,
  sessionId: string
): Promise<Session | null> {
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

export async function getUserSessions(uid: string): Promise<Session[]> {
  const snapshot = await db
    .collection("users")
    .doc(uid)
    .collection("sessions")
    .orderBy("created_at", "desc")
    .get();
  return snapshot.docs.map((doc) => {
    const data = doc.data();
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
  });
}

export async function getUserTransactions(
  uid: string
): Promise<Transaction[]> {
  const snapshot = await db
    .collection("users")
    .doc(uid)
    .collection("transactions")
    .orderBy("created_at", "desc")
    .get();
  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      type: data.type ?? "usage",
      amount: data.amount ?? 0,
      balanceAfter: data.balanceAfter ?? 0,
      sessionId: data.sessionId,
      description: data.description ?? "",
      status: data.status ?? "pending",
      planId: data.planId,
      price: data.price,
      currency: data.currency,
      created_at: serializeTimestamp(data.created_at),
    };
  });
}
