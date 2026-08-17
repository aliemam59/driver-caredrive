import { useEffect, useRef } from "react";

/**
 * Prefers Capacitor's keep-awake plugin (reliable in native WebViews); falls
 * back to the web Wake Lock API when running in a plain browser tab.
 */
export function useWakeLock(active: boolean) {
  const webLockRef = useRef<any>(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    (async () => {
      try {
        const { KeepAwake } = await import("@capacitor-community/keep-awake");
        await KeepAwake.keepAwake();
      } catch {
        try {
          if ("wakeLock" in navigator) {
            webLockRef.current = await (navigator as any).wakeLock.request("screen");
          }
        } catch {
          // Wake lock unavailable — non-fatal, trip controls still work.
        }
      }
    })();

    return () => {
      if (cancelled) return;
      (async () => {
        try {
          const { KeepAwake } = await import("@capacitor-community/keep-awake");
          await KeepAwake.allowSleep();
        } catch {
          /* noop */
        }
        try {
          await webLockRef.current?.release?.();
        } catch {
          /* noop */
        }
      })();
      cancelled = true;
    };
  }, [active]);
}
