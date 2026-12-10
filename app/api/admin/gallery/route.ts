import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { withRateLimit } from "@/lib/with-ratelimit";
import { deleteImageFromR2ByUrl, getR2Config, uploadImageToR2 } from "@/lib/r2";
import { logAudit } from "@/utils/auditLogger";
import GalleryAlbum from "@/models/GalleryAlbum";
import GalleryMedia from "@/models/GalleryMedia";

const MEDIA_PATH_RE = /^\/api\/gallery\/media\/([0-9a-f]{24})$/i;

async function cleanupMongoMediaIfPresent(url: string) {
  const match = MEDIA_PATH_RE.exec(url);
  if (!match) return;
  await GalleryMedia.deleteOne({ _id: match[1] }).catch(() => undefined);
}

async function cleanupGalleryAsset(url: string) {
  await Promise.all([cleanupMongoMediaIfPresent(url), deleteImageFromR2ByUrl(url)]);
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

    if (
      nextStatus === "approved" &&
      photo.status === "rejected" &&
      !MEDIA_PATH_RE.test(photo.url)
    ) {
      return NextResponse.json(
        { error: "This photo's file was removed on rejection; ask the member to re-upload." },
        { status: 409 }
      );
    }

    const previousUrl = photo.url;

    // When approving a pending MongoDB submission while R2 is configured,
    // promote it to the public R2 CDN and remove the temporary MongoDB copy.
    if (nextStatus === "approved" && getR2Config()) {
      const mediaMatch = MEDIA_PATH_RE.exec(photo.url);
      if (mediaMatch) {
        const media = await GalleryMedia.findById(mediaMatch[1]).select("data contentType");
        if (!media) {
          return NextResponse.json(
            { error: "Pending photo data is no longer available; ask the member to re-upload." },
            { status: 409 }
          );
        }
        try {
          photo.url = await uploadImageToR2({
            prefix: `gallery/${album.slug}`,
            data: media.data,
            contentType: media.contentType,
          });
        } catch (error) {
          const msg = error instanceof Error ? error.message : "Failed to publish photo to R2.";
          return NextResponse.json({ error: msg }, { status: 502 });
        }
        await GalleryMedia.deleteOne({ _id: media._id }).catch(() => undefined);
      }
    }

    // If an already-approved R2 photo is later rejected, purge its public R2 object.
    if (nextStatus === "rejected") {
      await deleteImageFromR2ByUrl(previousUrl);
    }

    photo.status = nextStatus;
    photo.reviewedBy = new Types.ObjectId(admin.id);
    photo.reviewedAt = new Date();

    if (nextStatus === "approved" && (!album.coverUrl || album.coverUrl === previousUrl)) {
      album.coverUrl = photo.url;
    } else if (nextStatus === "rejected" && album.coverUrl === previousUrl) {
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

    return NextResponse.json({ success: true, status: nextStatus, photoUrl: photo.url });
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

    await cleanupGalleryAsset(removed.url);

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
