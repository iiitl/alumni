import DirectoryClient from "@/app/directory/DirectoryClient";
import { getDirectoryAlumni } from "@/lib/alumni";
import { getCurrentUser } from "@/lib/rbac";

export const metadata = { title: "Alumni Directory" };
export const dynamic = "force-dynamic";

export default async function DirectoryPage(props: {
  searchParams: Promise<{
    q?: string;
    degree?: string;
    batch?: string;
    branch?: string;
    city?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const [user, sp] = await Promise.all([getCurrentUser(), props.searchParams]);
  const alumni = await getDirectoryAlumni({ isAuthenticated: Boolean(user) });

  return (
    <DirectoryClient
      alumni={alumni}
      isAuthenticated={Boolean(user)}
      initialFilters={{
        q: sp.q ?? "",
        degree: sp.degree ?? null,
        batches: sp.batch ? sp.batch.split(",").filter(Boolean) : [],
        branches: sp.branch ? sp.branch.split(",").filter(Boolean) : [],
        cities: sp.city ? sp.city.split(",").filter(Boolean) : [],
        sort: sp.sort ?? null,
        page: sp.page && /^\d+$/.test(sp.page) ? Math.max(1, Number(sp.page)) : 1,
      }}
    />
  );
}
