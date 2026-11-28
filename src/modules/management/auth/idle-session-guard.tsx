import { useCallback, useEffect, useRef, useState } from "react";
import * as usersApi from "../../../apis/users-api";
import { Modal } from "../../../shared/components/modal/modal";
import { Button } from "../../../shared/components/button/button";
import { useAuth } from "./auth-context";

// Signs a portal user out after a period with no real activity
// (mouse, keyboard, touch, scroll). Background polling doesn't count.
//   50 min idle -> warning popup with a countdown
//   60 min idle -> signed out
// Activity is shared across tabs through localStorage, so working in one
// tab keeps the others alive. While active, the session cookie is renewed
// every few minutes (server-side it expires 70 min after the last renewal).
const WARN_AFTER_MS = 50 * 60 * 1000;
const LOGOUT_AFTER_MS = 60 * 60 * 1000;
const KEEP_ALIVE_EVERY_MS = 5 * 60 * 1000;
const ACTIVITY_THROTTLE_MS = 15 * 1000;

const ACTIVITY_KEY = "v4u:last-activity";
const KEEP_ALIVE_KEY = "v4u:last-keep-alive";
export const SIGNED_OUT_REASON_KEY = "v4u:signed-out-reason";

const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "wheel", "touchstart", "scroll"] as const;

function readTime(key: string): number {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}

function writeTime(key: string, value: number): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Storage blocked (private mode etc.) - this tab still tracks itself.
  }
}

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function IdleSessionGuard() {
  const { logout } = useAuth();
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const lastActivityRef = useRef(0);
  const isWarningRef = useRef(false);
  const isSigningOutRef = useRef(false);

  const keepAlive = useCallback((now: number, force = false) => {
    if (!force && now - readTime(KEEP_ALIVE_KEY) < KEEP_ALIVE_EVERY_MS) return;
    writeTime(KEEP_ALIVE_KEY, now);
    // A 401 here is picked up globally and sends the user to the login page.
    usersApi.keepAlive().catch(() => {});
  }, []);

  const recordActivity = useCallback(
    (now: number) => {
      lastActivityRef.current = now;
      writeTime(ACTIVITY_KEY, now);
      keepAlive(now);
    },
    [keepAlive],
  );

  useEffect(() => {
    recordActivity(Date.now());

    function onActivity() {
      // Once the warning is up, only the "Stay signed in" button counts.
      if (isWarningRef.current) return;
      const now = Date.now();
      if (now - lastActivityRef.current < ACTIVITY_THROTTLE_MS) return;
      recordActivity(now);
    }

    function tick() {
      const lastActivity = Math.max(lastActivityRef.current, readTime(ACTIVITY_KEY));
      lastActivityRef.current = lastActivity;
      const idleFor = Date.now() - lastActivity;

      if (idleFor >= LOGOUT_AFTER_MS) {
        if (isSigningOutRef.current) return;
        isSigningOutRef.current = true;
        try {
          sessionStorage.setItem(
            SIGNED_OUT_REASON_KEY,
            "You were signed out after 1 hour without activity. Please sign in again.",
          );
        } catch {
          // Notice just won't show.
        }
        logout();
        return;
      }
      if (idleFor >= WARN_AFTER_MS) {
        isWarningRef.current = true;
        setSecondsLeft(Math.ceil((LOGOUT_AFTER_MS - idleFor) / 1000));
      } else if (isWarningRef.current) {
        // Another tab was used - close the warning here too.
        isWarningRef.current = false;
        setSecondsLeft(null);
      }
    }

    for (const name of ACTIVITY_EVENTS) {
      window.addEventListener(name, onActivity, { passive: true, capture: true });
    }
    const timer = window.setInterval(tick, 1000);
    return () => {
      for (const name of ACTIVITY_EVENTS) {
        window.removeEventListener(name, onActivity, { capture: true });
      }
      window.clearInterval(timer);
    };
  }, [logout, recordActivity]);

  const staySignedIn = useCallback(() => {
    const now = Date.now();
    isWarningRef.current = false;
    lastActivityRef.current = now;
    writeTime(ACTIVITY_KEY, now);
    keepAlive(now, true);
    setSecondsLeft(null);
  }, [keepAlive]);

  function signOutNow() {
    isSigningOutRef.current = true;
    logout();
  }

  return (
    <Modal isOpen={secondsLeft !== null} onClose={staySignedIn}>
      <div className="flex flex-col items-center text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-status-warning-bg text-status-warning-fg">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-6 w-6">
            <circle cx="12" cy="12" r="8.5" />
            <path strokeLinecap="round" d="M12 7.5V12l3 2" />
          </svg>
        </span>
        <h2 className="mt-4 text-lg font-semibold text-ink-900">Are you still there?</h2>
        <p className="mt-2 text-sm text-ink-500">
          No activity found for 50 minutes. For your security you'll be signed out in
        </p>
        <p className="mt-3 text-3xl font-semibold tracking-tight text-ink-900 tabular-nums" aria-live="polite">
          {formatCountdown(secondsLeft ?? 0)}
        </p>
        <div className="mt-6 flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-center">
          <Button variant="outline" onClick={signOutNow}>
            Sign out now
          </Button>
          <Button onClick={staySignedIn}>Stay signed in</Button>
        </div>
      </div>
    </Modal>
  );
}
