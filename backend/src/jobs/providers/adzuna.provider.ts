import { z } from "zod";
import { HttpError } from "../../lib/http.js";
import { setTimeout as wait } from "node:timers/promises";
import type { AdzunaSearchResponse } from "../../types/adzuna.types.js";

const ADZUNA_BASE_URL = "https://api.adzuna.com/v1/api";

export const searchAdzunaJobs = async ({
  country,
  page,
  what,
  where,
}: {
  country: string;
  page: number;
  what?: string;
  where?: string;
}): Promise<AdzunaSearchResponse> => {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  if (!appId || !appKey) throw new HttpError(503, "Adzuna API credentials are missing");

  const url = new URL(`${ADZUNA_BASE_URL}/jobs/${country}/search/${page}`);
  url.searchParams.set("app_id", appId);
  url.searchParams.set("app_key", appKey);
  url.searchParams.set("content-type", "application/json");
  url.searchParams.set("results_per_page", "20");
  if (what) url.searchParams.set("what", what);
  if (where) url.searchParams.set("where", where);

  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: "error" });
      if (response.status === 429 && attempt < 2) {
        await response.body?.cancel();
        const retry = response.headers.get("retry-after");
        const seconds = retry === null ? 2 ** attempt : Number(retry);
        if (!Number.isFinite(seconds) || seconds > 8 || seconds < 0) break;
        await wait(Math.max(seconds, 2 ** attempt) * 1000);
        continue;
      }
      if (!response.ok) break;
      return z
        .object({ count: z.number().int().nonnegative(), results: z.array(z.unknown()).max(100) })
        .parse(await response.json());
    }
  } catch {
    throw new HttpError(502, "Adzuna unavailable or returned invalid data");
  }
  throw new HttpError(502, "Adzuna rejected the request. Check quota and credentials.");
};
