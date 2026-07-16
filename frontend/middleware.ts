import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";

import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const response = intlMiddleware(request);
  response.headers.set("x-mundial-pathname", request.nextUrl.pathname);
  return response;
}

export const config = {
  matcher: ["/", "/(es|en)/:path*"],
};
