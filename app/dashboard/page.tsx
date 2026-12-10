import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function DashboardEntryPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  if (!user.onboardingCompleted || !user.memberRole) {
    redirect("/onboarding");
  }

  redirect(`/dashboard/${user.memberRole}`);
}
