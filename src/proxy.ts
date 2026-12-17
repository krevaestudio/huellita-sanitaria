import { NextResponse, type NextRequest } from "next/server";
import { shelterRoute } from "@/lib/organizations/public-address";
import { requestHost } from "@/lib/pets/invites";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  // `<slug>.<domain>` shows the public pages of that shelter, which need no session.
  const page = shelterRoute(requestHost(request.headers), request.nextUrl.pathname);
  if (page) {
    const url = request.nextUrl.clone();
    url.pathname = page;
    return NextResponse.rewrite(url);
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    // Everything except static assets and image optimization files.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
