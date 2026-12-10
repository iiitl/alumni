import { getAdmin } from "@/lib/admin";
import { readGivingContent } from "@/lib/giving";
import GivingEditorClient from "@/app/admin/giving/GivingEditorClient";

export const metadata = {
  title: "Edit Give Back Page",
  robots: { index: false, follow: false },
};

export default async function AdminGivingPage() {
  const admin = await getAdmin();
  if (!admin) return null;

  const content = await readGivingContent();

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <span className="font-mono text-[11px] font-semibold text-accent uppercase">
          PUBLIC PAGE · /GIVING
        </span>
        <h1 className="mt-1 font-serif text-3xl font-normal">Give Back Page</h1>
        <p className="mt-1 text-sm text-muted">
          Sections you save here are shown on the public Give Back page straight away, below the
          alumni fund&apos;s bank details. Empty sections are not shown.
        </p>
      </div>

      <GivingEditorClient initialContent={content} />
    </div>
  );
}
