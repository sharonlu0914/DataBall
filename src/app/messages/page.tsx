import Link from "next/link";
import { PageHeader, Card } from "@/components/Ui";
import { getSession } from "@/lib/auth";
import { allFeedback, displayTime, messagesFor } from "@/lib/mail-store";
import { FeedbackDesk } from "@/components/FeedbackBox";

export default async function MessagesPage() {
  const session = await getSession();
  const inbox = session ? messagesFor(session.email) : [];
  const feedback = session?.role === "editor" ? allFeedback() : [];

  return (
    <div>
      <PageHeader
        kicker="Inbox"
        title="Messages"
        lede="Match reminders, desk notes, and replies to notes you sent."
      />
      {!session ? (
        <p className="text-sm text-berkeley/60">
          <Link href="/account" className="text-gold-dark hover:underline">
            Sign in
          </Link>{" "}
          to read your inbox.
        </p>
      ) : (
        <div className="space-y-10">
          {session.role === "editor" ? (
            <section>
              <h2 className="font-heading mb-3 text-xl">Feedback</h2>
              <FeedbackDesk notes={feedback} />
            </section>
          ) : null}
          <section>
            {session.role === "editor" ? <h2 className="font-heading mb-3 text-xl">Your messages</h2> : null}
            <div className="space-y-3">
              {inbox.length === 0 ? <p className="text-sm text-berkeley/60">No messages yet.</p> : null}
              {inbox.map((item) => (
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
          </section>
        </div>
      )}
    </div>
  );
}
