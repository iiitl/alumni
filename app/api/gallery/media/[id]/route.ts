import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import GalleryAlbum from "@/models/GalleryAlbum";
import GalleryMedia from "@/models/GalleryMedia";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await connectDB();
  const media = await GalleryMedia.findById(id).select("data contentType uploadedBy");
  if (!media) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const url = `/api/gallery/media/${id}`;
  const album = await GalleryAlbum.findOne({ "photos.url": url }).select("photos").lean();
  const photo = album?.photos?.find((p) => p.url === url);

  const isApproved = !photo?.status || photo.status === "approved";
  if (!isApproved) {
    const user = await getCurrentUser();
    const isAdmin = user?.role === "admin" || user?.role === "owner";
    const isUploader = Boolean(
      user && (photo?.uploadedBy?.toString() === user.id || media.uploadedBy?.toString() === user.id)
    );
    if (!isAdmin && !isUploader) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  return new NextResponse(new Uint8Array(media.data), {
    status: 200,
    headers: {
      "Content-Type": media.contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": isApproved
        ? "public, max-age=31536000, immutable"
        : "private, max-age=300",
    },
  });
}
