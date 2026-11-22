import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Leaflet's default icon looks up image paths at runtime in a way Vite's
// bundler can't resolve — build an explicit icon from the imported (and
// correctly bundled/hashed) asset URLs instead of patching the prototype.
const pinIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export type LatLng = { lat: number; lng: number };

// Visakhapatnam, as a sane default center before the customer picks a spot.
const DEFAULT_CENTER: LatLng = { lat: 17.6868, lng: 83.2185 };

type Props = {
  value: LatLng | null;
  onChange: (value: LatLng) => void;
};

export function LocationPinPicker({ value, onChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const center = value ?? DEFAULT_CENTER;
    const map = L.map(containerRef.current).setView([center.lat, center.lng], value ? 16 : 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([center.lat, center.lng], { draggable: true, icon: pinIcon }).addTo(map);
    marker.on("dragend", () => {
      const position = marker.getLatLng();
      onChangeRef.current({ lat: position.lat, lng: position.lng });
    });
    map.on("click", (event: L.LeafletMouseEvent) => {
      marker.setLatLng(event.latlng);
      onChangeRef.current({ lat: event.latlng.lat, lng: event.latlng.lng });
    });

    mapRef.current = map;
    markerRef.current = marker;

    // The map container isn't visible-sized until the layout settles.
    setTimeout(() => map.invalidateSize(), 0);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!value || !mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([value.lat, value.lng]);
    mapRef.current.setView([value.lat, value.lng], mapRef.current.getZoom());
  }, [value]);

  function useMyLocation() {
    setError(null);
    if (!navigator.geolocation) {
      setError("Location isn't available on this device/browser.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        onChangeRef.current({ lat: position.coords.latitude, lng: position.coords.longitude });
      },
      () => {
        setIsLocating(false);
        setError("Couldn't get your location — you can still drop the pin manually on the map.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted">Tap the map or drag the pin to your exact spot.</p>
        <button
          type="button"
          onClick={useMyLocation}
          disabled={isLocating}
          className="shrink-0 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-primary/50 disabled:opacity-60"
        >
          {isLocating ? "Locating…" : "📍 Use My Location"}
        </button>
      </div>
      <div
        ref={containerRef}
        className="mt-2 h-56 w-full overflow-hidden rounded-md border border-border"
      />
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
      {value ? (
        <p className="mt-1 text-xs text-muted">
          Pin set at {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
        </p>
      ) : null}
    </div>
  );
}
