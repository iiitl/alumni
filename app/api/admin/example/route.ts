import { NextRequest, NextResponse } from "next/server";
import { logAudit } from "@/utils/auditLogger";
import { connectDB } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { withRateLimit } from "@/lib/with-ratelimit";

// Example of an admin-only write. Every admin route needs these three steps:
// a rate limit, the admin check, and an audit log entry made out to the
// signed-in admin.
export const POST = withRateLimit(async (req: NextRequest) => {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();

  // updating a user role
  const targetUserId = "60c72b2f9b1d8e1a4c8e4d3a"; // Mock target ID

  // Call the audit logger at the end
  await logAudit({
    req,
    actorId: admin.id,
    action: "UPDATE_USER_ROLE", 
    targetType: "User",         
    targetId: targetUserId,     
    diff: {                     
      oldRole: "member", 
      newRole: "moderator" 
    },
  });

  return NextResponse.json({ success: true });
});
