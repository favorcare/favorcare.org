import { NextResponse, type NextRequest } from "next/server";
import { resolveLegacy } from "./utils/redirects.ts";

/**
 * Sends old WordPress addresses to their new pages (utils/redirects.ts).
 * Only GET and HEAD: form posts must reach their Server Action untouched.
 */
export default function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  const result = resolveLegacy(new URL(request.url));
  if (!result) return;
  if (result.status === 410) return new NextResponse(null, { status: 410 });
  return NextResponse.redirect(
    new URL(result.location, request.url),
    result.status,
  );
}

export const config = { matcher: ["/((?!_next/|_vinext/).*)"] };
