"use client";

import {
  API_BASE,
  clearSession,
  getAccessToken,
  getRefreshToken,
  isDemoMode,
  setTokens,
} from "./auth";
import { demoRequest } from "./demo-backend";

async function parseResponse(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function tryRefresh(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as {
      accessToken: string;
      refreshToken: string;
    };
    setTokens(data.accessToken, data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

async function realRequest(
  method: string,
  path: string,
  body?: Record<string, unknown>
): Promise<unknown> {
  const send = async () => {
    const token = getAccessToken();
    return fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  };

  let res = await send();
  if (res.status === 401 && (await tryRefresh())) {
    res = await send();
  }
  if (res.status === 401) {
    clearSession();
    throw new Error("Sesi berakhir. Silakan login kembali.");
  }
  const payload = await parseResponse(res);
  if (!res.ok) {
    const detail =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : `API Error ${res.status}`;
    throw new Error(detail);
  }
  return payload;
}

async function request(
  method: string,
  path: string,
  body?: Record<string, unknown>
): Promise<unknown> {
  if (isDemoMode()) {
    return demoRequest(method, path, body);
  }
  return realRequest(method, path, body);
}

export async function apiGet<T>(path: string): Promise<T> {
  return (await request("GET", path)) as T;
}

export async function apiPost<T = unknown>(
  path: string,
  body: Record<string, unknown>
): Promise<T> {
  return (await request("POST", path, body)) as T;
}

export async function apiPut<T = unknown>(
  path: string,
  body: Record<string, unknown>
): Promise<T> {
  return (await request("PUT", path, body)) as T;
}

export async function apiDelete<T = unknown>(path: string): Promise<T> {
  return (await request("DELETE", path)) as T;
}
