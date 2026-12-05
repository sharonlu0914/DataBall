import { NextResponse } from "next/server";
import { getSession, isEditor } from "@/lib/auth";
import { addFeedback, replyToFeedback } from "@/lib/mail-store";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const body = (await request.json()) as { body?: string; reply?: string; id?: string };
  const text = String(body.body ?? body.reply ?? "").trim();
  if (!text || text.length > 2000) {
    return NextResponse.json({ error: "Write a short note." }, { status: 400 });
  }

  if (body.id) {
    if (!(await isEditor())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const note = replyToFeedback(body.id, text);
    if (!note) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  }

  addFeedback({ email: session.email, name: session.name, body: text });
  return NextResponse.json({ ok: true });
}
