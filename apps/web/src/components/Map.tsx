import { useEffect, useRef } from "react";
import L from "leaflet";
import type { Job } from "@dxd/contract";
import { jobsText } from "../lib/format";

// Leaflet's default marker images do not survive bundling, so draw a DXD-blue square pin instead.
const pin = L.divIcon({ className: "", html: '<div style="width:22px;height:22px;background:#003DFF;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.4);transform:rotate(25deg)"></div>', iconSize: [22, 22], iconAnchor: [11, 11] });

/** Street map in DXD colours (see .dxdmap in styles.css). On touch screens one finger scrolls the page; two fingers move and zoom the map. */
function streetMap(el: HTMLElement, center: L.LatLngExpression, zoom: number) {
  const touch = matchMedia("(pointer: coarse)").matches;
  const map = L.map(el, { scrollWheelZoom: false, dragging: !touch, touchZoom: true }).setView(center, zoom);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap", maxZoom: 18 }).addTo(map);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const hide = () => { clearTimeout(timer); el.classList.remove("hint"); };
  const onMove = (e: TouchEvent) => {
    if (e.touches.length > 1) return hide();
    el.classList.add("hint");
    clearTimeout(timer);
    timer = setTimeout(hide, 900);
  };
  if (touch) el.addEventListener("touchmove", onMove, { passive: true });
  return { map, destroy: () => { hide(); el.removeEventListener("touchmove", onMove); map.remove(); } };
}

/** Approximate (city-level) location only. */
export function JobMap({ job }: { job: Job }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const { map, destroy } = streetMap(el.current, [job.location.lat, job.location.lng], 10);
    L.marker([job.location.lat, job.location.lng], { icon: pin }).addTo(map);
    L.circle([job.location.lat, job.location.lng], { radius: 3500, color: "#6f8dff", weight: 2, fillColor: "#003DFF", fillOpacity: 0.3 }).addTo(map);
    return destroy;
  }, [job.location.lat, job.location.lng]);
  return <div ref={el} className="map dxdmap" role="img" aria-label={`Mapa: ${job.location.city}`} />;
}

export function JobsMap({ jobs, onOpen }: { jobs: Job[]; onOpen: (slug: string) => void }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const { map, destroy } = streetMap(el.current, [51.1, 10.4], 6);
    jobs.forEach((j) => L.marker([j.location.lat, j.location.lng], { icon: pin, title: j.title }).addTo(map).bindTooltip(`${j.title}, ${j.location.city}`).on("click", () => onOpen(j.slug)));
    return destroy;
  }, [jobs, onOpen]);
  return <div ref={el} className="map dxdmap" style={{ height: 520 }} />;
}

/** Simple overview map: muted dark basemap, one blue dot per city. Hover shows the city and job count, click opens that city's jobs. */
export function JobsOverviewMap({ jobs, onCity }: { jobs: Job[]; onCity: (city: string) => void }) {
  const el = useRef<HTMLDivElement>(null);
  // Kept in a ref so a new callback does not rebuild the map.
  const pick = useRef(onCity);
  useEffect(() => { pick.current = onCity; });
  useEffect(() => {
    if (!el.current) return;
    const map = L.map(el.current, { scrollWheelZoom: false, zoomControl: false, attributionControl: false, dragging: false, doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false });
    // No tiles: just land shapes (Natural Earth) on a flat background, so no terrain, labels or maritime claims.
    let gone = false;
    fetch(`${import.meta.env.BASE_URL}europe-borders.json`).then((r) => r.json()).then((geo) => {
      if (gone) return;
      L.geoJSON(geo, {
        interactive: false,
        style: (f) => f?.properties?.n === "Germany"
          ? { color: "#6f8dff", weight: 2, fillColor: "#16275c", fillOpacity: 1 }
          : { color: "#3a4a78", weight: 1, fillColor: "#0f1b3d", fillOpacity: 1 },
      }).addTo(map);
    }).catch(() => {});
    const byCity = new Map<string, Job[]>();
    jobs.forEach((j) => { const k = j.location.city; byCity.set(k, [...(byCity.get(k) ?? []), j]); });
    const pts: L.LatLngExpression[] = [];
    byCity.forEach((list, city) => {
      const { lat, lng } = list[0].location;
      pts.push([lat, lng]);
      L.marker([lat, lng], { icon: L.divIcon({ className: "", iconSize: [16, 16], iconAnchor: [8, 8], html: '<div class="cdot"></div>' }), title: city })
        .addTo(map)
        .bindTooltip(`${city}: ${jobsText(list.length)}`, { direction: "top", offset: [0, -8] })
        .on("click", () => pick.current(city));
    });
    if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [60, 60], maxZoom: 7 }); else map.setView([51.1, 10.4], 6);
    return () => { gone = true; map.remove(); };
  }, [jobs]);
  return <div ref={el} className="map ovmap" role="img" aria-label="Mapa všetkých ponúk" />;
}
