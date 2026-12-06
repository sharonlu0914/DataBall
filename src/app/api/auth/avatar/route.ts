import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { cookies } from "next/headers";
import { SESSION_COOKIE, getSession, signSession } from "@/lib/auth";
import { saveUserPhoto } from "@/lib/users";

const ALLOWED = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const MAX_BYTES = 2 * 1024 * 1024;

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "No file" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Image must be under 2 MB." }, { status: 400 });
  }
  const ext = path.extname(file.name || "").toLowerCase();
  if (!ALLOWED.has(ext)) {
    return NextResponse.json({ error: "Use a JPG, PNG, WEBP, or GIF." }, { status: 400 });
  }

  const safe = `avatar-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, safe), Buffer.from(await file.arrayBuffer()));
  const photoUrl = `/uploads/${safe}`;
  saveUserPhoto(session.email, photoUrl);
  (await cookies()).set(SESSION_COOKIE, signSession({ ...session, photoUrl }), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return NextResponse.json({ url: photoUrl });
}
