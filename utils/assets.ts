// CDN-aware asset URLs.
//
// Local dev: NEXT_PUBLIC_ASSET_BASE_URL is unset, so asset("/images/x.jpg")
// resolves to the file in public/images/ served by the dev server
// (populated via `pnpm assets:pull`).
//
// Production: the committed .env.production sets the base to the R2 CDN.
// It is a build-time NEXT_PUBLIC_* variable, inlined on server and client
// alike — so the module-scope asset() calls in content.ts just work. The
// access must stay a literal `process.env.NEXT_PUBLIC_…` for inlining.

const ASSET_BASE = process.env.NEXT_PUBLIC_ASSET_BASE_URL ?? "";

/**
 * Map a repo-relative asset path (leading slash, e.g. "/images/posts/x.jpg")
 * to its canonical URL. Paths under `/images/` take the CDN base in production;
 * everything else in `public/` (the root logos) is returned unchanged, because
 * the bucket mirrors only `public/images/` and the Worker serves the rest.
 */
export function asset(path: string): string {
  return path.startsWith("/images/") ? ASSET_BASE + path : path;
}
