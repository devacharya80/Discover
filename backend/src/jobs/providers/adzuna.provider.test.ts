import { test } from "node:test";
import assert from "node:assert/strict";
import { searchAdzunaJobs } from "./adzuna.provider.js";
import { mapAdzunaWorkType, mapAdzunaExperienceLevel } from "../mappers/adzuna.mapper.js";
import { validateExternalJob } from "../validators/external-job.validator.js";
import { randomUUID } from "node:crypto";
test("unknown fields and unsafe destinations", () => {
  assert.equal(mapAdzunaWorkType(undefined, undefined, "International sales"), "UNKNOWN");
  assert.equal(mapAdzunaExperienceLevel("Engineer"), "UNKNOWN");
  for (const applicationUrl of [
    "javascript:void(0)",
    "bad",
    "https://adzuna.example.org",
    "https://adzuna.com.evil.test",
  ]) {
    assert.equal(
      validateExternalJob({
        applicationUrl,
        externalId: "1",
        source: "ADZUNA",
        companyName: "Example",
        title: "Analyst",
        description: "This is only a test listing",
        location: { name: "Here" },
        type: "UNKNOWN",
        experienceLevel: "UNKNOWN",
        skills: [],
        createdAt: new Date(),
      }),
      null,
    );
  }
});
test("missing credentials and invalid provider envelopes fail safely", async (t) => {
  const query = { country: "in", page: 1 };
  delete process.env.ADZUNA_APP_ID;
  await assert.rejects(searchAdzunaJobs(query), /credentials/);
  process.env.ADZUNA_APP_ID = randomUUID();
  process.env.ADZUNA_APP_KEY = randomUUID();
  t.mock.method(globalThis, "fetch", async () => Response.json({ results: {} }));
  await assert.rejects(searchAdzunaJobs(query), /invalid data/);
});
