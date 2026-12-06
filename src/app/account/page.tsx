import Link from "next/link";
import type { Metadata } from "next";
import { PageHeader, Card } from "@/components/Ui";
import { AccountProfile } from "@/components/AccountProfile";
import { displayName, editorEmails, getSession } from "@/lib/auth";
import { photoFor } from "@/lib/users";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; mode?: string; saved?: string }>;
}) {
  const { error, mode, saved } = await searchParams;
  const session = await getSession();
  const signup = mode === "signup";
  const editors = editorEmails();

  return (
    <div>
      <PageHeader
        kicker="Profile"
        title="Account"
        lede={
          session
            ? "Your name and photo on DataBall."
            : "Sign in with your school email to follow leagues and messages."
        }
      />

      {!session ? (
        <Card className="max-w-xl px-6 py-7 sm:px-8">
          <div className="mb-6 flex gap-6 text-sm">
            <Link href="/account" className={!signup ? "font-semibold" : "text-berkeley/40"}>
              Log in
            </Link>
            <Link href="/account?mode=signup" className={signup ? "font-semibold" : "text-berkeley/40"}>
              Sign up
            </Link>
          </div>
          {error === "exists" ? <p className="mb-4 text-sm text-gold-dark">That email already has an account.</p> : null}
          {error === "1" ? <p className="mb-4 text-sm text-gold-dark">Check the email, password, or try again.</p> : null}
          {signup ? (
            <form action="/api/auth/signup" method="post" className="space-y-3">
              <input name="name" placeholder="Name" className="w-full rounded-lg border border-berkeley/15 px-3 py-2" />
              <input
                name="email"
                type="email"
                placeholder="you@school.edu"
                className="w-full rounded-lg border border-berkeley/15 px-3 py-2"
                required
              />
              <input
                name="password"
                type="password"
                minLength={6}
                placeholder="Password (6+ characters)"
                className="w-full rounded-lg border border-berkeley/15 px-3 py-2"
                required
              />
              <button type="submit" className="label-ui rounded-full bg-berkeley px-5 py-2 text-[0.7rem] text-gold">
                Create account
              </button>
            </form>
          ) : (
            <form action="/api/auth/login" method="post" className="space-y-3">
              <input type="hidden" name="next" value="/account" />
              <input
                name="email"
                type="email"
                placeholder="you@school.edu"
                className="w-full rounded-lg border border-berkeley/15 px-3 py-2"
                required
              />
              <input
                name="password"
                type="password"
                placeholder="Password"
                className="w-full rounded-lg border border-berkeley/15 px-3 py-2"
                required
              />
              <button type="submit" className="label-ui rounded-full bg-berkeley px-5 py-2 text-[0.7rem] text-gold">
                Sign in
              </button>
            </form>
          )}
          <p className="mt-6 text-xs leading-5 text-berkeley/40">
            Editor email: {editors.join(", ")}. Demo login password if you have not signed up: databall.
          </p>
        </Card>
      ) : (
        <>
          <Card className="max-w-2xl px-6 py-8 sm:px-10 sm:py-10">
            <AccountProfile
              name={displayName(session.email, session.name)}
              email={session.email}
              role={session.role}
              photoUrl={session.photoUrl ?? photoFor(session.email)}
              saved={saved === "1"}
              nameError={error === "name"}
            />
          </Card>
          <form action="/api/auth/logout" method="post" className="mt-8 max-w-2xl">
            <button type="submit" className="text-sm text-berkeley/35 transition hover:text-berkeley/70">
              Sign out
            </button>
          </form>
        </>
      )}
    </div>
  );
}
