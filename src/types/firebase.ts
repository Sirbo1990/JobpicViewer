export interface User {
  id: string;
  email: string;
  displayName: string | null;
  credits: number;
  status: string; // "active" | "suspended"
  onboardingCompleted: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface Session {
  id: string;
  name: string;
  status: string; // "pending" | "generating" | "complete" | "error"
  style: string; // "professional" | "casual"
  inputs: SessionInputs;
  results?: SessionResult[];
  starredIndex: number;
  prompt?: string;
  is_deleted: boolean;
  is_shared: boolean;
  credits_used: number;
  error_message?: string;
  completed_at: string | null;
  created_at: string | null;
}

export interface SessionInputs {
  originalImage: string;
  outfit: {
    type: string; // "keep_original" | "preset" | "custom"
    presetId?: string;
    customImage?: string;
    description?: string;
  };
  scene: {
    type: string; // "preset" | "custom"
    presetId?: string;
    customImage?: string;
    description?: string;
  };
}

export interface SessionResult {
  index: number;
  imageUrl: string;
}

export interface Transaction {
  id: string;
  type: string; // "usage" | "purchase" | "bonus"
  amount: number;
  balanceAfter: number;
  sessionId?: string;
  description: string;
  status: string; // "pending" | "confirmed" | "refunded"
  planId?: string;
  price?: number;
  currency?: string;
  created_at: string | null;
}
