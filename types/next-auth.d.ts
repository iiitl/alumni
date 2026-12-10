import type { DefaultSession } from "next-auth";
import type { MemberRole, SystemRole } from "@/lib/rbac";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role?: SystemRole;
      memberRole?: MemberRole | null;
      onboardingCompleted?: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role?: SystemRole;
    memberRole?: MemberRole | null;
    onboardingCompleted?: boolean;
  }
}
