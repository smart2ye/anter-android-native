import { API_BASE_URL } from "./config";
import { session } from "./session";

type ApiOptions = RequestInit & { authenticated?: boolean };

export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { authenticated = true, headers, ...init } = options;
  const token = authenticated ? await session.getToken() : null;
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.body && !isFormData ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof payload?.error === "string"
      ? payload.error
      : `تعذر إكمال الطلب (HTTP ${response.status})`;
    throw new Error(message);
  }
  return payload as T;
}

export type AnterUser = {
  id: number;
  username: string;
  name: string;
  avatar?: string;
  bio?: string;
  isOnline?: boolean;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  isVerified?: boolean;
  isFounder?: boolean;
  isEarlyMember?: boolean;
  isFollowing?: boolean;
  isFollowedBy?: boolean;
  isPrivate?: boolean;
  followerCount?: number;
  followingCount?: number;
  hideFollowers?: boolean;
};

export type Conversation = {
  username: string;
  name?: string;
  avatar?: string;
  lastMessage?: string;
  updatedAt?: string;
  unreadCount?: number;
};
