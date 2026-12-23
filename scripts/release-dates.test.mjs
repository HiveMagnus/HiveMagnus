import assert from "node:assert/strict";
import test from "node:test";
import { hiveReleaseDates } from "./lib/release-dates.mjs";

test("release dates include older pages and exclude drafts and previews", async () => {
  const release = { tag_name: "v4.1.1", published_at: "2026-12-23T01:56:20Z" };
  const pages = [
    Array(100).fill(release),
    [{ tag_name: "v3.0.2", published_at: "2026-11-10T01:00:00Z" }, { draft: true }, { prerelease: true }],
  ];
  const dates = await hiveReleaseDates(url => Response.json(pages[new URL(url).searchParams.get("page") - 1]));
  assert.deepEqual([...dates], [["v4.1.1", "2026-12-23"], ["v3.0.2", "2026-11-10"]]);
});

test("an unavailable page cannot silently mark older releases unpublished", async () => {
  await assert.rejects(hiveReleaseDates(() => new Response(null, { status: 503 })), /503 listing Hive releases/);
});
