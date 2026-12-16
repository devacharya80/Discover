import { useState, useEffect, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getCompany,
  updateCompany,
  createCompanyLocation,
  updateCompanyLocation,
  deleteCompanyLocation,
} from "../../api/company.api";
import { managedJobs, createCompanyJob, updateCompanyJob, type CreateJobInput } from "../../api/job.api";
import {
  getCompanyApplications,
  updateCompanyApplication,
  type CompanyApplication,
} from "../../api/company-admin.api";
import type { CompanyWithLocations, CompanyLocation } from "../../types/company.type";
import type { Job } from "../../types/job.type";
import { useGlobalContext } from "../../context/GlobalContext";
const next: Record<string, string[]> = {
  APPLIED: ["REVIEWING", "REJECTED"],
  REVIEWING: ["SHORTLISTED", "REJECTED"],
  SHORTLISTED: ["HIRED", "REJECTED"],
};
const choices = {
  type: ["FULL_TIME", "PART_TIME", "FREELANCE", "INTERNSHIP", "CONTRACT"],
  mode: ["REMOTE", "ON_SITE", "HYBRID"],
  experienceLevel: ["ENTRYLEVEL", "JUNIOR", "MID_LEVEL", "SENIOR", "LEAD", "EXECUTIVE"],
};
export default function CompanyManage() {
  const { companyId: id = "" } = useParams();
  return <Manage key={id} id={id} />;
}
function Manage({ id }: { id: string }) {
  const { user } = useGlobalContext();
  const role = user?.companyMembers?.find((m) => m.company.id === id)?.role;
  const admin = role === "OWNER" || role === "ADMIN";
  const [company, setCompany] = useState<CompanyWithLocations>();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [apps, setApps] = useState<CompanyApplication[]>([]);
  const [tab, open] = useState("Jobs");
  const [office, editOffice] = useState<CompanyLocation>();
  const [job, editJob] = useState<Job>();
  const [message, say] = useState("");
  const [busy, disable] = useState(false);
  const [page, setPage] = useState(1);
  const load = useCallback(async () => {
    const [c, j, a] = await Promise.all([
      getCompany(id),
      managedJobs(id, page),
      getCompanyApplications(id),
    ]);
    setCompany(c.data);
    setJobs(j);
    setApps(a);
  }, [id, page]);
  useEffect(() => {
    let live = true;
    Promise.resolve()
      .then(() => {
        if (live) return load();
      })
      .catch((e) => say(e.message));
    return () => {
      live = false;
    };
  }, [load]);
  async function run(action: () => Promise<unknown>, dest = tab) {
    disable(true);
    say("");
    try {
      await action();
      await load();
      editOffice(undefined);
      editJob(undefined);
      open(dest);
      say("Changes saved.");
    } catch (e) {
      say((e as Error).message);
    } finally {
      disable(false);
    }
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const field = (key: string) => String(data.get(key) ?? "").trim();
    const num = (key: string) => (field(key) ? Number(field(key)) : null);
    if (tab === "Profile")
      return run(() =>
        updateCompany(id, {
          name: field("name"),
          industry: field("industry"),
          description: field("description"),
          website: field("website") || null,
          logoUrl: field("logoUrl") || null,
        }),
      );
    if (tab === "Locations") {
      const payload = {
        name: field("name"),
        address: field("address"),
        city: field("city"),
        state: field("state"),
        country: field("country"),
        pincode: field("pincode"),
        latitude: num("latitude"),
        longitude: num("longitude"),
        isPrimary: !!office?.isPrimary || data.has("primary"),
      };
      return run(() =>
        office ? updateCompanyLocation(id, office.id, payload) : createCompanyLocation(id, payload),
      );
    }
    const payload = {
      title: field("title"),
      description: field("description"),
      locationId: field("locationId") || null,
      type: field("type") as CreateJobInput["type"],
      mode: field("mode") as CreateJobInput["mode"],
      experienceLevel: field("experienceLevel") as CreateJobInput["experienceLevel"],
      salaryMin: num("salaryMin"),
      salaryMax: num("salaryMax"),
      skills: field("skills")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      expiresAt: field("expiresAt") ? new Date(field("expiresAt") + "T23:59:59").toISOString() : null,
    };
    return run(
      () =>
        job
          ? updateCompanyJob(id, job.id, payload)
          : createCompanyJob(id, { ...payload, status: field("status") === "DRAFT" ? "DRAFT" : "ACTIVE" }),
      "Jobs",
    );
  }
  return (
    <aside className="workspace">
      <Link to={"/company/" + id}>&larr; Company page</Link>
      <h1>{company?.name ?? "Manage company"}</h1>
      {message && <p role="status">{message}</p>}
      {!company ? (
        message ? (
          <button onClick={() => load().catch((e) => say(e.message))}>Retry</button>
        ) : (
          <p>Loading...</p>
        )
      ) : (
        <fieldset disabled={busy}>
          <nav className="actions">
            {["Jobs", "Post job", "Applications", ...(admin ? ["Locations", "Profile"] : [])].map((t) => (
              <button
                key={t}
                className={tab === t ? "primary" : ""}
                onClick={() => {
                  editJob(undefined);
                  editOffice(undefined);
                  say("");
                  open(t);
                }}
              >
                {t}
              </button>
            ))}
            {admin && <Link to="team">Team</Link>}
          </nav>
          {tab === "Jobs" && (
            <section>
              {!jobs.length && <p>No platform jobs on this page.</p>}
              {jobs.map((j) => (
                <article className="row" key={j.id}>
                  <strong>{j.title}</strong>
                  <p>
                    {j.status} / {j.location?.city || j.mode}{" "}
                    {j.expiresAt && " / Expires " + new Date(j.expiresAt).toLocaleDateString()}
                  </p>
                  <div className="actions">
                    <button
                      onClick={() => {
                        editJob(j);
                        open("Post job");
                      }}
                    >
                      Edit
                    </button>
                    {(["ACTIVE", "PAUSED", "CLOSED"] as const)
                      .filter((v) => v !== j.status)
                      .map((status) => (
                        <button
                          key={status}
                          onClick={() => run(() => updateCompanyJob(id, j.id, { status }))}
                        >
                          {{ ACTIVE: "Publish", PAUSED: "Pause", CLOSED: "Close" }[status]}
                        </button>
                      ))}
                  </div>
                </article>
              ))}
              <div className="actions">
                <button disabled={page === 1} onClick={() => setPage(page - 1)}>
                  Previous
                </button>
                {page}
                <button disabled={jobs.length < 25} onClick={() => setPage(page + 1)}>
                  Next
                </button>
              </div>
            </section>
          )}
          {tab === "Post job" && (
            <form onSubmit={submit}>
              <label>
                Job title
                <input name="title" required defaultValue={job?.title} />
              </label>
              <label>
                Description
                <textarea name="description" required minLength={10} defaultValue={job?.description} />
              </label>
              {Object.entries(choices).map(([k, values]) => (
                <label key={k}>
                  {k}
                  <select name={k} defaultValue={job?.[k as keyof typeof choices]}>
                    {values.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              ))}
              <label>
                Office
                <select name="locationId" defaultValue={job?.location?.id}>
                  <option value="">No office</option>
                  {company.companyLocations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} / {l.city}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Skills, comma separated
                <input name="skills" required defaultValue={job?.skills.join(", ")} />
              </label>
              {(["salaryMin", "salaryMax"] as const).map((k) => (
                <label key={k}>
                  {k}
                  <input name={k} type="number" min="0" defaultValue={job?.[k] ?? ""} />
                </label>
              ))}
              <label>
                Expires at end of day
                <input
                  type="date"
                  name="expiresAt"
                  defaultValue={job?.expiresAt ? new Date(job.expiresAt).toLocaleDateString("sv-SE") : ""}
                />
              </label>
              {!job && (
                <label>
                  Status
                  <select name="status">
                    <option>DRAFT</option>
                    <option>ACTIVE</option>
                  </select>
                </label>
              )}
              <button className="primary">Save job</button>
            </form>
          )}
          {tab === "Locations" && (
            <>
              {company.companyLocations.map((l) => (
                <article key={l.id} className="row">
                  <strong>
                    {l.name} / {l.city}
                  </strong>
                  <div className="actions">
                    <button onClick={() => editOffice(l)}>Edit</button>
                    {l.isPrimary ? (
                      "Primary"
                    ) : (
                      <button
                        onClick={() => run(() => updateCompanyLocation(id, l.id, { isPrimary: true }))}
                      >
                        Make primary
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (confirm("Delete this location?")) run(() => deleteCompanyLocation(id, l.id));
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
              <form
                key={office?.id ?? company.updatedAt.toString() + company.companyLocations.length}
                onSubmit={submit}
              >
                <h2>{office ? "Edit" : "Add"} location</h2>
                {(
                  [
                    "name",
                    "address",
                    "city",
                    "state",
                    "country",
                    "pincode",
                    "latitude",
                    "longitude",
                  ] as const
                ).map((k) => (
                  <label key={k}>
                    {k}
                    <input
                      name={k}
                      required={!["latitude", "longitude"].includes(k)}
                      type={["latitude", "longitude"].includes(k) ? "number" : "text"}
                      step="any"
                      defaultValue={office?.[k] ?? (k === "country" ? "INDIA" : "")}
                    />
                  </label>
                ))}
                {!office?.isPrimary && (
                  <label>
                    <input name="primary" type="checkbox" /> Primary location
                  </label>
                )}
                <button className="primary">Save location</button>
                {office && (
                  <button type="button" onClick={() => editOffice(undefined)}>
                    Cancel
                  </button>
                )}
              </form>
            </>
          )}
          {tab === "Profile" && (
            <form onSubmit={submit}>
              {(["name", "industry", "website", "logoUrl"] as const).map((k) => (
                <label key={k}>
                  {k}
                  <input name={k} defaultValue={company[k] ?? ""} />
                </label>
              ))}
              <label>
                Description
                <textarea name="description" defaultValue={company.description} />
              </label>
              <button className="primary">Save profile</button>
            </form>
          )}
          {tab === "Applications" && (
            <section>
              {!apps.length && <p>No applications yet.</p>}
              {apps.map((a) => (
                <article className="row" key={a.id}>
                  <strong>
                    {a.user.name} / {a.job.title}
                  </strong>
                  <p>
                    {a.user.email} / {a.status}
                  </p>
                  <div className="actions">
                    {next[a.status]?.map((v) => (
                      <button
                        key={v}
                        onClick={() =>
                          run(() => updateCompanyApplication(id, a.id, v as CompanyApplication["status"]))
                        }
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            </section>
          )}
        </fieldset>
      )}
    </aside>
  );
}
