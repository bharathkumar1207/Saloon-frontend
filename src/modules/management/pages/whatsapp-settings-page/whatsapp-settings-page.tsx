import { useEffect, useRef, useState } from "react";
import * as whatsappApi from "../../../../apis/whatsapp-api";
import { ApiError } from "../../../../apis/api-client";
import { useToast } from "../../../../shared/components/toast/toast-context";

const POLL_INTERVAL_MS = 2500;

export function WhatsappSettingsPage() {
  const toast = useToast();
  const [state, setState] = useState<whatsappApi.WhatsappState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }

  function refreshStatus() {
    return whatsappApi
      .getWhatsappStatus()
      .then((result) => {
        setState(result);
        if (result.status === "ready" || result.status === "idle") {
          stopPolling();
        }
        return result;
      })
      .catch(() => {});
  }

  useEffect(() => {
    // Opened mid-connection: keep checking until a QR, success or an error.
    refreshStatus().then((result) => {
      if (result && (result.status === "connecting" || result.status === "qr")) startPolling();
    });
    return () => stopPolling();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startPolling() {
    stopPolling();
    pollRef.current = setInterval(refreshStatus, POLL_INTERVAL_MS);
  }

  async function handleConnect() {
    setError(null);
    setIsStarting(true);
    try {
      const result = await whatsappApi.startWhatsapp();
      setState(result);
      if (result.status !== "ready") {
        startPolling();
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to start WhatsApp.");
    } finally {
      setIsStarting(false);
    }
  }

  async function handleLogout() {
    if (!confirm("Disconnect WhatsApp? You'll need to scan the QR code again to reconnect.")) return;
    setIsLoggingOut(true);
    try {
      const result = await whatsappApi.logoutWhatsapp();
      setState(result);
      stopPolling();
      toast.success("WhatsApp disconnected.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to disconnect WhatsApp.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  const status = state?.status ?? "idle";

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-semibold text-foreground">WhatsApp Settings</h1>
      <p className="mt-1 text-sm text-muted">
        Connect a WhatsApp number to send password-reset codes over WhatsApp. This links your
        WhatsApp account the same way WhatsApp Web does - scan the QR code from your phone.
      </p>

      <div className="mt-6 border border-border bg-surface p-5">
        {status === "ready" ? (
          <>
            <p className="text-sm font-medium text-green-700">Connected</p>
            {state?.phoneNumber ? (
              <p className="mt-1 text-sm text-muted">as +{state.phoneNumber}</p>
            ) : null}
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="btn-premium mt-4 bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
            >
              {isLoggingOut ? "Disconnecting…" : "Disconnect"}
            </button>
          </>
        ) : status === "qr" && state?.qrDataUrl ? (
          <>
            <p className="text-sm font-medium text-foreground">Scan this code</p>
            <p className="mt-1 text-sm text-muted">
              Open WhatsApp on your phone → Settings → Linked Devices → Link a Device.
            </p>
            <img src={state.qrDataUrl} alt="WhatsApp QR code" className="mt-4 h-56 w-56" />
            <p className="mt-2 text-xs text-muted">Waiting for scan…</p>
          </>
        ) : status === "connecting" ? (
          <>
            <p className="text-sm text-muted">Connecting to WhatsApp. This can take up to a minute…</p>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="mt-3 text-sm font-medium text-ink-700 underline hover:text-ink-900 disabled:opacity-60"
            >
              {isLoggingOut ? "Cancelling…" : "Cancel and start over"}
            </button>
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-foreground">Not connected</p>
            <p className="mt-1 text-sm text-muted">
              No WhatsApp number is linked yet. Connect one to enable WhatsApp password resets.
            </p>
            <button
              type="button"
              onClick={handleConnect}
              disabled={isStarting}
              className="btn-premium mt-4 bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
            >
              {isStarting ? "Starting…" : "Connect WhatsApp"}
            </button>
          </>
        )}

        {(error ?? state?.error) ? <p className="mt-3 text-sm text-red-600">{error ?? state?.error}</p> : null}
      </div>
    </div>
  );
}
