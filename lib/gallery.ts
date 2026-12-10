import { connectDB } from "@/lib/db";
import GalleryAlbum, { type GalleryPhotoStatus } from "@/models/GalleryAlbum";

export type VisibleGalleryAlbum = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  eventDate: string | null;
  location: string | null;
  coverUrl: string | null;
  photos: { url: string; caption?: string }[];
};

export type UserPendingPhoto = {
  id: string;
  albumTitle: string;
  url: string;
  caption: string | null;
  status: GalleryPhotoStatus;
  createdAt: string | null;
};

function isPublicPhoto(status?: GalleryPhotoStatus | null): boolean {
  // Missing `status` preserves backward compatibility for any legacy pre-moderation records.
  return status === "approved" || status === undefined || status === null;
}

/**
 * Loads gallery albums containing only admin-verified photos for public display.
 */
export async function getVisibleGalleryAlbums(): Promise<VisibleGalleryAlbum[]> {
  await connectDB();
  const docs = await GalleryAlbum.find({}).sort({ eventDate: -1, createdAt: -1 }).lean();

  const albums: VisibleGalleryAlbum[] = [];
  for (const a of docs) {
    const approvedPhotos = (a.photos ?? [])
      .filter((p) => isPublicPhoto(p.status))
      .map((p) => ({ url: p.url, caption: p.caption }));

    if (approvedPhotos.length === 0) continue;

    albums.push({
      id: a._id.toString(),
      slug: a.slug,
      title: a.title,
      description: a.description ?? null,
      eventDate: a.eventDate ?? null,
      location: a.location ?? null,
      coverUrl: approvedPhotos[0]?.url ?? null,
      photos: approvedPhotos,
    });
  }

  return albums;
}

/**
 * Loads unapproved/rejected uploads submitted by `userId` so the uploader can
 * track moderation status without exposing pending photos publicly.
 */
export async function getMyPendingGalleryPhotos(userId: string): Promise<UserPendingPhoto[]> {
  await connectDB();
  const docs = await GalleryAlbum.find({ "photos.uploadedBy": userId })
    .select("title photos")
    .lean();

  const items: UserPendingPhoto[] = [];
  for (const album of docs) {
    for (const photo of album.photos ?? []) {
      if (
        photo.uploadedBy?.toString() === userId &&
        (photo.status === "pending" || photo.status === "rejected")
      ) {
        items.push({
          id: photo._id ? photo._id.toString() : photo.url,
          albumTitle: album.title,
          url: photo.url,
          caption: photo.caption ?? null,
          status: photo.status,
          createdAt: photo.createdAt ? new Date(photo.createdAt).toISOString() : null,
        });
      }
    }
  }

  return items;
}
