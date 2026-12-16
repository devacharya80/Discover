import { chromium } from "playwright";
import { createServer } from "vite";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
const url = new URL(process.env.DATABASE_URL ?? "");
assert.ok(
  ["localhost", "127.0.0.1"].includes(url.hostname) &&
    url.pathname === "/discover_test" &&
    process.env.NODE_ENV === "test",
);
const origin = "http://127.0.0.1:5174";
const api = "http://127.0.0.1:5001/api";
process.env.VITE_API_BASE_URL = api;
const server = await createServer({ server: { host: "127.0.0.1", port: 5174, strictPort: true } });
await server.listen();
const backend = spawn(process.execPath, ["../backend/dist/server.js"], {
  env: { ...process.env, FRONTEND_URL: origin, PORT: "5001", JWT_SECRET: randomUUID() + randomUUID() },
  stdio: "inherit",
});
let browser;
try {
  for (let i = 0; i < 50; i++) {
    if (backend.exitCode !== null) throw Error("API startup failed");
    if (
      await fetch(api + "/ready")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await delay(200);
  }
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => {
    console.warn(e.name, e.message.slice(0, 120));
    errors.push(e.name);
  });
  p.setDefaultTimeout(12000);
  await p.route("https://**/*", (route) => route.abort());
  const click = async (name) => p.getByRole("button", { name, exact: true }).click();
  const see = async (text) => p.getByText(text, { exact: true }).first().waitFor();
  const account = async (email, password) => {
    await click("Login");
    await p.locator("#email").fill(email);
    await p.locator("#password").fill(password);
    await click("Sign in");
  };
  const email = randomUUID() + "@example.test",
    password = randomUUID();
  await p.goto(origin);
  await click("Register");
  await p.locator("#name").fill("Smoke User");
  await p.locator("#email").fill(email);
  await p.locator("#password").fill(password);
  await p.locator("#confirmPassword").fill(password);
  await click("Next");
  await click("Skip for now");
  await see("Smoke User");
  await p.goto(origin + "/profile");
  await click("Logout");
  await account(email, password);
  await see("Smoke User");
  await p.getByLabel("Company search").fill("Demo Orchid");
  await p.getByRole("link", { name: "Demo Orchid" }).waitFor();
  await see("1 company / 2 map locations");
  await p.locator(".directory").getByRole("button", { name: "Bengaluru" }).click();
  await p.locator(".preview").getByRole("link", { name: "Demo Orchid" }).waitFor();
  await click("Close");
  const canvas = p.locator(".atlas canvas");
  for (let i = 0; i < 12 && !(await p.locator(".preview").count()); i++) {
    await delay(350);
    await canvas.click();
  }
  await p.locator(".preview").getByRole("link", { name: "Demo Orchid" }).click();
  await see("About");
  await p.locator("aside").getByRole("button", { name: "Jobs", exact: true }).click();
  await p.locator("aside").getByLabel("Job search").fill("map internship");
  await p.getByRole("link", { name: "Demo map internship" }).click();
  await click("Save");
  await see("Unsave");
  await p.reload();
  await click("Unsave");
  await see("Save");
  await click("Apply");
  await see("Application submitted successfully.");
  await p.goto(origin + "/profile/applications");
  await click("Withdraw");
  await see("Withdrawn");
  await p.goto(origin + "/profile");
  await click("Logout");
  {
    const db = (await import("../backend/dist/lib/prisma.js")).default;
    const companyId = randomUUID();
    const recruiter = randomUUID() + "@example.test",
      admin = randomUUID() + "@example.test";
    try {
      await db.company.create({
        data: {
          id: companyId,
          slug: companyId,
          name: "Smoke verification",
          industry: "Demo",
          description: "Fictional demo company",
          createdSource: "ADMIN_CREATED",
        },
      });
      for (const [address, name] of [
        [recruiter, "Demo Recruiter"],
        [admin, "Demo Admin"],
      ]) {
        const r = await fetch(api + "/auth/register", {
          method: "POST",
          headers: { Origin: origin, "Content-Type": "application/json" },
          body: JSON.stringify({ name, email: address, password, confirmPassword: password }),
        });
        assert.equal(r.status, 201);
        const userId = (await r.json()).data.id;
        if (address === admin) await db.user.update({ where: { id: userId }, data: { role: "ADMIN" } });
        else
          await db.companyMember.create({
            data: {
              userId,
              companyId: (await db.company.findUniqueOrThrow({ where: { slug: "demo-orchid-01" } })).id,
              role: "RECRUITER",
            },
          });
      }
    } finally {
      await db.$disconnect();
    }
    await account(recruiter, password);
    await see("Demo Recruiter");
    await p.goto(origin + "/profile");
    await p.getByRole("button", { name: /Demo Orchid/ }).click();
    await click("Post job");
    await p.getByLabel("Job title").fill("Smoke draft");
    await p.getByLabel("Description").fill("Fictional smoke vacancy");
    await p.getByLabel(/Skills/).fill("CSS");
    await click("Save job");
    await see("Changes saved.");
    await p.goto(origin + "/profile");
    await click("Logout");
    await account(admin, password);
    await see("Demo Admin");
    await p.goto(origin + "/admin");
    await see("Pending company claims");
    await p.locator('input[name="id"]').fill(companyId);
    await p.locator('select[name="status"]').selectOption("REJECTED");
    await click("Update verification");
    await see("Verification updated.");
  }
  await p.setViewportSize({ width: 375, height: 760 });
  await p.goto(origin);
  await click("Search companies & jobs");
  await see("Explore companies");
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(errors, []);
  console.log("Browser smoke passed", "including recruiter and admin");
} finally {
  await browser?.close();
  backend.kill();
  await server.close();
}
