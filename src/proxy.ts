import { NextResponse, type NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/proxy";

const ADMIN_SIGN_IN = "/admin/sign-in";

/**
 * Runs before matched requests. Keeps the Supabase auth session fresh, and
 * sends signed-out visitors of admin pages straight to sign-in with an HTTP
 * redirect. Without this, the protected layout's in-stream redirect arrives
 * after the page has started rendering, and its meta-refresh fallback can
 * reload the sign-in page while someone is already typing.
 *
 * This is not the security boundary: the admin layout, server actions and
 * RLS still verify the session and the admin role on every request.
 * Public marketing pages are excluded so they stay static and CDN-cacheable.
 */
export async function proxy(request: NextRequest) {
  const { response, signedIn } = await updateSupabaseSession(request);
  const { pathname, search } = request.nextUrl;

  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const isPageLoad = request.method === "GET" || request.method === "HEAD";
  if (!signedIn && isAdminPage && isPageLoad && pathname !== ADMIN_SIGN_IN) {
    const target = request.nextUrl.clone();
    target.pathname = ADMIN_SIGN_IN;
    target.search = `?next=${encodeURIComponent(pathname + search)}`;
    const redirect = NextResponse.redirect(target);
    // Keep any cookie changes from the session refresh (e.g. a cleared session).
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }

  return response;
}

export const config = {
  // Link Hub beacons skip the session refresh: they carry no session.
  matcher: ["/admin/:path*", "/client/:path*", "/api/((?!link-hub/).*)"],
};
