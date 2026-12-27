// The published build must load both the logos at the root of public/ and the
// images on the CDN. Only public/images/ is mirrored to the media bucket (see
// .github/workflows/sync-assets.yml), so a root file asked of the CDN is a 404.
import { afterEach, test, vi } from "vitest";
import { strictEqual } from "node:assert/strict";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

test("with a CDN base, only files under /images/ are asked of the CDN", async () => {
  vi.stubEnv("NEXT_PUBLIC_ASSET_BASE_URL", "https://assets.favorcare.media");
  const { asset } = await import("./assets.ts");

  strictEqual(asset("/logo-white.svg"), "/logo-white.svg");
  strictEqual(asset("/logo-black.svg"), "/logo-black.svg");
  strictEqual(
    asset("/images/logo-color.png"),
    "https://assets.favorcare.media/images/logo-color.png",
  );
});
