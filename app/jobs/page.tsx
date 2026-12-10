import { getOpenJobs } from "@/lib/jobs";
import { getCurrentUser } from "@/lib/rbac";
import JobsClient from "@/app/jobs/JobsClient";

export const metadata = { title: "Jobs" };
export const dynamic = "force-dynamic";

export default async function JobsPage() {
  const [jobs, user] = await Promise.all([getOpenJobs(), getCurrentUser()]);

  return (
    <JobsClient
      jobs={jobs}
      isAuthenticated={Boolean(user)}
      canPostJob={Boolean(
        user && (user.verificationStatus === "verified" || user.role !== "user")
      )}
    />
  );
}
