"use client";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:3000/api";

const DEMO_KEY = "psa_web_demo";
const ACCESS_KEY = "psa_web_access_token";
const REFRESH_KEY = "psa_web_refresh_token";

export function isDemoMode(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(DEMO_KEY) === "1";
}

export function hasSession(): boolean {
  if (typeof window === "undefined") return false;
  return (
    isDemoMode() || window.localStorage.getItem(ACCESS_KEY) !== null
  );
}

export function startDemo(): void {
  window.localStorage.setItem(DEMO_KEY, "1");
}

export function setTokens(accessToken: string, refreshToken: string): void {
  window.localStorage.removeItem(DEMO_KEY);
  window.localStorage.setItem(ACCESS_KEY, accessToken);
  window.localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(REFRESH_KEY);
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(DEMO_KEY);
  window.localStorage.removeItem(ACCESS_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
}
