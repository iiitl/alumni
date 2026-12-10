import { getAdmin } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import ContactMessage from "@/models/ContactMessage";
import AdminContactsClient from "@/app/admin/contacts/AdminContactsClient";

export const metadata = { title: "Contact Inbox", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminContactsPage() {
  const admin = await getAdmin();
  if (!admin) return null;

  await connectDB();
  const docs = await ContactMessage.find({}).sort({ createdAt: -1 }).limit(100).lean();

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <span className="font-mono text-[11px] font-semibold text-accent uppercase">
          PHASE 4 · INBOUND NOTES
        </span>
        <h1 className="mt-1 font-serif text-3xl font-normal">Contact Inbox</h1>
      </div>

      <AdminContactsClient
        initialMessages={docs.map((d) => ({
          id: d._id.toString(),
          name: d.name,
          email: d.email,
          category: d.category,
          message: d.message,
          status: d.status,
          createdAt: d.createdAt?.toISOString() ?? "",
        }))}
      />
    </div>
  );
}
