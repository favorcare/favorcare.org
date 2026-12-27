// Intent: addresses the old WordPress site used land on the right page of this
// one. The list is migration/inventory.md's redirect map.
import { test } from "vitest";
import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { resolveLegacy } from "./redirects.ts";

const at = (path: string) =>
  resolveLegacy(new URL(path, "https://favorcare.org"));

const MOVED: Record<string, string> = {
  "/about": "/who-we-are",
  "/donate": "/givenow",
  "/give": "/givenow",
  "/shop": "/givenow",
  "/shop-woocommerce": "/givenow",
  "/cart": "/givenow",
  "/my-account": "/givenow",
  "/tickets-checkout": "/givenow",
  "/tickets-order": "/givenow",
  "/give/favor-care": "/givenow?fund=favor-care",
  "/give/donation": "/givenow?fund=donation",
  "/give/coffee-for-a-cause": "/givenow?fund=coffee-for-a-cause",
  "/give/community-medical-clinics": "/givenow?fund=community-medical-clinics",
  "/give/redemptio": "/givenow?fund=redemptio",
  "/give/general-2": "/givenow?fund=general-2",
  "/give/care-packs": "/givenow?fund=care-packs",
  "/the-five-arms-of-care": "/posts/five-arms-of-favor-care",
  "/free-medical-outreach-in-tondo-manila":
    "/posts/seen-valued-and-cared-for-our-medical-outreach-in-tondo-manila",
  "/every-child-matters-bringing-health-and-care-to-antipolo-2":
    "/posts/every-child-matters-bringing-health-and-care-to-antipolo",
  "/posts/tag/medical-missions": "/posts",
  "/posts/category/outreach": "/posts",
  "/tag/education": "/posts",
  "/category/stories": "/posts",
  "/news-updates/page/2": "/posts",
  "/sitemap_index.xml": "/sitemap.xml",
};

test("moved addresses redirect permanently, as WordPress wrote them", () => {
  for (const [from, to] of Object.entries(MOVED)) {
    // WordPress links carry a trailing slash; both forms take one hop.
    for (const path of [from, `${from}/`]) {
      deepStrictEqual(at(path), { status: 301, location: to }, path);
    }
  }
  deepStrictEqual(at("/About/"), { status: 301, location: "/who-we-are" });
});

test("campaign tags survive the redirect", () => {
  deepStrictEqual(at("/donate/?utm_source=facebook"), {
    status: 301,
    location: "/givenow?utm_source=facebook",
  });
  deepStrictEqual(at("/give/redemptio?utm_source=fb"), {
    status: 301,
    location: "/givenow?fund=redemptio&utm_source=fb",
  });
});

test("add-to-cart links land on the giving hub from any page", () => {
  for (const path of ["/shop/?add-to-cart=1234", "/?add-to-cart=99"]) {
    deepStrictEqual(at(path), { status: 301, location: "/givenow" });
  }
});

test("author and product archives are gone", () => {
  for (const path of [
    "/posts/author/admin-aeriel/",
    "/author/admin-aeriel",
    "/product/favor-care",
    "/product-category/tickets",
  ]) {
    deepStrictEqual(at(path), { status: 410 }, path);
  }
});

test("uppercase and trailing slashes normalize, except in file names", () => {
  deepStrictEqual(at("/Who-We-Are/"), {
    status: 308,
    location: "/who-we-are",
  });
  strictEqual(at("/images/orgs/PCNC.png"), null);
});

test("current pages and undecided addresses pass through", () => {
  for (const path of [
    "/",
    "/posts",
    "/posts/five-arms-of-favor-care",
    "/coffeeforacause",
    "/constructor",
    "/pampanga-2024",
  ]) {
    strictEqual(at(path), null, path);
  }
});

test("a doubled slash cannot redirect to another site", () => {
  deepStrictEqual(at("https://favorcare.org//Example.com/"), {
    status: 308,
    location: "/Example.com",
  });
});
