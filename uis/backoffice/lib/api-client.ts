/**
 * Thin fetch wrapper that attaches the stored bearer token to every
 * request and handles 401 responses (token expired / invalid).
 */

const STORAGE_KEY = "trackflow_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STORAGE_KEY);
}

export function storeToken(token: string): void {
  localStorage.setItem(STORAGE_KEY, token);
}

export function removeToken(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export type ApiError = {
  status: number;
  detail: string;
  fieldErrors?: Record<string, string>;
};

function parseFieldErrors(body: unknown): Record<string, string> | undefined {
  if (Array.isArray(body)) {
    const errors: Record<string, string> = {};
    for (const item of body) {
      if (
        typeof item === "object" &&
        item !== null &&
        "loc" in item &&
        "msg" in item &&
        Array.isArray(item.loc)
      ) {
        const field = item.loc.slice(1).join(".");
        errors[field] = String(item.msg);
      }
    }
    return Object.keys(errors).length > 0 ? errors : undefined;
  }
  return undefined;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const hadToken = !!token;
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  // Only set Content-Type for non-FormData bodies
  if (
    !(options.body instanceof FormData) &&
    !headers["Content-Type"]
  ) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(path, { ...options, headers });

  if (!response.ok) {
    // If the server returned 401 our token is no longer valid
    if (response.status === 401) {
      removeToken();
      // Redirect to login when a protected API rejects the token,
      // but skip when already on /login or /register (e.g. bad credentials).
      if (
        hadToken &&
        typeof window !== "undefined" &&
        !window.location.pathname.startsWith("/login") &&
        !window.location.pathname.startsWith("/register")
      ) {
        window.location.href = "/login";
      }
    }

    let detail = `HTTP ${response.status}`;
    let body: unknown;
    try {
      body = await response.json();
      if (typeof body === "object" && body !== null && "detail" in body) {
        const d = body.detail;
        if (typeof d === "string") detail = d;
      }
    } catch {
      // response body is not JSON, keep the status text
      detail = response.statusText || detail;
    }

    const error: ApiError = {
      status: response.status,
      detail,
      fieldErrors: parseFieldErrors(body),
    };
    throw error;
  }

  // 204 No Content
  if (response.status === 204) return undefined as T;

  return response.json() as Promise<T>;
}