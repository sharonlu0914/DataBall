import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { HELLO_COOKIE, SESSION_COOKIE } from "@/lib/auth";

export async function POST(request: Request) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  jar.set(HELLO_COOKIE, "", { path: "/", maxAge: 0 });
  return NextResponse.redirect(new URL("/account", request.url), 303);
}
