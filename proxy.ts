import { NextResponse, type NextRequest } from "next/server"

const SESSION_COOKIE = "hdc_role"

/**
 * Optimistic route protection (fake auth).
 * - Without a session cookie, everything except /login redirects to /login.
 * - /admin requires the "admin" role.
 * The client shell double-checks the session against the persisted store.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const role = request.cookies.get(SESSION_COOKIE)?.value
  const isLogin = pathname === "/login"

  if (!role && !isLogin) {
    const url = new URL("/login", request.url)
    if (pathname !== "/") url.searchParams.set("next", pathname)
    return NextResponse.redirect(url)
  }

  if (role && isLogin) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  if (pathname.startsWith("/admin") && role !== "admin") {
    const url = new URL("/", request.url)
    url.searchParams.set("acesso", "negado")
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
}
