import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import { getMyPendingGalleryPhotos, getVisibleGalleryAlbums } from "@/lib/gallery";
import { getR2Config, uploadImageToR2, validateImagePayload } from "@/lib/r2";
import { logAudit } from "@/utils/auditLogger";
import GalleryAlbum, { type GalleryPhotoStatus } from "@/models/GalleryAlbum";
import GalleryMedia from "@/models/GalleryMedia";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function GET() {
  const user = await getCurrentUser();
  const [albums, pendingPhotos] = await Promise.all([
    getVisibleGalleryAlbums(),
    user ? getMyPendingGalleryPhotos(user.id) : Promise.resolve([]),
  ]);

  return NextResponse.json({ albums, pendingPhotos });
}

export const POST = withRateLimit(
  async (req: NextRequest) => {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in to upload photos." }, { status: 401 });
    }

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json({ error: "Expected multipart form data." }, { status: 400 });
    }

    const title = String(formData.get("title") ?? "").trim().slice(0, 120);
    const description = String(formData.get("description") ?? "").trim().slice(0, 500);
    const eventDate = String(formData.get("eventDate") ?? "").trim().slice(0, 20);
    const location = String(formData.get("location") ?? "").trim().slice(0, 120);
    const caption = String(formData.get("caption") ?? "").trim().slice(0, 200);
    const file = formData.get("photo");

    if (!title || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Album title and a photo file are required." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const slug = slugify(title) || `album-${Date.now()}`;

    const isAdminOrOwner = user.role === "admin" || user.role === "owner";
    const status: GalleryPhotoStatus = isAdminOrOwner ? "approved" : "pending";
    const now = new Date();

    await connectDB();

    let photoUrl: string;
    try {
      // Pending member submissions stay inside private MongoDB storage (gated by
      // /api/gallery/media/[id]) until approved, never exposed on public R2 CDN first.
      if (isAdminOrOwner && getR2Config()) {
        photoUrl = await uploadImageToR2({
          prefix: `gallery/${slug}`,
          data: bytes,
          contentType: file.type,
        });
      } else {
        const { mime } = validateImagePayload(bytes, file.type);
        const saved = await GalleryMedia.create({
          data: bytes,
          contentType: mime,
          uploadedBy: user.id,
        });
        photoUrl = `/api/gallery/media/${saved._id.toString()}`;
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Upload failed.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const album = await GalleryAlbum.findOneAndUpdate(
      { slug },
      {
        $setOnInsert: {
          slug,
          title,
          description: description || undefined,
          eventDate: eventDate || undefined,
          location: location || undefined,
          ...(isAdminOrOwner ? { coverUrl: photoUrl } : {}),
          createdBy: user.id,
        },
        $push: {
          photos: {
            url: photoUrl,
            caption: caption || undefined,
            uploadedBy: user.id,
            uploadedByName: user.name ?? undefined,
            uploadedByEmail: user.email,
            status,
            ...(isAdminOrOwner ? { reviewedBy: user.id, reviewedAt: now } : {}),
            createdAt: now,
          },
        },
      },
      { upsert: true, new: true }
    );

    await logAudit({
      req,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: isAdminOrOwner ? "ADD_GALLERY_PHOTO" : "SUBMIT_GALLERY_PHOTO",
      targetType: "GalleryAlbum",
      targetId: album._id.toString(),
      diff: { slug: album.slug, photoUrl, status },
    });

    return NextResponse.json(
      {
        success: true,
        slug: album.slug,
        photoUrl,
        status,
      },
      { status: 201 }
    );
  },
  { key: "gallery:upload", maxRequests: 20, window: "1 h" }
);
