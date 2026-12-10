import { getAdmin } from "@/lib/admin";
import { fetchAdminUserRows } from "@/lib/admin-users";
import AdminUsersClient from "@/app/admin/users/AdminUsersClient";

export const metadata = {
  title: "Users & Admins",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const admin = await getAdmin();
  if (!admin) return null;

  const initialUsers = await fetchAdminUserRows({});

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <span className="font-mono text-[11px] font-semibold tracking-[1.1px] text-accent uppercase">
          PHASE 1 · RBAC &amp; IDENTITY VERIFICATION
        </span>
        <h1 className="mt-1 font-serif text-3xl font-normal text-foreground">
          Users, Roles &amp; Admin Governance
        </h1>
      </div>

      <AdminUsersClient initialUsers={initialUsers} isOwner={admin.role === "owner"} />
    </div>
  );
}
