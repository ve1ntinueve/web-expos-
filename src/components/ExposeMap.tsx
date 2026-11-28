"use client";

import { useEffect, useRef, useState } from "react";
import { Map as MapLibreMap, Marker, Popup, NavigationControl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

type Category = {
  key: string;
  label: string;
  overpass: string; // Overpass-Filterausdruck, z.B. amenity=school
  color: string;
};

const CATEGORIES: Category[] = [
  { key: "school", label: "Schulen", overpass: "amenity=school", color: "#2563eb" },
  { key: "kindergarten", label: "Kitas", overpass: "amenity=kindergarten", color: "#f59e0b" },
  { key: "supermarket", label: "Supermärkte", overpass: "shop=supermarket", color: "#16a34a" },
  {
    key: "transit",
    label: "ÖPNV-Haltestellen",
    overpass: "public_transport=stop_position",
    color: "#7c3aed",
  },
  { key: "doctor", label: "Ärzte", overpass: "amenity=doctors", color: "#dc2626" },
  { key: "restaurant", label: "Restaurants", overpass: "amenity=restaurant", color: "#ea580c" },
];

const RADIUS_METERS = 1500;

async function queryOverpass(lat: number, lng: number, overpassFilter: string) {
  const [key, value] = overpassFilter.split("=");
  const query = `
    [out:json][timeout:15];
    (
      node["${key}"="${value}"](around:${RADIUS_METERS},${lat},${lng});
    );
    out center ${50};
  `;
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    body: query,
  });
  if (!res.ok) return [];
  const json = await res.json();
  return (json.elements ?? []) as Array<{ lat: number; lon: number; tags?: Record<string, string> }>;
}

export default function ExposeMap({ token, lat, lng }: { token: string; lat: number; lng: number }) {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Record<string, Marker[]>>({});
  const [active, setActive] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;

    const map = new MapLibreMap({
      container: mapContainer.current,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [lng, lat],
      zoom: 14,
    });
    map.addControl(new NavigationControl(), "top-right");

    new Marker({ color: "#111827" })
      .setLngLat([lng, lat])
      .setPopup(new Popup().setText("Diese Immobilie"))
      .addTo(map);

    mapRef.current = map;
    return () => map.remove();
  }, [lat, lng]);

  async function toggleCategory(cat: Category) {
    const nowActive = !active[cat.key];
    setActive((s) => ({ ...s, [cat.key]: nowActive }));

    // Filter-Nutzung an unser Tracking melden (schlägt auch fehl, wenn der
    // Link gerade keine onOffice-Verbindung hat - UI soll trotzdem weiterlaufen).
    fetch("/api/filter-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        category: cat.key,
        value: cat.label,
        action: nowActive ? "add" : "remove",
      }),
    }).catch(() => {});

    const map = mapRef.current;
    if (!map) return;

    if (!nowActive) {
      (markersRef.current[cat.key] ?? []).forEach((m) => m.remove());
      markersRef.current[cat.key] = [];
      return;
    }

    setLoading((s) => ({ ...s, [cat.key]: true }));
    try {
      const points = await queryOverpass(lat, lng, cat.overpass);
      const markers = points.map((p) => {
        const el = document.createElement("div");
        el.style.width = "14px";
        el.style.height = "14px";
        el.style.borderRadius = "50%";
        el.style.background = cat.color;
        el.style.border = "2px solid white";
        el.style.boxShadow = "0 0 2px rgba(0,0,0,0.5)";

        const name = p.tags?.name ?? cat.label;
        return new Marker({ element: el })
          .setLngLat([p.lon, p.lat])
          .setPopup(new Popup().setText(name))
          .addTo(map);
      });
      markersRef.current[cat.key] = markers;
    } finally {
      setLoading((s) => ({ ...s, [cat.key]: false }));
    }
  }

  const activeLabels = CATEGORIES.filter((c) => active[c.key]).map((c) => c.label);

  return (
    <div className="relative w-full h-[480px] rounded-lg overflow-hidden border">
      <div ref={mapContainer} className="absolute inset-0" />

      <div className="absolute top-3 left-3 z-10 bg-white/95 backdrop-blur rounded-lg shadow p-3 w-56 space-y-2">
        <div className="text-xs font-semibold text-gray-500 uppercase">Umgebung filtern</div>
        {CATEGORIES.map((cat) => (
          <label key={cat.key} className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={!!active[cat.key]}
              onChange={() => toggleCategory(cat)}
            />
            <span
              className="inline-block w-2.5 h-2.5 rounded-full"
              style={{ background: cat.color }}
            />
            {cat.label}
            {loading[cat.key] && <span className="text-gray-400">…</span>}
          </label>
        ))}
      </div>

      {activeLabels.length > 0 && (
        <div className="absolute bottom-3 left-3 z-10 bg-white/95 backdrop-blur rounded-lg shadow px-3 py-2 text-xs text-gray-600 max-w-xs">
          Aktive Filter: {activeLabels.join(", ")}
        </div>
      )}
    </div>
  );
}
