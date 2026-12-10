import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { Section } from "@/components/Section";
import User from "@/models/User";
import ProfileEditClient from "@/app/profile/edit/ProfileEditClient";

export const metadata = { title: "Edit Profile" };
export const dynamic = "force-dynamic";

export default async function ProfileEditPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  await connectDB();
  const doc = await User.findById(user.id).select("additionalEmails").lean();
  const initialEmails = (doc?.additionalEmails ?? []).map((e) => ({
    email: e.email,
    verified: Boolean(e.verified),
  }));

  return (
    <Section className="py-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="border-b border-border pb-4">
          <span className="font-mono text-[11px] font-semibold text-accent uppercase">
            SETTINGS &amp; PRIVACY
          </span>
          <h1 className="mt-1 font-serif text-4xl font-normal">Edit Profile &amp; Privacy</h1>
        </div>

        <ProfileEditClient user={user} initialEmails={initialEmails} />
      </div>
    </Section>
  );
}
