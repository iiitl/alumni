import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { Section } from "@/components/Section";
import MessageThread from "@/models/MessageThread";
import Message from "@/models/Message";
import User from "@/models/User";
import ThreadClient from "@/app/messages/[id]/ThreadClient";

export const metadata = { title: "Conversation" };
export const dynamic = "force-dynamic";

export default async function MessageThreadPage(props: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await props.params;
  if (!Types.ObjectId.isValid(id)) notFound();

  await connectDB();
  const thread = await MessageThread.findOne({
    _id: id,
    participants: user.id,
  })
    .populate("participants", "name")
    .lean();

  if (!thread) notFound();

  const [messages, meDoc] = await Promise.all([
    Message.find({ threadId: thread._id }).sort({ createdAt: 1 }).lean(),
    User.findById(user.id).select("blockedUsers").lean(),
  ]);

  const participants = thread.participants as unknown as {
    _id: { toString(): string };
    name?: string;
  }[];
  const nameMap = new Map(participants.map((p) => [p._id.toString(), p.name ?? "Member"]));
  const other = participants.find((p) => p._id.toString() !== user.id);
  const otherUserId = other?._id.toString() ?? null;
  const initialBlocked = otherUserId
    ? (meDoc?.blockedUsers ?? []).some((b) => b.toString() === otherUserId)
    : false;

  return (
    <Section className="py-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="border-b border-border pb-4">
          <Link href="/messages" className="font-mono text-xs text-brand hover:underline">
            ← All messages
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-normal">{thread.subject}</h1>
        </div>

        <ThreadClient
          threadId={thread._id.toString()}
          currentUserId={user.id}
          otherUserId={otherUserId}
          otherUserName={other?.name ?? "Member"}
          initialBlocked={initialBlocked}
          initialMessages={messages.map((m) => ({
            id: m._id.toString(),
            senderId: m.senderId.toString(),
            senderName: nameMap.get(m.senderId.toString()) ?? "Member",
            body: m.body,
            createdAt: m.createdAt?.toISOString() ?? "",
          }))}
        />
      </div>
    </Section>
  );
}
