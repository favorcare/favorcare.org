// Search and share tags. Canonical addresses always name the production
// domain, so previews and staging never compete with it.
import type { Metadata } from "next";
import { HOME } from "./content.ts";

export const SITE_URL = "https://favorcare.org";

export const SITE_DESCRIPTION =
  "Favor Care is a faith-driven Philippine nonprofit bringing education, health, and hope to families in need. Giving hope for a better future to those in need.";

export interface PageSeo {
  title: string;
  description: string;
  /** Canonical path, e.g. "/who-we-are". */
  path: string;
  /** Share image as `asset()` returns it; defaults to the homepage hero. */
  image?: string;
  type?: "website" | "article";
}

/**
 * A page's `metadata`: title, description, canonical link, and the Open Graph
 * and Twitter card tags. Relative addresses resolve against the root layout's
 * `metadataBase`.
 */
export function pageMetadata({
  title,
  description,
  path,
  image = HOME.hero.image,
  type = "website",
}: PageSeo): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      siteName: "Favor Care",
      type,
      title,
      description,
      url: path,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
