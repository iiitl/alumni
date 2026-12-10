import { getAdmin } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import GalleryAlbum, { type GalleryPhotoStatus } from "@/models/GalleryAlbum";
import AdminGalleryClient, {
  type AdminGalleryPhotoRow,
} from "@/app/admin/gallery/AdminGalleryClient";

export const metadata = {
  title: "Gallery Moderation",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminGalleryPage() {
  const admin = await getAdmin();
  if (!admin) return null;

  await connectDB();
  const albums = await GalleryAlbum.find({}).sort({ updatedAt: -1, createdAt: -1 }).lean();

  const rows: AdminGalleryPhotoRow[] = [];
  for (const album of albums) {
    for (const photo of album.photos ?? []) {
      const status: GalleryPhotoStatus = photo.status ?? "approved";
      rows.push({
        albumId: album._id.toString(),
        albumTitle: album.title,
        albumDate: album.eventDate ?? null,
        albumLocation: album.location ?? null,
        photoId: photo._id ? photo._id.toString() : photo.url,
        url: photo.url,
        caption: photo.caption ?? null,
        uploadedByName: photo.uploadedByName ?? null,
        uploadedByEmail: photo.uploadedByEmail ?? null,
        status,
        createdAt: photo.createdAt ? new Date(photo.createdAt).toISOString() : null,
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <span className="font-mono text-[11px] font-semibold tracking-[1.1px] text-accent uppercase">
          GALLERY MODERATION
        </span>
        <h1 className="mt-1 font-serif text-3xl font-normal text-foreground">
          Photo Uploads &amp; Album Verification
        </h1>
        <p className="mt-1 text-sm text-muted">
          Approve member-submitted reunion and campus photographs before they appear publicly on
          /gallery.
        </p>
      </div>

      <AdminGalleryClient initialPhotos={rows} />
    </div>
  );
}
