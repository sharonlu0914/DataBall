import Link from "next/link";
import { PageHeader, Card } from "@/components/Ui";
import { getSession } from "@/lib/auth";
import { allFeedback, displayTime, inboxFor, markInboxRead, messagesFor } from "@/lib/mail-store";
import { FeedbackDesk } from "@/components/FeedbackBox";
import { InboxSeen } from "@/components/InboxSeen";

export default async function MessagesPage() {
  const session = await getSession();
  if (session) markInboxRead(session.email, session.role === "editor");
  const inbox = session ? inboxFor(session.email, session.role === "editor") : [];
  const feedback = session?.role === "editor" ? allFeedback() : [];
  const mail = session ? messagesFor(session.email) : [];

  return (
    <div>
      <PageHeader
        kicker="Inbox"
        title="Messages"
        lede={
          session?.role === "editor"
            ? "Feedback from the site and replies in one inbox."
            : "Match reminders, desk notes, and replies to notes you sent."
        }
      />
      {!session ? (
        <p className="text-sm text-berkeley/60">
          <Link href="/account" className="text-gold-dark hover:underline">
            Sign in
          </Link>{" "}
          to read your inbox.
        </p>
      ) : (
        <div className="space-y-8">
          <InboxSeen />
          {session.role === "editor" ? <FeedbackDesk notes={feedback} /> : null}
          {session.role !== "editor" || mail.length ? (
            <div className="space-y-3">
              {inbox.filter((row) => row.kind === "mail").length === 0 && session.role !== "editor" ? (
                <p className="text-sm text-berkeley/60">No messages yet.</p>
              ) : null}
              {mail.map((item) => (
                <Card key={item.id}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-lg">{item.title}</h2>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-berkeley/70">{item.body}</p>
                    </div>
                    <p className="shrink-0 text-xs uppercase tracking-widest text-berkeley/45">
                      {displayTime(item.createdAt)}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
