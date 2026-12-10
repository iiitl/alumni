import { getCurrentUser } from "@/lib/rbac";
import { getMyPendingGalleryPhotos, getVisibleGalleryAlbums } from "@/lib/gallery";
import { PageHeader, Section } from "@/components/Section";
import GalleryClient from "@/app/gallery/GalleryClient";

export const metadata = { title: "Photo Gallery" };
export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const user = await getCurrentUser();
  const [albums, pendingPhotos] = await Promise.all([
    getVisibleGalleryAlbums(),
    user ? getMyPendingGalleryPhotos(user.id) : Promise.resolve([]),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="CAMPUS & CHAPTER ARCHIVES"
        title="Alumni Photo Gallery"
        description="Photographs from reunions, regional chapter dinners, and campus milestones. Any member can upload photos; submissions appear publicly after administrator approval."
      />
      <Section className="py-12">
        <GalleryClient
          initialAlbums={albums}
          initialPendingPhotos={pendingPhotos}
          canUpload={Boolean(user)}
        />
      </Section>
    </>
  );
}
