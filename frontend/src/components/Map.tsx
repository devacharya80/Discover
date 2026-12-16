import { safeUrl } from "../utils/url";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { setWorkerUrl } from "maplibre-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Map as GLMap,
  Marker,
  NavigationControl,
  AttributionControl,
  type GeoJSONSource,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Link, useLocation } from "react-router-dom";
import { LocateFixed, MapPin, ArrowUpRight, Building2, BriefcaseBusiness } from "lucide-react";
import { calculateDistance } from "../utils/distance";
import { getCompanies } from "../api/company.api";
import type { CompanyWithLocations } from "../types/company.type";
import JobDiscoveryPanel from "./JobDiscoveryPanel";

setWorkerUrl(workerUrl);
type Point = [number, number];
const empty = { search: "", city: "", industry: "" };
const tiles = import.meta.env.VITE_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const attribution =
  import.meta.env.VITE_TILE_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function countIcon(count: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.font = "bold 24px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(count > 99 ? "99+" : String(count), 32, 33);
  return ctx.getImageData(0, 0, 64, 64);
}
function officeIcon() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 48;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(9, 6, 22, 35);
  ctx.fillRect(32, 18, 8, 23);
  ctx.fillStyle = "#007866";
  for (const x of [13, 22]) for (const y of [11, 20, 29]) ctx.fillRect(x, y, 5, 5);
  return ctx.getImageData(0, 0, 48, 48);
}
function locations(company: CompanyWithLocations) {
  return [
    ...company.companyLocations.map((l) => ({ ...l, jobId: "", title: "" })),
    ...(company.jobs ?? []).flatMap(({ id, title, externalJob: j }) =>
      j
        ? [
            {
              id: "job-" + id,
              jobId: id,
              title,
              name: j.externalLocationName || j.externalCity || "Location unavailable",
              city: j.externalCity ?? "",
              latitude: j.externalLatitude,
              longitude: j.externalLongitude,
            },
          ]
        : [],
    ),
  ];
}
function matchesCity(value: string, city: string) {
  const normalize = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .replaceAll("bangalore", "bengaluru")
      .replaceAll("cochin", "kochi")
      .replaceAll("mysore", "mysuru")
      .replaceAll("pondicherry", "puducherry")
      .replaceAll("trivandrum", "thiruvananthapuram")
      .replaceAll("vizag", "visakhapatnam")
      .replaceAll("mangalore", "mangaluru");
  return normalize(value).includes(normalize(city));
}
export default function MapView() {
  const container = useRef<HTMLDivElement>(null);
  const fitted = useRef("");
  const ref = useRef<GLMap | null>(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState(empty);

  const [status, setStatus] = useState("Loading companies...");
  const [retry, setRetry] = useState(0);
  const [selection, select] = useState<string[]>([]);
  const [limit, more] = useState(50);
  const [officesOnly, filterOffices] = useState(false);
  const [area, focusArea] = useState<Point>();
  const [position, locate] = useState<Point>();
  const [list, setList] = useState(false);
  const [jobs, setJobs] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    if (!container.current) return;
    let map: GLMap;
    try {
      map = new GLMap({
        container: container.current,
        center: [77.5946, 12.9716],
        zoom: 11,
        maxZoom: 19,
        attributionControl: false,
        style: {
          version: 8,
          sources: { base: { type: "raster", tiles: [tiles], tileSize: 256, maxzoom: 19, attribution } },
          layers: [{ id: "base", type: "raster", source: "base", paint: { "raster-saturation": -0.45 } }],
        },
      });
    } catch {
      queueMicrotask(() => {
        setList(true);
        setNotice("Map unavailable. Use the company list.");
      });
      return;
    }
    ref.current = map;
    map.addControl(new AttributionControl({ compact: false }));
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    map.on("error", () => setNotice("Map could not load fully. Company search is available."));
    map.on("load", () => {
      map.addSource("offices", {
        type: "geojson",
        cluster: true,
        clusterRadius: 42,
        clusterMaxZoom: 16,
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "pins",
        source: "offices",
        type: "circle",
        paint: {
          "circle-radius": ["case", ["has", "point_count"], 17, ["case", ["get", "office"], 14, 9]],
          "circle-color": [
            "case",
            ["has", "point_count"],
            "#122e48",
            ["case", ["get", "office"], "#007866", "#b45309"],
          ],
          "circle-stroke-width": 3,
          "circle-stroke-color": "white",
        },
      });
      map.on("styleimagemissing", ({ id }) => {
        if (/^group-[0-9]+$/.test(id) && !map.hasImage(id))
          map.addImage(id, countIcon(Number(id.slice(6))), { pixelRatio: 2 });
      });
      map.addLayer({
        id: "counts",
        type: "symbol",
        source: "offices",
        filter: ["has", "point_count"],
        layout: {
          "icon-image": ["concat", "group-", ["to-string", ["min", 100, ["get", "point_count"]]]],
          "icon-allow-overlap": true,
        },
      });
      map.addImage("office-icon", officeIcon(), { pixelRatio: 2 });
      map.addLayer({
        id: "office-icons",
        type: "symbol",
        source: "offices",
        filter: ["==", ["get", "office"], true],
        layout: { "icon-image": "office-icon", "icon-allow-overlap": true },
      });
      map.on("mouseenter", "pins", () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "pins", () => {
        map.getCanvas().style.cursor = "";
      });
      map.on("click", (e) => {
        const hits = map.queryRenderedFeatures(e.point, { layers: ["pins"] });
        const cluster = hits.find((h) => h.properties.cluster);
        if (cluster) {
          if (cluster.geometry.type === "Point") {
            const [lng, lat] = cluster.geometry.coordinates;
            map.easeTo({ center: [lng, lat], zoom: Math.min(18, map.getZoom() + 3) });
            if (map.getZoom() >= 13) {
              const source = map.getSource<GeoJSONSource>("offices");
              void source
                ?.getClusterLeaves(cluster.properties.cluster_id, cluster.properties.point_count, 0)
                .then((leaves) => {
                  if (
                    ref.current === map &&
                    leaves.every(
                      (f) =>
                        f.geometry.type === "Point" &&
                        Math.abs(f.geometry.coordinates[0] - lng) < 0.0001 &&
                        Math.abs(f.geometry.coordinates[1] - lat) < 0.0001,
                    )
                  ) {
                    select(leaves.map((f) => String(f.properties?.id)));
                  }
                })
                .catch(() => setNotice("Zoom in to see the individual listings."));
            }
          }
          return;
        }
        select([...new Set(hits.map((h) => String(h.properties.id)))]);
      });
      setReady(true);
    });
    const resize = new ResizeObserver(() => map.resize());
    resize.observe(container.current);
    return () => {
      resize.disconnect();
      ref.current = null;
      map.remove();
    };
  }, []);
  const [data, setData] = useState<CompanyWithLocations[]>([]);
  useEffect(() => {
    let live = true;
    if (pathname !== "/") return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setStatus("Loading companies...");
      more(50);
      focusArea(undefined);
      async function load() {
        const all = new Map<string, CompanyWithLocations>();
        for (let page = 1; page <= 40; page++) {
          const r = await getCompanies({ ...query, page }, controller.signal);
          const count = all.size;
          for (const c of r.data) all.set(c.id, c);
          if (r.data.length < 500 || count === all.size) break;
        }
        return { data: [...all.values()] };
      }
      load()
        .then((r) => {
          if (live) {
            setData(r.data);
            setStatus(r.data.length ? "" : "No matching companies.");
          }
        })
        .catch(() => {
          if (live) {
            setData([]);
            setStatus("Company search unavailable.");
          }
        });
    }, 250);
    return () => {
      controller.abort();
      live = false;
      clearTimeout(timer);
    };
  }, [query, retry, pathname]);
  const companies = useMemo(
    () => (officesOnly ? data.filter((c) => c.companyLocations.length) : data),
    [data, officesOnly],
  );
  const pins = useMemo(
    () =>
      companies.flatMap((company) =>
        locations(company).flatMap((location) => {
          const { latitude: y, longitude: x, city } = location;
          if (
            x == null ||
            y == null ||
            !(Math.abs(x) <= 180 && Math.abs(y) <= 90) ||
            (officesOnly && location.jobId) ||
            !matchesCity(city + " " + location.name, query.city)
          )
            return [];
          return [{ company, location, point: [x, y] as Point }];
        }),
      ),
    [companies, query.city, officesOnly],
  );
  useEffect(() => {
    const map = ref.current;
    if (!map || !ready) return;
    map.getSource<GeoJSONSource>("offices")?.setData({
      type: "FeatureCollection",
      features: pins.map((p) => ({
        type: "Feature",
        properties: { id: p.location.id, office: !p.location.jobId },
        geometry: { type: "Point", coordinates: p.point },
      })),
    });
    const boundsKey = JSON.stringify([query, pins.map((p) => p.point).sort()]);
    if (
      pins.length &&
      pathname === "/" &&
      fitted.current !== boundsKey &&
      !(position && !query.city && !query.search && !query.industry)
    ) {
      fitted.current = boundsKey;
      const xs = pins.map((p) => p.point[0]),
        ys = pins.map((p) => p.point[1]);
      map.fitBounds(
        [
          [Math.min(...xs), Math.min(...ys)],
          [Math.max(...xs), Math.max(...ys)],
        ],
        { padding: 55, maxZoom: 14 },
      );
    }
  }, [ready, pins, query, pathname, position]);
  useEffect(() => {
    if (!position || !ref.current) return;
    const marker = new Marker({ color: "#2563eb" }).setLngLat(position).addTo(ref.current);
    ref.current.flyTo({ center: position, zoom: 13 });
    return () => {
      marker.remove();
    };
  }, [position]);
  function near() {
    if (!navigator.geolocation) return setNotice("Location unavailable. Search by city.");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        focusArea(undefined);
        setQuery(empty);
        select([]);
        more(50);
        locate([p.coords.longitude, p.coords.latitude]);
        setNotice("");
      },
      () => setNotice("Location unavailable. Search by city."),
      { timeout: 10000 },
    );
  }
  const pinIndex = useMemo(() => new Map(pins.map((p) => [p.location.id, p])), [pins]);
  const ordered = useMemo(() => {
    const origin = area ?? position;
    if (!origin) return companies;
    const distances = new Map<string, number>();
    for (const p of pins) {
      const d = calculateDistance(origin[1], origin[0], p.point[1], p.point[0]);
      distances.set(p.company.id, Math.min(d, distances.get(p.company.id) ?? Infinity));
    }
    return [...companies].sort(
      (a, b) => (distances.get(a.id) ?? Infinity) - (distances.get(b.id) ?? Infinity),
    );
  }, [area, position, companies, pins]);
  const distance = (p: Point) =>
    position
      ? " / ~" + calculateDistance(position[1], position[0], p[1], p[0]).toFixed(1) + " km straight-line"
      : "";
  return (
    <div className={"explore " + (list ? "listing" : "")}>
      <section className="directory" aria-label="Discovery">
        <div className="tabs">
          <button aria-pressed={!jobs} onClick={() => setJobs(false)}>
            <Building2 size={16} /> Companies
          </button>
          <button aria-pressed={jobs} onClick={() => setJobs(true)}>
            <BriefcaseBusiness size={16} /> Jobs
          </button>
        </div>
        <div className="city-shortcuts">
          {[
            "Bengaluru",
            "Hyderabad",
            "Chennai",
            "Kochi",
            "Coimbatore",
            "Visakhapatnam",
            "Mysuru",
            "Puducherry",
            "Thiruvananthapuram",
            "Vijayawada",
            "Madurai",
            "Mangaluru",
          ].map((city) => (
            <button
              key={city}
              aria-pressed={query.city === city}
              onClick={() => {
                select([]);
                setQuery({ ...empty, city: query.city === city ? "" : city });
              }}
            >
              {city}
            </button>
          ))}
        </div>
        <div hidden={!jobs}>
          <JobDiscoveryPanel
            city={query.city}
            onCityChange={(city) => {
              select([]);
              setQuery({ ...empty, city });
            }}
            enabled={jobs && pathname === "/"}
          />
        </div>
        <div hidden={jobs}>
          <h1>Explore companies</h1>
          <div className="office-tools">
            <button onClick={near}>Near me</button>
            <button
              onClick={() => {
                const c = ref.current?.getCenter();
                if (c) {
                  focusArea([c.lng, c.lat]);
                  more(50);
                }
              }}
            >
              Nearest to map centre
            </button>
          </div>
          <label className="block mb-3">
            <input
              type="checkbox"
              checked={officesOnly}
              onChange={(e) => {
                filterOffices(e.target.checked);
                select([]);
              }}
            />{" "}
            Offices only
          </label>
          <p className="mb-3 text-xs">
            <span className="text-teal-800">Green buildings: offices</span> /{" "}
            <span className="text-amber-800">Amber dots: job areas</span>
            {area ? " / Sorted from map centre" : position ? " / Nearest first" : ""}
          </p>
          <div className="fields">
            {(["search", "city", "industry"] as const).map((k) => (
              <input
                key={k}
                aria-label={k === "search" ? "Company search" : k}
                placeholder={{ search: "Company name or keyword", city: "City", industry: "Industry" }[k]}
                value={query[k]}
                onChange={(e) => {
                  select([]);
                  setQuery({ ...query, [k]: e.target.value });
                }}
              />
            ))}
          </div>
          {companies.some((c) => c.jobs?.length) && (
            <p className="mt-3 text-xs text-slate-600">
              Job pins show approximate areas from Adzuna. Office addresses are listed separately.
            </p>
          )}
          <div className="resultbar">
            <span role="status">
              {status ||
                String(companies.length) +
                  (companies.length === 1 ? " company / " : " companies / ") +
                  pins.length +
                  " map locations"}
            </span>
            <button
              onClick={() => {
                setQuery(empty);
                select([]);
              }}
            >
              Clear
            </button>
          </div>
          {status.includes("unavailable") && <button onClick={() => setRetry(retry + 1)}>Retry</button>}
          {!status && companies.length === 0 && <p>No offices match this search.</p>}
          {!status &&
            ordered.slice(0, limit).map((c) => (
              <article className="row" key={c.id}>
                <Link to={"/company/" + c.id}>
                  {safeUrl(c.logoUrl) ? (
                    <img
                      className="size-8 object-contain"
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      src={c.logoUrl}
                    />
                  ) : (
                    <span className="flex size-8 items-center justify-center rounded-lg bg-teal-50 text-teal-800">
                      <Building2 size={18} />
                    </span>
                  )}
                  {c.name} <ArrowUpRight size={16} />
                </Link>
                <p>
                  {c.industry === "Not supplied" ? "Adzuna" : c.industry} /{" "}
                  {c._count?.jobs ? c._count.jobs + " open jobs" : "No jobs listed"}{" "}
                  {c.verificationStatus === "VERIFIED" && " / Verified"}
                </p>
                {c.jobs?.map((j) => (
                  <Link key={j.id} to={"/job/" + j.id}>
                    {j.title} &rarr;
                  </Link>
                ))}
                {locations(c).map((l) => {
                  const pin = pinIndex.get(l.id);
                  return pin ? (
                    <button
                      key={l.id}
                      onClick={() => {
                        setList(false);
                        select([l.id]);
                        ref.current?.easeTo({ center: pin.point, zoom: 18 });
                      }}
                    >
                      <MapPin size={14} />
                      {l.jobId ? "Job area: " + l.name : l.city || l.name}
                      {distance(pin.point)}
                    </button>
                  ) : (
                    <p key={l.id}>{l.jobId ? "Job area: " + l.name : l.city || l.name}</p>
                  );
                })}
              </article>
            ))}
          {!status && ordered.length > limit && (
            <button className="primary" onClick={() => more(limit + 50)}>
              Show more companies
            </button>
          )}
        </div>
      </section>
      <div className="atlas">
        <div ref={container} className="absolute inset-0" />
        <button className="near" onClick={near}>
          <LocateFixed size={17} /> Locate me
        </button>
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        {selection.length > 0 && (
          <div className="preview">
            <button className="float-right" onClick={() => select([])}>
              Close
            </button>
            {pins
              .filter((p) => selection.includes(p.location.id))
              .map((p) => (
                <article key={p.location.id} className="row">
                  <Link to={"/company/" + p.company.id}>
                    {p.company.name} <ArrowUpRight size={16} />
                  </Link>
                  <p>
                    {p.company.industry === "Not supplied" ? "Adzuna" : p.company.industry} /{" "}
                    {p.company._count?.jobs ? p.company._count.jobs + " open jobs" : "No jobs listed"}{" "}
                    {p.company.verificationStatus === "VERIFIED" && " / Verified"}
                  </p>
                  <p>
                    {p.location.jobId
                      ? "Approximate job area: " + p.location.name
                      : p.location.name + " / " + p.location.city}
                    {distance(p.point)}
                  </p>
                  {p.location.jobId && (
                    <Link to={"/job/" + p.location.jobId}>{p.location.title} &rarr;</Link>
                  )}
                </article>
              ))}
          </div>
        )}
      </div>
      <button className="switch" onClick={() => setList(!list)}>
        {list ? "Show map" : "Search companies & jobs"}
      </button>
    </div>
  );
}
