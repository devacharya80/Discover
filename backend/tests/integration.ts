import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import type { AddressInfo } from "node:net";

test("PostgreSQL HTTP lifecycle and ingestion", async (t) => {
  const url = new URL(process.env.DATABASE_URL ?? "");
  assert.ok(
    ["127.0.0.1", "localhost"].includes(url.hostname) &&
      url.pathname === "/discover_test" &&
      process.env.NODE_ENV === "test",
    "Use a dedicated local discover_test database",
  );
  process.env.JWT_SECRET = randomUUID() + randomUUID();
  const origin = (process.env.FRONTEND_URL = "http://localhost:5173");
  const app = (await import("../src/app.js")).default;
  const db = (await import("../src/lib/prisma.js")).default;
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await db.$disconnect();
  });
  const base = "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/api";
  const request = async (
    path: string,
    cookie = "",
    body?: unknown,
    method = body ? "POST" : "GET",
    site = origin,
  ) => {
    const r = await fetch(base + path, {
      method,
      headers: { Origin: site, Cookie: cookie, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await r.json();
    if (r.status >= 500) throw Error(method + " " + path + " " + result.message);
    return {
      status: r.status,
      data: result.data,
      message: result.message,
      cookie: r.headers.get("set-cookie") ?? "",
    };
  };
  const check = async (code: number, ...args: Parameters<typeof request>) => {
    const r = await request(...args);
    assert.equal(r.status, code, args[0] + " " + r.status + " " + r.message);
    return r.data;
  };
  async function register() {
    const email = randomUUID() + "@example.test",
      password = randomUUID();
    const r = await request("/auth/register", "", {
      email,
      password,
      confirmPassword: password,
      name: "Demo User",
      role: "ADMIN",
    });
    assert.equal(r.status, 201);
    assert.match(r.cookie, /HttpOnly/i);
    assert.match(r.cookie, /SameSite=Lax/i);
    assert.equal(r.data.role, "USER");
    assert.ok(!("password" in r.data || "token" in r.data));
    return { id: r.data.id, email, password, c: r.cookie.split(";")[0]! };
  }
  const owner = await register(),
    other = await register(),
    recruiter = await register(),
    admin = await register();
  await db.user.update({ where: { id: admin.id }, data: { role: "ADMIN" } });
  await t.test("cookie, profile, CSRF and request validation", async () => {
    await check(401, "/auth/me");
    await check(401, "/auth/me", "token=invalid");
    await check(403, "/auth/logout", owner.c, {}, "POST", "https://example.invalid");
    await check(413, "/auth/login", "", { name: "x".repeat(100000) });
    const logout = await request("/auth/logout", owner.c, {});
    assert.match(logout.cookie, /1970/);
    await check(200, "/auth/login", "", { email: owner.email, password: owner.password });
    assert.equal((await check(200, "/auth/me", owner.c)).id, owner.id);
    await check(200, "/user/profile", owner.c, { id: other.id, name: "Updated", role: "ADMIN" }, "PATCH");
    assert.equal((await check(200, "/user/profile", other.c)).name, "Demo User");
    await check(400, "/jobs?sortBy=invalid");
    await check(400, "/jobs?limit=1000");
    await check(403, "/jobs/ingest/adzuna", other.c, {});
  });
  const data = { name: "Demo " + randomUUID(), industry: "Demo", description: "A fictional test business" };
  await check(400, "/company", owner.c, { ...data, website: "javascript:alert(1)" });
  const co = await check(201, "/company", owner.c, data);
  const second = await check(201, "/company", other.c, data);
  const path = "/company/" + co.id,
    team = "/members/companies/" + co.id;
  const job = {
    title: "Sample role",
    description: "A fictional position",
    skills: ["React"],
    mode: "HYBRID",
    type: "INTERNSHIP",
  };
  await t.test("company role separation, locations and ownership", async () => {
    await check(403, path + "/jobs", other.c, job);
    await check(403, path + "/verification", owner.c, { verificationStatus: "VERIFIED" }, "PATCH");
    await check(200, path + "/verification", admin.c, { verificationStatus: "VERIFIED" }, "PATCH");
    const member = await check(201, team, owner.c, { email: recruiter.email, role: "RECRUITER" });
    await check(403, team + "/" + member.id, recruiter.c, { role: "OWNER" }, "PATCH");
    await check(409, team, owner.c, { email: owner.email });
    const members = await check(200, team);
    assert.ok(!members[0].user.email);
    const oid = members.find((m: { role: string }) => m.role === "OWNER").id;
    await check(409, team + "/" + oid, owner.c, undefined, "DELETE");
    const address = {
      name: "HQ",
      address: "Fictional street",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560001",
      isPrimary: true,
    };
    await Promise.all([1, 2].map(() => check(201, path + "/locations", owner.c, address)));
    const offices = await check(200, path + "/locations");
    assert.equal(offices.filter((o: { isPrimary: boolean }) => o.isPrimary).length, 1);
    await check(409, path + "/locations/" + offices[0].id, owner.c, { isPrimary: false }, "PATCH");
    await check(400, "/company/" + second.id + "/jobs", other.c, { ...job, locationId: offices[0].id });
  });
  const draft = await check(201, path + "/jobs", recruiter.c, { ...job, status: "DRAFT" });
  const edit = path + "/job/" + draft.id,
    detail = "/jobs/" + draft.id;
  await t.test("visibility, application transitions and saves", async () => {
    await check(404, detail);
    await check(404, edit);
    await check(403, edit, other.c, { status: "ACTIVE" }, "PATCH");
    await check(404, "/company/" + second.id + "/job/" + draft.id, other.c, { title: "Wrong" }, "PATCH");
    assert.equal((await check(200, edit, recruiter.c, { status: "ACTIVE" }, "PATCH")).mode, "HYBRID");
    assert.equal((await check(200, path + "/jobs?mode=HYBRID&companyId=" + second.id)).length, 1);
    await check(201, detail + "/save", other.c, {});
    await check(201, detail + "/save", other.c, {});
    assert.equal((await check(200, "/saved-jobs", other.c)).length, 1);
    assert.equal((await check(200, "/saved-jobs", owner.c)).length, 0);
    const application = await check(201, detail + "/apply", other.c, {});
    await check(409, detail + "/apply", other.c, {});
    const apps = "/applications/companies/" + co.id + "/applications";
    await check(403, apps, other.c);
    await check(403, apps + "/" + application.id, other.c, { status: "REVIEWING" }, "PATCH");
    for (const status of ["HIRED", "REVIEWING", "SHORTLISTED", "HIRED", "REJECTED"].entries()) {
      await check(
        [0, 4].includes(status[0]) ? 409 : 200,
        apps + "/" + application.id,
        recruiter.c,
        { status: status[1] },
        "PATCH",
      );
    }
    await check(
      409,
      "/applications/user/applications/" + application.id + "/withdraw",
      other.c,
      {},
      "PATCH",
    );
    await check(200, edit, owner.c, { status: "PAUSED" }, "PATCH");
    await check(404, detail + "/apply", owner.c, {});
    await check(200, detail + "/save", other.c, undefined, "DELETE");
    await db.job.update({ where: { id: draft.id }, data: { status: "ACTIVE", expiresAt: new Date(0) } });
    await check(404, detail);
    await check(404, detail + "/apply", owner.c, {});
  });
  await t.test("re-ingestion, external isolation and concurrent claims", async () => {
    const { ingestAdzunaJobs } = await import("../src/jobs/ingestion/adzuna.ingestion.js");
    const row = {
      id: randomUUID(),
      created: new Date().toISOString(),
      company: { display_name: data.name },
      location: { display_name: "London, England", area: ["UK", "England", "London"] },
      title: "Engineer",
      description: "Work on sample products",
      redirect_url: "https://www.adzuna.co.uk/jobs/details/123",
      latitude: 51,
      longitude: 0,
    };
    const search = async () => ({ count: 3, results: [row, null, { ...row, id: row.id + "2" }] });
    const first = await ingestAdzunaJobs({}, search);
    assert.equal(first.inserted, 2);
    assert.equal(first.invalid, 1);
    assert.equal((await ingestAdzunaJobs({}, search)).updated, 2);
    const ext = await db.externalJob.findFirstOrThrow({
      where: { externalId: row.id },
      include: { job: true },
    });
    assert.equal(ext.job.mode, "UNKNOWN");
    assert.equal(ext.job.locationId, null);
    assert.notEqual(ext.job.companyId, co.id);
    await check(400, "/jobs/" + ext.jobId + "/apply", owner.c, {});
    const claim = "/claims/companies/" + ext.job.companyId;
    const a = await check(201, claim, owner.c, {}),
      b = await check(201, claim, other.c, {}),
      c = await check(201, claim, admin.c, {});
    await check(403, "/claims/" + a.id, other.c, { status: "APPROVED" }, "PATCH");
    await check(403, "/claims/" + c.id, admin.c, { status: "APPROVED" }, "PATCH");
    const results = await Promise.all(
      [a, b].map((x) => request("/claims/" + x.id, admin.c, { status: "APPROVED" }, "PATCH")),
    );
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    assert.equal((await check(200, "/company/" + ext.job.companyId)).verificationStatus, "PENDING");
  });
  await t.test("auth throttle", async () => {
    for (let i = 0; i < 25; i++) await request("/auth/login", "", {});
    await check(429, "/auth/login", "", {});
  });
});
