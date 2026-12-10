import Link from "next/link";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { Section } from "@/components/Section";
import MessageThread from "@/models/MessageThread";

export const metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

export default async function MessagesInboxPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/messages");

  await connectDB();
  const threads = await MessageThread.find({ participants: user.id })
    .sort({ lastMessageAt: -1 })
    .populate("participants", "name memberRole branch graduationYear")
    .lean();

  return (
    <Section className="py-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
          <div>
            <span className="font-mono text-[11px] font-semibold text-accent uppercase">
              PRIVATE IN-SITE THREADS
            </span>
            <h1 className="mt-1 font-serif text-4xl font-normal">Messages</h1>
          </div>
          <Link href="/mentorship" className="font-mono text-xs text-brand underline">
            Find Mentors →
          </Link>
        </div>

        <div className="divide-y divide-border rounded-[4px] border border-border bg-background">
          {threads.map((t) => {
            const others = (
              t.participants as unknown as {
                _id: { toString(): string };
                name?: string;
                memberRole?: string;
              }[]
            ).filter((p) => p._id.toString() !== user.id);

            return (
              <Link
                key={t._id.toString()}
                href={`/messages/${t._id.toString()}`}
                className="flex flex-wrap items-center justify-between gap-3 p-5 transition-colors hover:bg-surface/60"
              >
                <div>
                  <div className="font-serif text-xl font-medium text-foreground">
                    {t.subject}
                  </div>
                  <div className="mt-0.5 text-xs text-muted">
                    With {others.map((o) => o.name ?? "Member").join(", ") || "Member"}
                  </div>
                  {t.lastMessagePreview && (
                    <p className="mt-1 line-clamp-1 text-sm text-muted">{t.lastMessagePreview}</p>
                  )}
                </div>
                <span className="font-mono text-xs text-brand uppercase">Open →</span>
              </Link>
            );
          })}

          {threads.length === 0 && (
            <div className="p-10 text-center text-sm text-muted">
              No message threads yet. Request mentorship on{" "}
              <Link href="/mentorship" className="text-accent underline">
                the mentorship page
              </Link>{" "}
              to start a conversation.
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
