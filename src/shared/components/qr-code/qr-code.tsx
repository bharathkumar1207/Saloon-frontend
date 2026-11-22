import { useEffect, useState } from "react";
import QRCode from "qrcode";

// Renders entirely client-side (no network call) — the review URL embeds a
// per-bill token, so it never gets sent to a third-party QR image service.
export function QrCode({ value, size = 120 }: { value: string; size?: number }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(value, { width: size, margin: 1 }).then((url) => {
      if (!cancelled) setDataUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  if (!dataUrl) {
    return <div style={{ width: size, height: size }} className="bg-background" />;
  }

  return <img src={dataUrl} alt="Review QR code" width={size} height={size} />;
}
