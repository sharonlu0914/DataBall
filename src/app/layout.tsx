import type { Metadata } from "next";
import { Barlow_Condensed, Source_Sans_3 } from "next/font/google";
import { cookies } from "next/headers";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { NewMessageToast } from "@/components/NewMessageToast";
import { getSession, HELLO_COOKIE } from "@/lib/auth";
import { displayTime, inboxFor } from "@/lib/mail-store";
import "./globals.css";

const sans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source",
});

const condensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-condensed",
});

export const metadata: Metadata = {
  title: {
    default: "DataBall",
    template: "%s · DataBall",
  },
  description: "School sports analytics and media platform.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await getSession();
  const items = session ? inboxFor(session.email, session.role === "editor") : [];
  const unreadItems = items.filter((row) => row.unread);
  const inbox = items.slice(0, 4).map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    time: displayTime(row.createdAt),
    unread: row.unread,
  }));
  const unread = unreadItems.length;
  const hello = session ? (await cookies()).get(HELLO_COOKIE)?.value : undefined;
  return (
    <html lang="en">
      <body
        className={`${sans.variable} ${condensed.variable} flex min-h-full flex-col bg-paper font-sans text-berkeley antialiased`}
      >
        <SiteHeader
          email={session?.email}
          role={session?.role}
          name={session?.name}
          messages={inbox}
          ping={unread > 0}
        />
        <NewMessageToast count={unread} ids={unreadItems.map((row) => row.id)} token={hello} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</main>
        <SiteFooter signedIn={Boolean(session)} />
      </body>
    </html>
  );
}
