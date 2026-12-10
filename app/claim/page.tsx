import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { Section } from "@/components/Section";
import Alumnus from "@/models/Alumnus";
import ClaimClient, { type ClaimCandidate } from "@/app/claim/ClaimClient";

export const metadata = { title: "Claim Directory Profile" };
export const dynamic = "force-dynamic";

function toCandidate(d: {
  _id: { toString(): string };
  name: string;
  batch?: number;
  branch?: string;
  degree?: string;
  company?: string;
  role?: string;
  city?: string;
  linkedinUrl?: string;
}): ClaimCandidate {
  return {
    id: d._id.toString(),
    name: d.name,
    batch: typeof d.batch === "number" ? d.batch : null,
    branch: d.branch ?? null,
    degree: d.degree ?? null,
    company: d.company ?? null,
    role: d.role ?? null,
    city: d.city ?? null,
    linkedinUrl: d.linkedinUrl ?? null,
  };
}

export default async function ClaimPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.alumnusId) {
    redirect("/profile");
  }

  await connectDB();

  const baseFilter = { verificationStatus: { $in: ["pending", "approved"] } };
  const nameFilter: Record<string, unknown> = { ...baseFilter };
  if (user.name) {
    const escaped = user.name.split(/\s+/)[0]?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (escaped) nameFilter.name = new RegExp(escaped, "i");
  }

  const selectFields = "name batch branch degree company role city linkedinUrl";
  let docs = await Alumnus.find(nameFilter)
    .select(selectFields)
    .sort({ batch: -1, name: 1 })
    .limit(20)
    .lean();

  if (docs.length === 0) {
    docs = await Alumnus.find(baseFilter)
      .select(selectFields)
      .sort({ batch: -1, name: 1 })
      .limit(25)
      .lean();
  }

  const pendingDoc = user.pendingClaimAlumnusId
    ? await Alumnus.findById(user.pendingClaimAlumnusId).select(selectFields).lean()
    : null;

  return (
    <Section className="py-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="border-b border-border pb-4">
          <span className="font-mono text-[11px] font-semibold text-accent uppercase">
            DIRECTORY OWNERSHIP &amp; ADMIN VERIFICATION
          </span>
          <h1 className="mt-1 font-serif text-4xl font-normal">
            Claim Directory Profile &amp; Request Verification
          </h1>
          <p className="mt-1 text-sm text-muted">
            Select your profile in the IIITL directory to link your account and send a
            verification request to a portal administrator. No prior verification is required.
          </p>
        </div>

        <ClaimClient
          initialRecords={docs.map(toCandidate)}
          memberRole={user.memberRole}
          initialVerificationStatus={user.verificationStatus}
          initialRollNumber={user.rollNumber ?? ""}
          initialNote={user.verificationNote ?? ""}
          initialPendingClaim={pendingDoc ? toCandidate(pendingDoc) : null}
        />
      </div>
    </Section>
  );
}
