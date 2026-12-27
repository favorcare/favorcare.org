// Intent: the sitemap lists this site's indexable pages and posts, under
// addresses that answer directly.
import { test } from "vitest";
import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { POSTS } from "../components/posts.ts";
import { resolveLegacy } from "../utils/redirects.ts";
import sitemap from "./sitemap.ts";

// Both declare `robots: noindex`.
const NOINDEX = ["/storybook", "/coffeeforacause/thanks"];

test("every indexable page and every post is listed once", async () => {
  const pages = (await readdir("app", { recursive: true }))
    .filter((file) => /(^|\/)page\.tsx$/.test(file) && !file.includes("["))
    .map(
      (file) =>
        "/" +
        file
          .replace(/(^|\/)page\.tsx$/, "")
          .replace(/(^|\/)\([^)]+\)(?=\/|$)/g, "")
          .replace(/^\//, ""),
    )
    .filter((path) => !NOINDEX.includes(path));
  const expected = [...pages, ...POSTS.map((p) => `/posts/${p.slug}`)];
  deepStrictEqual(
    sitemap()
      .map((entry) => entry.url)
      .sort(),
    expected.map((path) => `https://favorcare.org${path}`).sort(),
  );
});

test("no listed address redirects or is gone", () => {
  for (const { url } of sitemap()) {
    strictEqual(resolveLegacy(new URL(url)), null, url);
  }
});
