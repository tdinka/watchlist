import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

const DEMO_MESSAGE = "This is a demo, so changes aren't saved. Create your own account to keep lists and get alerts.";

// Everyone must be signed in. On top of that, the shared demo account is
// look-only: every request that would change something is refused here, in
// one place, so no single route can forget to.
export default withAuth(function middleware(req) {
  const demo = Boolean(req.nextauth.token?.demo);
  const changes = req.method !== "GET" && req.method !== "HEAD";
  if (demo && changes) {
    return NextResponse.json({ error: DEMO_MESSAGE }, { status: 403, headers: { "x-demo": "1" } });
  }
});

export const config = {
  // Everything needs sign-in except the sign-in pages themselves, the demo
  // door, the auth API, the daily check (it has its own secret), and static files.
  matcher: ["/((?!api/auth|api/cron|login|register|demo|_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest).*)"],
};
