import { Preferences } from "@capacitor/preferences";

/**
 * Base44 REST contract — confirmed by fetching and grepping the production
 * app's own served JS bundle at caredrive.net (which IS the Base44-hosted
 * app, not just a marketing site) rather than guessing from SDK docs alone:
 *   - base URL is the literal default `https://base44.app` (no per-app
 *     subdomain) — every request is `${SERVER_URL}/api/...`.
 *   - every request carries `X-App-Id: <appId>`.
 *   - authenticated requests carry `Authorization: Bearer <access_token>`.
 *   - file uploads go to `/integration-endpoints/Core/UploadFile`, NOT
 *     `/integrations/Core/UploadFile` as early guesses assumed.
 */
export const APP_ID = import.meta.env.VITE_BASE44_APP_ID as string;
export const SERVER_URL = (import.meta.env.VITE_BASE44_SERVER_URL as string) || "https://base44.app";
const API_BASE = `${SERVER_URL}/api`;

const TOKEN_KEY = "base44_access_token";

let tokenCache: string | null | undefined = undefined;

export async function getToken(): Promise<string | null> {
  if (tokenCache !== undefined) return tokenCache;
  const { value } = await Preferences.get({ key: TOKEN_KEY });
  tokenCache = value ?? null;
  return tokenCache;
}

export async function setToken(token: string | null): Promise<void> {
  tokenCache = token;
  if (token) {
    await Preferences.set({ key: TOKEN_KEY, value: token });
  } else {
    await Preferences.remove({ key: TOKEN_KEY });
  }
}

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

async function request<T>(
  path: string,
  init: RequestInit & { skipAuth?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "X-App-Id": APP_ID,
    ...(init.headers as Record<string, string> | undefined),
  };

  if (!init.skipAuth) {
    const token = await getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const isFormData = init.body instanceof FormData;
  if (!isFormData && init.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });

  if (res.status === 401 || res.status === 403) {
    if (!init.skipAuth) {
      await setToken(null);
    }
  }

  const text = await res.text();
  const data = text ? safeJsonParse(text) : null;

  if (!res.ok) {
    const dataMessage =
      data && typeof data === "object" && "message" in data
        ? String((data as { message: unknown }).message)
        : undefined;
    const message = dataMessage || res.statusText || "Request failed";
    console.error("API request failed", path, res.status, JSON.stringify(data));
    throw new ApiError(res.status, message, data);
  }

  return data as T;
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export interface ListOpts {
  sort?: string;
  limit?: number;
  skip?: number;
  fields?: string[];
}

export function entity<T extends { id: string }>(name: string) {
  const base = `/apps/${APP_ID}/entities/${name}`;
  return {
    async list(query?: Record<string, unknown>, opts: ListOpts = {}): Promise<T[]> {
      const params = new URLSearchParams();
      if (query && Object.keys(query).length > 0) params.set("q", JSON.stringify(query));
      if (opts.sort) params.set("sort", opts.sort);
      if (typeof opts.limit === "number") params.set("limit", String(opts.limit));
      if (typeof opts.skip === "number") params.set("skip", String(opts.skip));
      if (opts.fields?.length) params.set("fields", opts.fields.join(","));
      const qs = params.toString();
      return request<T[]>(`${base}${qs ? `?${qs}` : ""}`);
    },
    async get(id: string): Promise<T> {
      return request<T>(`${base}/${id}`);
    },
    async create(data: Partial<T>): Promise<T> {
      return request<T>(base, { method: "POST", body: JSON.stringify(data) });
    },
    async update(id: string, data: Partial<T>): Promise<T> {
      return request<T>(`${base}/${id}`, { method: "PUT", body: JSON.stringify(data) });
    },
    async remove(id: string): Promise<void> {
      await request<void>(`${base}/${id}`, { method: "DELETE" });
    },
    async bulkCreate(data: Partial<T>[]): Promise<T[]> {
      return request<T[]>(`${base}/bulk`, { method: "POST", body: JSON.stringify(data) });
    },
  };
}

export async function callFunction<TResp = unknown>(
  name: string,
  body: Record<string, unknown> = {},
): Promise<TResp> {
  return request<TResp>(`/apps/${APP_ID}/functions/${name}`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function uploadFile(
  file: File | Blob,
  filename?: string,
): Promise<{ file_url: string }> {
  const form = new FormData();
  form.append("file", file, filename ?? (file instanceof File ? file.name : "upload"));
  return request<{ file_url: string }>(`/apps/${APP_ID}/integration-endpoints/Core/UploadFile`, {
    method: "POST",
    body: form,
  });
}

export async function getMe<T = Record<string, unknown>>(): Promise<T> {
  return request<T>(`/apps/${APP_ID}/entities/User/me`);
}

export async function updateMe<T = Record<string, unknown>>(data: Partial<T>): Promise<T> {
  return request<T>(`/apps/${APP_ID}/entities/User/me`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}
