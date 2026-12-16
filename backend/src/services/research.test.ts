import test from "node:test";
import assert from "node:assert/strict";
import { searchCompany } from "./research.js";
test("Tavily searches public leadership pages and excludes insecure results", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.tavily.com/search");
    const query = JSON.parse(String(init.body));
    assert.match(query.query, /Orchid Kochi India official leadership/);
    assert.equal(query.search_depth, "basic");
    return Response.json({
      results: [
        { title: "Board", content: "Public  page", url: "https://example.org/team" },
        { title: "Discard", content: "", url: "http://example.org" },
      ],
    });
  });
  assert.deepEqual(await searchCompany("Orchid", "Kochi", true, ""), [
    { title: "Board", excerpt: "Public page", url: "https://example.org/team" },
  ]);
});
