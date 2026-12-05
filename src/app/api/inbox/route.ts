import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { inboxFor } from "@/lib/mail-store";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ unread: 0, ids: [] as string[] });
  }
  const items = inboxFor(session.email, session.role === "editor");
  const unread = items.filter((row) => row.unread);
  return NextResponse.json({
    unread: unread.length,
    ids: unread.map((row) => row.id),
  });
}
