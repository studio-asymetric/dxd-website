import { useEffect, useRef } from "react";
import L from "leaflet";
import type { Job } from "@dxd/contract";

// Leaflet's default marker images do not survive bundling, so draw a DXD-blue square pin instead.
const pin = L.divIcon({ className: "", html: '<div style="width:22px;height:22px;background:#003DFF;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.4);transform:rotate(25deg)"></div>', iconSize: [22, 22], iconAnchor: [11, 11] });

/** Approximate (city-level) location only. */
export function JobMap({ job }: { job: Job }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const map = L.map(el.current, { scrollWheelZoom: false }).setView([job.location.lat, job.location.lng], 10);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap", maxZoom: 18 }).addTo(map);
    L.marker([job.location.lat, job.location.lng], { icon: pin }).addTo(map);
    L.circle([job.location.lat, job.location.lng], { radius: 3500, color: "#003DFF", weight: 1, fillOpacity: 0.1 }).addTo(map);
    return () => { map.remove(); };
  }, [job.location.lat, job.location.lng]);
  return <div ref={el} className="map" role="img" aria-label={`Mapa: ${job.location.city}`} />;
}

export function JobsMap({ jobs, onOpen }: { jobs: Job[]; onOpen: (slug: string) => void }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const map = L.map(el.current, { scrollWheelZoom: false }).setView([51.1, 10.4], 6);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap", maxZoom: 18 }).addTo(map);
    jobs.forEach((j) => L.marker([j.location.lat, j.location.lng], { icon: pin, title: j.title }).addTo(map).bindTooltip(`${j.title}, ${j.location.city}`).on("click", () => onOpen(j.slug)));
    return () => { map.remove(); };
  }, [jobs, onOpen]);
  return <div ref={el} className="map" style={{ height: 520 }} />;
}
