import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getToken } from "next-auth/jwt"

const authSecret =
  process.env.NEXTAUTH_SECRET ??
  process.env.NEXT_AUTH_SECRET ??
  process.env.AUTH_SECRET

const protectedPrefixes = ["/raydar", "/content", "/trends", "/tv", "/admin", "/insights"]

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  const token = await getToken({
    req,
    secret: authSecret,
  }).catch(() => null)

  if (pathname === "/login" && token) {
    return NextResponse.redirect(new URL("/", req.url))
  }

  if (pathname === "/" && !token) {
    return NextResponse.redirect(new URL("/login", req.url))
  }

  const isProtectedRoute = protectedPrefixes.some((prefix) => pathname.startsWith(prefix))

  if (isProtectedRoute && !token) {
    return NextResponse.redirect(new URL("/login", req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/", "/login", "/raydar/:path*", "/content/:path*", "/trends/:path*", "/tv/:path*", "/admin/:path*", "/insights/:path*"],
}
