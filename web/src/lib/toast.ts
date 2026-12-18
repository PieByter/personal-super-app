"use client";

export type ToastKind = "success" | "error" | "info";

export interface ToastPayload {
  message: string;
  kind: ToastKind;
}

export const TOAST_EVENT = "psa-toast";

export function showToast(message: string, kind: ToastKind = "success"): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<ToastPayload>(TOAST_EVENT, { detail: { message, kind } })
  );
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
