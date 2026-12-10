import { NextRequest } from "next/server";
import { Types } from "mongoose";
import AuditLog from "@/models/AuditLog";
import { connectDB } from "@/lib/db";
import { getClientIp } from "@/lib/client-ip";

interface LogAuditParams {
  req?: NextRequest | Request | { headers: Headers };
  /** Who did it: the signed-in user's id from the session, never from a request header. */
  actorId: Types.ObjectId | string;
  actorEmail?: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: Types.ObjectId | string;
  diff?: Record<string, unknown>;
}

/**
 * Records an administrative or security-sensitive action in MongoDB.
 * Actor identity and role must come exclusively from the verified session.
 */
export const logAudit = async ({
  req,
  actorId,
  actorEmail,
  actorRole,
  action,
  targetType,
  targetId,
  diff,
}: LogAuditParams): Promise<void> => {
  try {
    await connectDB();
    const ip = req ? getClientIp(req.headers) : "server";
    const userAgent = req
      ? (req.headers.get("user-agent") || "Unknown Device").slice(0, 512)
      : "Server Action";

    await AuditLog.create({
      actorId: new Types.ObjectId(actorId),
      actorEmail,
      actorRole,
      action,
      targetType,
      targetId: String(targetId),
      diff,
      ip,
      userAgent,
    });
  } catch (error) {
    console.error("[AuditLog] Failed to create audit log:", error);
  }
};
