import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    // Redirect to appropriate dashboard based on role
    if (path.startsWith("/owner") && token?.role !== "owner") {
      return NextResponse.redirect(new URL("/customer/dashboard", req.url));
    }

    if (path.startsWith("/customer") && token?.role !== "customer") {
      return NextResponse.redirect(new URL("/owner/dashboard", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const path = req.nextUrl.pathname;

        // Allow public routes
        if (
          path === "/" ||
          path.startsWith("/auth") ||
          path.startsWith("/api/auth")
        ) {
          return true;
        }

        // Require auth for protected routes
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: [
    "/owner/:path*",
    "/customer/:path*",
  ],
};
