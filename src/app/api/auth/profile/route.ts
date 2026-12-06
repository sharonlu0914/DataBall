import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, getSession, signSession } from "@/lib/auth";
import { findUser, photoFor, saveUser } from "@/lib/users";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.redirect(new URL("/account", request.url), 303);
  }
  const form = await request.formData();
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  if (!name) {
    return NextResponse.redirect(new URL("/account?error=name", request.url), 303);
  }
  const user = findUser(session.email);
  if (user) {
    saveUser({ ...user, name });
  }
  (await cookies()).set(
    SESSION_COOKIE,
    signSession({ ...session, name, photoUrl: session.photoUrl ?? photoFor(session.email) }),
    { httpOnly: true, sameSite: "lax", path: "/" },
  );
  return NextResponse.redirect(new URL("/account?saved=1", request.url), 303);
}
