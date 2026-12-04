"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useRef } from "react";

export type MapMarker = {
  lat: number;
  lng: number;
  label: string;
  kind: "origin" | "destination" | "search";
  href?: string;
};

export type MapLine = {
  from: { lat: number; lng: number };
  to: { lat: number; lng: number };
};

type Props = {
  markers: MapMarker[];
  lines?: MapLine[];
  onMapClick?: (lat: number, lng: number) => void;
  className?: string;
  /** Map centre when there are no markers. Defaults to New Delhi. */
  fallbackCenter?: [number, number];
};

const COLORS: Record<MapMarker["kind"], string> = {
  origin: "#059669",
  destination: "#dc2626",
  search: "#2563eb",
};

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function drawLayers(
  L: typeof Leaflet,
  map: Leaflet.Map,
  layer: Leaflet.LayerGroup,
  {
    markers,
    lines,
    fallbackCenter,
  }: {
    markers: MapMarker[];
    lines: MapLine[];
    fallbackCenter: [number, number];
  },
) {
  layer.clearLayers();
  for (const line of lines) {
    L.polyline(
      [
        [line.from.lat, line.from.lng],
        [line.to.lat, line.to.lng],
      ],
      { color: "#059669", weight: 3, opacity: 0.7, dashArray: "6 6" },
    ).addTo(layer);
  }
  for (const m of markers) {
    const popup = m.href
      ? `<a href="${escapeHtml(m.href)}">${escapeHtml(m.label)}</a>`
      : escapeHtml(m.label);
    L.circleMarker([m.lat, m.lng], {
      radius: 8,
      color: "#fff",
      weight: 2,
      fillColor: COLORS[m.kind],
      fillOpacity: 1,
    })
      .bindPopup(popup)
      .bindTooltip(escapeHtml(m.label))
      .addTo(layer);
  }
  if (markers.length === 0) {
    map.setView(fallbackCenter, 11);
  } else if (markers.length === 1) {
    map.setView([markers[0].lat, markers[0].lng], 13);
  } else {
    map.fitBounds(
      L.latLngBounds(markers.map((m) => [m.lat, m.lng] as [number, number])),
      { padding: [32, 32], maxZoom: 14 },
    );
  }
}

/** An OpenStreetMap map drawn with Leaflet. Leaflet needs `window`, so it loads in the browser only. */
export function LeafletMap({
  markers,
  lines = [],
  onMapClick,
  className = "h-80",
  fallbackCenter = [28.6139, 77.209],
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layerRef = useRef<Leaflet.LayerGroup | null>(null);
  const leafletRef = useRef<typeof Leaflet | null>(null);
  const clickRef = useRef(onMapClick);
  clickRef.current = onMapClick;
  const dataRef = useRef({ markers, lines, fallbackCenter });
  dataRef.current = { markers, lines, fallbackCenter };

  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((mod) => {
      const L = (mod as unknown as { default?: typeof Leaflet }).default ?? mod;
      if (cancelled || !containerRef.current) return;
      leafletRef.current = L;
      const map = L.map(containerRef.current, { scrollWheelZoom: false });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      map.on("click", (e: Leaflet.LeafletMouseEvent) =>
        clickRef.current?.(e.latlng.lat, e.latlng.lng),
      );
      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      drawLayers(L, map, layerRef.current, dataRef.current);
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Redraw when the data changes; a key keeps this cheap and stable.
  const key = JSON.stringify([markers, lines]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: key stands in for the props, which are read via dataRef
  useEffect(() => {
    const L = leafletRef.current;
    if (L && mapRef.current && layerRef.current) {
      drawLayers(L, mapRef.current, layerRef.current, dataRef.current);
    }
  }, [key]);

  return (
    <div
      ref={containerRef}
      className={`relative z-0 w-full overflow-hidden rounded-xl border border-stone-200 bg-stone-100 ${className}`}
    />
  );
}
