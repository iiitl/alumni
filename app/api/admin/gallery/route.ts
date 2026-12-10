import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { withRateLimit } from "@/lib/with-ratelimit";
import { logAudit } from "@/utils/auditLogger";
import GalleryAlbum from "@/models/GalleryAlbum";
import GalleryMedia from "@/models/GalleryMedia";

async function cleanupMongoMediaIfUnused(url: string) {
  const match = /^\/api\/gallery\/media\/([0-9a-f]{24})$/i.exec(url);
  if (!match) return;
  await GalleryMedia.deleteOne({ _id: match[1] }).catch(() => undefined);
}

export const PATCH = withRateLimit(
  async (req: NextRequest) => {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    let body: { albumId?: unknown; photoId?: unknown; status?: unknown };
    try {
      body = (await req.json()) as { albumId?: unknown; photoId?: unknown; status?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const albumId = typeof body.albumId === "string" ? body.albumId : "";
    const photoId = typeof body.photoId === "string" ? body.photoId : "";
    const nextStatus =
      body.status === "approved" || body.status === "rejected" ? body.status : null;

    if (!Types.ObjectId.isValid(albumId) || !photoId || !nextStatus) {
      return NextResponse.json(
        { error: "Valid albumId, photoId, and status ('approved' | 'rejected') are required." },
        { status: 400 }
      );
    }

    await connectDB();
    const album = await GalleryAlbum.findById(albumId);
    if (!album) {
      return NextResponse.json({ error: "Album not found." }, { status: 404 });
    }

    const photo = album.photos.find(
      (p) => (p._id ? p._id.toString() === photoId : p.url === photoId)
    );
    if (!photo) {
      return NextResponse.json({ error: "Photo not found in album." }, { status: 404 });
    }

    photo.status = nextStatus;
    photo.reviewedBy = new Types.ObjectId(admin.id);
    photo.reviewedAt = new Date();

    if (nextStatus === "approved" && !album.coverUrl) {
      album.coverUrl = photo.url;
    } else if (nextStatus === "rejected" && album.coverUrl === photo.url) {
      const nextCover = album.photos.find((p) => p.status === "approved" && p.url !== photo.url);
      album.coverUrl = nextCover?.url ?? undefined;
    }

    await album.save();

    await logAudit({
      req,
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: nextStatus === "approved" ? "APPROVE_GALLERY_PHOTO" : "REJECT_GALLERY_PHOTO",
      targetType: "GalleryAlbum",
      targetId: album._id.toString(),
      diff: { slug: album.slug, photoUrl: photo.url, status: nextStatus },
    });

    return NextResponse.json({ success: true, status: nextStatus });
  },
  { key: "admin:gallery:patch", maxRequests: 60, window: "1 m" }
);

export const DELETE = withRateLimit(
  async (req: NextRequest) => {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const albumId = req.nextUrl.searchParams.get("albumId") ?? "";
    const photoId = req.nextUrl.searchParams.get("photoId") ?? "";
    if (!Types.ObjectId.isValid(albumId) || !photoId) {
      return NextResponse.json({ error: "Valid albumId and photoId are required." }, { status: 400 });
    }

    await connectDB();
    const album = await GalleryAlbum.findById(albumId);
    if (!album) {
      return NextResponse.json({ error: "Album not found." }, { status: 404 });
    }

    const index = album.photos.findIndex(
      (p) => (p._id ? p._id.toString() === photoId : p.url === photoId)
    );
    if (index === -1) {
      return NextResponse.json({ error: "Photo not found." }, { status: 404 });
    }

    const [removed] = album.photos.splice(index, 1);

    if (album.photos.length === 0) {
      await GalleryAlbum.deleteOne({ _id: album._id });
    } else {
      if (album.coverUrl === removed.url) {
        const nextCover = album.photos.find((p) => !p.status || p.status === "approved");
        album.coverUrl = nextCover?.url ?? undefined;
      }
      await album.save();
    }

    await cleanupMongoMediaIfUnused(removed.url);

    await logAudit({
      req,
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "DELETE_GALLERY_PHOTO",
      targetType: "GalleryAlbum",
      targetId: album._id.toString(),
      diff: { slug: album.slug, photoUrl: removed.url },
    });

    return NextResponse.json({ success: true });
  },
  { key: "admin:gallery:delete", maxRequests: 60, window: "1 m" }
);
