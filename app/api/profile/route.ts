import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { getMongoClient } from "@/lib/mongodb";
import { withRateLimit } from "@/lib/with-ratelimit";
import { isOwnerEmail } from "@/lib/rbac";
import { logAudit } from "@/utils/auditLogger";
import User from "@/models/User";
import Alumnus from "@/models/Alumnus";
import EventRsvp from "@/models/EventRsvp";
import AppToken from "@/models/AppToken";

const LINKEDIN_URL = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\//i;

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const doc = await User.findById(user.id)
    .select("-hashedPassword")
    .lean();

  return NextResponse.json({ user: doc, sessionUser: user });
}

export const PATCH = withRateLimit(
  async (req: NextRequest) => {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    await connectDB();
    const doc = await User.findById(user.id);
    if (!doc) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (typeof body.name === "string" && body.name.trim()) {
      doc.name = body.name.trim().slice(0, 100);
    }
    if (typeof body.headline === "string") {
      doc.headline = body.headline.trim().slice(0, 200);
    }
    if (typeof body.bio === "string") {
      doc.bio = body.bio.trim().slice(0, 2000);
    }
    if (typeof body.company === "string") {
      doc.company = body.company.trim().slice(0, 120);
    }
    if (typeof body.city === "string") {
      doc.city = body.city.trim().slice(0, 120);
    }
    if (typeof body.department === "string") {
      doc.department = body.department.trim().slice(0, 120);
    }
    if (typeof body.designation === "string") {
      doc.designation = body.designation.trim().slice(0, 120);
    }
    if (typeof body.linkedinUrl === "string") {
      const trimmed = body.linkedinUrl.trim();
      if (trimmed && !LINKEDIN_URL.test(trimmed)) {
        return NextResponse.json(
          { error: "LinkedIn URL must start with https://linkedin.com/ or https://www.linkedin.com/" },
          { status: 400 }
        );
      }
      doc.linkedinUrl = trimmed || undefined;
    }
    if (Array.isArray(body.skills)) {
      doc.skills = body.skills
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 50))
        .slice(0, 20);
    }

    if (body.privacy && typeof body.privacy === "object") {
      const p = body.privacy as Record<string, unknown>;
      const current = doc.privacy ?? {
        showEmailToMembers: false,
        showRollNumber: false,
        showLinkedIn: true,
        showCompany: true,
        showCity: true,
        openToMentorship: false,
      };
      doc.privacy = {
        showEmailToMembers:
          typeof p.showEmailToMembers === "boolean"
            ? p.showEmailToMembers
            : current.showEmailToMembers,
        showRollNumber:
          typeof p.showRollNumber === "boolean" ? p.showRollNumber : current.showRollNumber,
        showLinkedIn:
          typeof p.showLinkedIn === "boolean" ? p.showLinkedIn : current.showLinkedIn,
        showCompany:
          typeof p.showCompany === "boolean" ? p.showCompany : current.showCompany,
        showCity: typeof p.showCity === "boolean" ? p.showCity : current.showCity,
        openToMentorship:
          typeof p.openToMentorship === "boolean"
            ? p.openToMentorship
            : current.openToMentorship,
      };
    }

    await doc.save();

    // Sync public profile edits to claimed Alumnus record when linked.
    if (doc.alumnusId) {
      await Alumnus.updateOne(
        { _id: doc.alumnusId },
        {
          $set: {
            ...(doc.name ? { name: doc.name } : {}),
            headline: doc.headline ?? null,
            company: doc.privacy?.showCompany ? doc.company ?? null : null,
            city: doc.privacy?.showCity ? doc.city ?? null : null,
            linkedinUrl: doc.privacy?.showLinkedIn ? doc.linkedinUrl ?? null : null,
            skills: doc.skills ?? [],
          },
        }
      );
    }

    return NextResponse.json({ success: true });
  },
  { key: "profile:update", maxRequests: 30, window: "1 m" }
);

export const DELETE = withRateLimit(
  async (req: NextRequest) => {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (isOwnerEmail(user.email)) {
      return NextResponse.json(
        { error: "The site owner configured in .env cannot be self-deleted." },
        { status: 400 }
      );
    }

    let body: Record<string, unknown> = {};
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      // Optional body check handled below
    }

    await connectDB();
    const doc = await User.findById(user.id);
    if (!doc) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (doc.hashedPassword) {
      const password = typeof body.password === "string" ? body.password : "";
      const valid = password ? await bcrypt.compare(password, doc.hashedPassword) : false;
      if (!valid) {
        return NextResponse.json(
          { error: "Please enter your current password to confirm account deletion." },
          { status: 400 }
        );
      }
    }

    if (doc.alumnusId) {
      await Alumnus.updateOne(
        { _id: doc.alumnusId, verificationStatus: "claimed" },
        { $set: { verificationStatus: "approved" } }
      );
    }

    const db = (await getMongoClient()).db();
    await Promise.all([
      db.collection("accounts").deleteMany({ userId: doc._id }),
      EventRsvp.deleteMany({ userId: doc._id }),
      AppToken.deleteMany({ userId: doc._id }),
      User.deleteOne({ _id: doc._id }),
    ]);

    await logAudit({
      req,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "SELF_DELETE_ACCOUNT",
      targetType: "User",
      targetId: user.id,
      diff: { email: user.email },
    });

    return NextResponse.json({ success: true });
  },
  { key: "profile:delete", maxRequests: 5, window: "1 h" }
);
