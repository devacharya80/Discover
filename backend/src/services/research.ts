import { z } from "zod";
import { HttpError } from "../lib/http.js";
import prisma from "../lib/prisma.js";
const result = z.object({
  results: z.array(z.object({ title: z.string(), url: z.httpUrl(), content: z.string() })),
});
export async function searchCompany(name: string, city: string, team: boolean, key: string) {
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({
      query: [
        name.slice(0, 100),
        city.slice(0, 50),
        "India",
        team
          ? "official leadership management team board of directors"
          : "official company about products services offices",
      ].join(" "),
      search_depth: "basic",
      max_results: 4,
      include_answer: false,
    }),
  });
  if (!response.ok) throw new HttpError(502, "Search provider unavailable. Check account and quota.");
  return result
    .parse(await response.json())
    .results.filter((r) => {
      const url = new URL(r.url);
      return url.protocol === "https:" && !url.username && !url.password;
    })
    .map((r) => ({
      title: r.title.slice(0, 150),
      url: r.url,
      excerpt: r.content.replace(/\s+/g, " ").slice(0, 350),
    }));
}
const cache = new Map<string, { until: number; data: ReturnType<typeof searchCompany> }>();
const usage = new Map<string, number>();
let calls = 0;
setInterval(() => {
  calls = 0;
  usage.clear();
}, 3600000).unref();
export async function research(userId: string, id: string, team: boolean) {
  const key = process.env.TAVILY_API_KEY;
  if (!key)
    throw new HttpError(503, "Web research is not configured. Company and job details remain available.");
  const c = await prisma.company.findFirst({
    where: { id, status: "ACTIVE" },
    select: {
      name: true,
      companyLocations: { take: 1, select: { city: true } },
      jobs: { take: 1, select: { externalJob: { select: { externalCity: true } } } },
    },
  });
  if (!c) throw new HttpError(404, "Company not found");
  const city = c.companyLocations[0]?.city || c.jobs[0]?.externalJob?.externalCity || "";
  const k = JSON.stringify([id, c.name, city, team]);
  const old = cache.get(k);
  if (old && old.until > Date.now()) return old.data;
  if (calls >= 30 || (usage.get(userId) ?? 0) >= 6)
    throw new HttpError(429, "Research limit reached. Try again later.");
  calls++;
  usage.set(userId, (usage.get(userId) ?? 0) + 1);
  if (cache.size >= 300) cache.delete(cache.keys().next().value!);
  const data = searchCompany(c.name, city, team, key);
  cache.set(k, { until: Date.now() + 86400000, data });
  try {
    return await data;
  } catch {
    cache.delete(k);
    throw new HttpError(502, "Company research unavailable. Try again later.");
  }
}
