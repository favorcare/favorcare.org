import type { MetadataRoute } from "next";
import { listPosts } from "../components/posts.ts";
import { SITE_URL } from "../components/seo.ts";

// Canonical URLs only: old WordPress addresses redirect (utils/redirects.ts),
// and the noindex pages (/storybook, the donation thank-you) stay out.
const PAGES = [
  "/",
  "/who-we-are",
  "/what-we-do",
  "/get-involved",
  "/contact",
  "/signup",
  "/givenow",
  "/posts",
  "/privacy-policy",
  "/coffeeforacause",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...PAGES.map((path) => ({ url: SITE_URL + path })),
    ...listPosts().map((post) => ({
      url: `${SITE_URL}/posts/${post.slug}`,
      lastModified: post.date,
    })),
  ];
}
