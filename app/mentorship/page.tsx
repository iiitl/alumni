import { redirect } from "next/navigation";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { PageHeader, Section } from "@/components/Section";
import User from "@/models/User";
import MentorshipClient, { type MentorCard } from "@/app/mentorship/MentorshipClient";

export const metadata = { title: "Alumni Mentorship" };
export const dynamic = "force-dynamic";

export default async function MentorshipPage(props: {
  searchParams: Promise<{ mentor?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/mentorship");

  const { mentor } = await props.searchParams;
  await connectDB();

  const me = await User.findById(user.id).select("blockedUsers").lean();
  const myBlocked = me?.blockedUsers ?? [];

  const docs = await User.find({
    memberRole: "alumni",
    verificationStatus: "verified",
    "privacy.openToMentorship": true,
    _id: { $ne: user.id, $nin: myBlocked },
    blockedUsers: { $ne: new Types.ObjectId(user.id) },
  })
    .select("name branch graduationYear company city headline skills privacy")
    .sort({ graduationYear: -1 })
    .lean();

  const mentors: MentorCard[] = docs.map((m) => ({
    id: m._id.toString(),
    name: m.name ?? "IIITL Alumni",
    branch: m.branch ?? null,
    graduationYear: m.graduationYear ?? null,
    company: m.privacy?.showCompany === false ? null : m.company ?? null,
    city: m.privacy?.showCity === false ? null : m.city ?? null,
    headline: m.headline ?? null,
    skills: m.skills ?? [],
  }));

  return (
    <>
      <PageHeader
        eyebrow="PRIVATE RELAY · ZERO EMAIL EXPOSURE"
        title="Alumni Mentorship"
        description="Connect with verified IIIT Lucknow alumni for career guidance, research reviews, and mock interviews. Emails stay private on both sides."
      />
      <Section className="py-12">
        <MentorshipClient mentors={mentors} initialMentorId={mentor} />
      </Section>
    </>
  );
}
