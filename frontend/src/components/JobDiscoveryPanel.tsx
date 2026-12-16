import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getJobs, getCompanyJobs } from "../api/job.api";
import type { JobsResponse, JobQuery } from "../types/job.type";
import Attribution from "./Attribution";
const options = {
  type: ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP", "FREELANCE"],
  mode: ["REMOTE", "HYBRID", "ON_SITE"],
  experienceLevel: ["ENTRYLEVEL", "JUNIOR", "MID_LEVEL", "SENIOR", "LEAD", "EXECUTIVE"],
  sortBy: ["createdAt", "title", "salaryMin", "salaryMax"],
  sortOrder: ["desc", "asc"],
};
export default function JobDiscoveryPanel({
  companyId,
  enabled = true,
  city,
  onCityChange,
}: {
  companyId?: string;
  enabled?: boolean;
  city?: string;
  onCityChange?: (city: string) => void;
}) {
  const [q, set] = useState<JobQuery>({});
  const [result, show] = useState<JobsResponse>();
  const [error, fail] = useState("");
  const sameCity = city === undefined || city === (q.city ?? "");
  const page = sameCity ? (q.page ?? 1) : 1;
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const t = setTimeout(() => {
      const request = companyId
        ? getCompanyJobs(companyId, q)
        : getJobs({ ...q, city: (city ?? q.city) || undefined, page });
      request
        .then((r) => {
          if (live) {
            show(r);
            fail("");
          }
        })
        .catch((e) => {
          if (live) fail(e.message);
        });
    }, 220);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [companyId, q, enabled, city, page]);
  function change(next: JobQuery) {
    show(undefined);
    fail("");
    set(next.page && city !== undefined ? { ...next, city } : next);
  }
  return (
    <section className={companyId ? "p-5" : ""}>
      <h1>Open jobs</h1>
      <div className="fields">
        {(["search", "city"] as const).map((k) => (
          <input
            key={k}
            aria-label={"Job " + k}
            placeholder={k === "search" ? "Job title, description or company" : "City"}
            value={k === "city" && city !== undefined ? city : (q[k] ?? "")}
            onChange={(e) => {
              if (k === "city") onCityChange?.(e.target.value);
              change({ ...q, page: 1, [k]: e.target.value || undefined });
            }}
          />
        ))}
        {Object.entries(options).map(([k, values]) => (
          <select
            key={k}
            aria-label={k}
            value={q[k as keyof JobQuery] ?? ""}
            onChange={(e) => change({ ...q, page: 1, [k]: e.target.value || undefined })}
          >
            <option value="">
              {
                {
                  type: "All job types",
                  mode: "All modes",
                  experienceLevel: "All levels",
                  sortBy: "Posted date",
                  sortOrder: "Descending",
                }[k]
              }
            </option>
            {values.map((v) => (
              <option key={v} value={v}>
                {v.replaceAll("_", " ").toLowerCase()}
              </option>
            ))}
          </select>
        ))}
      </div>
      <div className="resultbar">
        <span role="status">
          {error || (!result ? "Loading jobs..." : result.pagination.total + " jobs")}
        </span>
        <button
          onClick={() => {
            onCityChange?.("");
            change({});
          }}
        >
          Clear filters
        </button>
      </div>
      {error ? (
        <button onClick={() => change({ ...q })}>Retry</button>
      ) : (
        result && (
          <>
            {!result.data.length && <p>No active jobs found.</p>}
            {result.data.map((j) => (
              <article className="row" key={j.id}>
                <Link to={(companyId ? "/company/" + companyId : "") + "/job/" + j.id}>{j.title}</Link>
                <p>
                  {j.company?.name} {j.externalJob?.externalLocationName ?? j.location?.city}
                </p>
                <p>
                  {[j.type, j.mode, j.experienceLevel]
                    .filter((v) => v !== "UNKNOWN")
                    .join(" / ")
                    .replaceAll("_", " ")
                    .toLowerCase()}
                </p>
                <Attribution job={j} />
              </article>
            ))}
            <div className="resultbar">
              <button disabled={page <= 1} onClick={() => change({ ...q, page: page - 1 })}>
                Previous
              </button>
              Page {page}
              <button
                disabled={!result.pagination.hasNextPage}
                onClick={() => change({ ...q, page: page + 1 })}
              >
                Next
              </button>
            </div>
          </>
        )
      )}
    </section>
  );
}
