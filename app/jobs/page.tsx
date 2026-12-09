import { jobs } from "@/lib/data";
import JobsClient from "@/app/jobs/JobsClient";

export const metadata = { title: "Jobs" };

export default function JobsPage() {
  return <JobsClient jobs={jobs} />;
}
