import { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import AuditLog from '@/models/AuditLog'; 
import { getClientIp } from '@/lib/client-ip';

interface LogAuditParams {
  req: NextRequest | Request;
  /** Who did it: the signed-in user's id from the session, never from a request header. */
  actorId: Types.ObjectId | string;
  action: string;
  targetType: string;
  targetId: Types.ObjectId | string;
  diff?: Record<string, unknown>;
}

/**
 * Helper function to create an Audit Log entry.
 */
export const logAudit = async ({
  req,
  actorId,
  action,
  targetType,
  targetId,
  diff,
}: LogAuditParams): Promise<void> => {
  try {
    const ip = getClientIp(req.headers);

    // The browser sends this, so it can be anything: keep it to a sane length.
    const userAgent = (req.headers.get('user-agent') || 'Unknown Device').slice(0, 512);

    // Save to database
    await AuditLog.create({
      actorId: new Types.ObjectId(actorId),
      action,
      targetType,
      targetId: new Types.ObjectId(targetId),
      diff,
      ip,
      userAgent,
    });

  } catch (error) {
    console.error('[AuditLog] Failed to create audit log:', error);
  }
};