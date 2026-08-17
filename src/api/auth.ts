import { Browser } from "@capacitor/browser";
import { App, type URLOpenListenerEvent } from "@capacitor/app";
import { APP_ID, SERVER_URL, callFunction, getMe, getToken, setToken, updateMe } from "./base44";

const REDIRECT_SCHEME =
  (import.meta.env.VITE_AUTH_REDIRECT_SCHEME as string) || "caredrivedriver://auth-callback";

export interface DriverUser {
  id: string;
  email: string;
  full_name?: string;
  role: "admin" | "parent" | "driver";
  phone?: string;
  driver_status?: "ready" | "action_required" | "not_ready" | "on_trip";
  is_on_duty?: boolean;
  vehicle_type?: string;
  vehicle_plate?: string;
  languages?: string;
  city?: string;
  [key: string]: unknown;
}

interface TokenResponse {
  access_token: string;
  [key: string]: unknown;
}

/**
 * Login/registration endpoint paths and payloads confirmed directly from
 * caredrive.net's own served bundle (grepped the minified source rather
 * than guessing from SDK docs): POST /api/apps/{appId}/auth/login,
 * /auth/register, /auth/verify-otp, /auth/resend-otp all take a flat JSON
 * body and (for login/verify-otp) return `{ access_token }`.
 */
export async function login(email: string, password: string): Promise<DriverUser> {
  const res = await fetch(`${SERVER_URL}/api/apps/${APP_ID}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-App-Id": APP_ID },
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json()) as TokenResponse;
  if (!res.ok) throw new Error((data as any)?.message || "Login failed");
  await setToken(data.access_token);
  return getMe<DriverUser>();
}

export async function register(email: string, password: string): Promise<void> {
  const res = await fetch(`${SERVER_URL}/api/apps/${APP_ID}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-App-Id": APP_ID },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as any)?.message || "Registration failed");
  }
}

export async function resendOtp(email: string): Promise<void> {
  const res = await fetch(`${SERVER_URL}/api/apps/${APP_ID}/auth/resend-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-App-Id": APP_ID },
    body: JSON.stringify({ email }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as any)?.message || "Failed to resend code");
  }
}

export async function verifyOtp(email: string, code: string): Promise<DriverUser> {
  const res = await fetch(`${SERVER_URL}/api/apps/${APP_ID}/auth/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-App-Id": APP_ID },
    body: JSON.stringify({ email, otp_code: code }),
  });
  const data = (await res.json()) as TokenResponse;
  if (!res.ok) {
    console.error("verify-otp failed", res.status, JSON.stringify(data));
    throw new Error((data as any)?.message || `Invalid or expired code (status ${res.status})`);
  }
  await setToken(data.access_token);
  return getMe<DriverUser>();
}

export async function requestPasswordReset(email: string): Promise<void> {
  const res = await fetch(`${SERVER_URL}/api/apps/${APP_ID}/auth/reset-password-request`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-App-Id": APP_ID },
    body: JSON.stringify({ email }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as any)?.message || "Failed to request password reset");
  }
}

export async function resetPassword(
  email: string,
  code: string,
  newPassword: string,
): Promise<void> {
  const res = await fetch(`${SERVER_URL}/api/apps/${APP_ID}/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-App-Id": APP_ID },
    body: JSON.stringify({ email, otp_code: code, password: newPassword }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as any)?.message || "Failed to reset password");
  }
}

/**
 * Google SSO — reproduces base44.auth.loginWithProvider("google", path)
 * exactly as constructed in the source bundle:
 *   `${appBaseUrl}/api/apps/auth/login?app_id=${appId}&from_url=${encoded}`
 * (note: this literal path is NOT nested under `/apps/{appId}/`, matching
 * the sibling `/apps/auth/logout` route found in the same bundle — Base44
 * resolves the app from the `app_id` query param for this route family).
 *
 * IMPORTANT — flagged open item: `from_url` must be an origin Base44's
 * project allows redirecting back to. In the web app this is the app's own
 * origin; here it's the custom scheme below. The Base44 project owner must
 * register `caredrivedriver://auth-callback` (or whatever
 * VITE_AUTH_REDIRECT_SCHEME is set to) as an allowed redirect target in the
 * Base44 dashboard, or this redirect will be rejected/ignored server-side —
 * that registration step cannot be done from the client.
 */
export function loginWithGoogle(): Promise<DriverUser> {
  return new Promise((resolve, reject) => {
    const fromUrl = REDIRECT_SCHEME;
    const query = `app_id=${APP_ID}&from_url=${encodeURIComponent(fromUrl)}`;
    const url = `${SERVER_URL}/api/apps/auth/login?${query}`;

    let listenerHandle: { remove: () => void } | undefined;

    const cleanup = () => {
      listenerHandle?.remove();
    };

    App.addListener("appUrlOpen", async (event: URLOpenListenerEvent) => {
      if (!event.url.startsWith(REDIRECT_SCHEME)) return;
      cleanup();
      await Browser.close().catch(() => {});
      try {
        const parsed = new URL(event.url.replace(REDIRECT_SCHEME, "https://callback"));
        const accessToken = parsed.searchParams.get("access_token");
        if (!accessToken) {
          reject(new Error("No access token returned from Google sign-in"));
          return;
        }
        await setToken(accessToken);
        const user = await getMe<DriverUser>();
        resolve(user);
      } catch (err) {
        reject(err);
      }
    }).then((handle) => {
      listenerHandle = handle;
    });

    Browser.open({ url }).catch((err) => {
      cleanup();
      reject(err);
    });
  });
}

export async function me(): Promise<DriverUser> {
  return getMe<DriverUser>();
}

export async function updateProfile(data: Partial<DriverUser>): Promise<DriverUser> {
  return updateMe<DriverUser>(data);
}

export async function assignDriverRole(): Promise<void> {
  await callFunction("assignDriverRole", {});
}

export async function isAuthenticated(): Promise<boolean> {
  const token = await getToken();
  return !!token;
}

export async function logout(): Promise<void> {
  await setToken(null);
  // Fire-and-forget: clears any Base44-side session cookie from the hosted
  // OAuth flow. Non-blocking so logout feels instant in the native app.
  fetch(`${SERVER_URL}/api/apps/auth/logout?from_url=${encodeURIComponent(REDIRECT_SCHEME)}`, {
    headers: { "X-App-Id": APP_ID },
  }).catch(() => {});
}

export { getToken, setToken } from "./base44";
