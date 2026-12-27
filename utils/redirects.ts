// Legacy WordPress URLs → this site's routes (MIGRATION.md Phase 7; source of
// truth: migration/inventory.md). The live site's indexed URLs redirect to
// their new paths so search equity carries over; WP remnants with no
// equivalent answer 410. Kept pure so it unit-tests without the Worker;
// proxy.ts turns the result into a response. /news-updates itself redirects in
// next.config.ts.

/** Exact paths that moved (301). Keys are lowercase, without trailing slash. */
export const LEGACY_PAGE_TARGETS: Record<string, string> = {
  "/about": "/who-we-are",
  "/donate": "/givenow",
  "/give": "/givenow",
  "/shop": "/givenow",
  "/shop-woocommerce": "/givenow",
  "/cart": "/givenow",
  "/my-account": "/givenow",
  "/tickets-checkout": "/givenow",
  "/tickets-order": "/givenow",
  "/sitemap_index.xml": "/sitemap.xml",
  // Live post slugs → the canonical slugs in components/posts.ts.
  "/the-five-arms-of-care": "/posts/five-arms-of-favor-care",
  "/free-medical-outreach-in-tondo-manila":
    "/posts/seen-valued-and-cared-for-our-medical-outreach-in-tondo-manila",
  "/every-child-matters-bringing-health-and-care-to-antipolo-2":
    "/posts/every-child-matters-bringing-health-and-care-to-antipolo",
};

/** Former taxonomy and pager archives, collapsed into /posts (301). */
export const LEGACY_ARCHIVE_PREFIXES = [
  "/posts/tag/",
  "/posts/category/",
  "/tag/",
  "/category/",
  "/news-updates/page/",
];

/** WooCommerce and author archives with no equivalent (410). */
export const GONE_PREFIXES = [
  "/posts/author/",
  "/author/",
  "/product/",
  "/product-category/",
];

export type LegacyResult =
  { status: 301 | 308; location: string } | { status: 410 };

function movedTo(path: string): string | null {
  if (Object.hasOwn(LEGACY_PAGE_TARGETS, path)) {
    return LEGACY_PAGE_TARGETS[path];
  }
  if (path.startsWith("/give/")) {
    const fund = path.slice("/give/".length);
    return `/givenow?fund=${encodeURIComponent(fund)}`;
  }
  if (LEGACY_ARCHIVE_PREFIXES.some((p) => path.startsWith(p))) return "/posts";
  return null;
}

// The visitor's query (UTM tags above all) rides along to the new address.
function withQuery(path: string, query: URLSearchParams): string {
  const rest = query.toString();
  if (!rest) return path;
  return `${path}${path.includes("?") ? "&" : "?"}${rest}`;
}

/**
 * Where a requested URL should go: a redirect, 410, or null when the path is
 * already canonical and needs normal routing. Trailing slashes and uppercase
 * are normalized in the same hop as the legacy mapping.
 */
export function resolveLegacy(url: URL): LegacyResult | null {
  // A leading "//" in a Location header names another host, so collapse it.
  const trimmed =
    url.pathname.replace(/^\/{2,}/, "/").replace(/(?<=.)\/+$/, "") || "/";
  // File names are case-sensitive (public/images/orgs/PCNC.png).
  const path = /\.[a-z0-9]+$/i.test(trimmed) ? trimmed : trimmed.toLowerCase();
  const query = new URLSearchParams(url.search);

  // WooCommerce "add to cart" links, on any page → the giving hub.
  if (query.has("add-to-cart")) {
    query.delete("add-to-cart");
    return { status: 301, location: withQuery("/givenow", query) };
  }

  const target = movedTo(path);
  if (target) return { status: 301, location: withQuery(target, query) };
  if (GONE_PREFIXES.some((p) => path.startsWith(p))) return { status: 410 };
  if (path !== url.pathname) {
    return { status: 308, location: withQuery(path, query) };
  }
  return null;
}
