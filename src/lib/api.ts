import { API_BASE_URL } from "./config";
import { session } from "./session";

type ApiOptions = RequestInit & {
  authenticated?: boolean;
  timeoutMs?: number;
};

const DEFAULT_REQUEST_TIMEOUT_MS = 45_000;
const MAX_READ_ATTEMPTS = 2;
const RETRYABLE_STATUS = new Set([502, 503, 504]);

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const {
    authenticated = true,
    headers,
    timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    signal: callerSignal,
    ...init
  } = options;
  const token = authenticated ? await session.getToken() : null;
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  const method = (init.method || "GET").toUpperCase();
  // Retry only safe reads. Never replay a post, upload, or other mutation.
  const maxAttempts = method === "GET" || method === "HEAD" ? MAX_READ_ATTEMPTS : 1;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (callerSignal?.aborted) throw new Error("تم إلغاء الطلب.");
    const controller = new AbortController();
    let timedOut = false;
    const abortFromCaller = () => controller.abort();
    callerSignal?.addEventListener("abort", abortFromCaller, { once: true });
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, Math.max(1, timeoutMs));

    try {
      const response = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          ...(init.body && !isFormData ? { "Content-Type": "application/json" } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
      });

      if (RETRYABLE_STATUS.has(response.status) && attempt < maxAttempts) {
        lastError = new Error(`تعذر الوصول إلى الخادم مؤقتًا (HTTP ${response.status}).`);
        continue;
      }

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = typeof payload?.error === "string"
          ? payload.error
          : `تعذر إكمال الطلب (HTTP ${response.status})`;
        throw new Error(message);
      }
      return payload as T;
    } catch (error) {
      if (callerSignal?.aborted) throw new Error("تم إلغاء الطلب.");
      if (timedOut) {
        lastError = new Error("انتهت مهلة الاتصال بخوادم أنتر.");
      } else if (error instanceof TypeError) {
        lastError = new Error("تعذر الاتصال بخوادم أنتر. تحقق من الإنترنت.");
      } else {
        throw error;
      }
      if (attempt >= maxAttempts) {
        if (lastError instanceof Error && lastError.message.includes("انتهت مهلة")) {
          throw new Error("انتهت مهلة الاتصال بخوادم أنتر بعد إعادة المحاولة. تحقق من الإنترنت وحاول مجددًا.");
        }
        throw lastError;
      }
    } finally {
      clearTimeout(timeout);
      callerSignal?.removeEventListener("abort", abortFromCaller);
    }

    await wait(650 * attempt);
  }

  throw lastError instanceof Error ? lastError : new Error("تعذر الاتصال بخوادم أنتر.");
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
