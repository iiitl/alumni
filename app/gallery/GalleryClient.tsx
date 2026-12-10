"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useState } from "react";
import type { UserPendingPhoto, VisibleGalleryAlbum } from "@/lib/gallery";

export type GalleryAlbumItem = VisibleGalleryAlbum;

export default function GalleryClient({
  initialAlbums,
  initialPendingPhotos,
  canUpload,
}: {
  initialAlbums: GalleryAlbumItem[];
  initialPendingPhotos: UserPendingPhoto[];
  canUpload: boolean;
}) {
  const [albums, setAlbums] = useState(initialAlbums);
  const [pendingPhotos, setPendingPhotos] = useState(initialPendingPhotos);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleUpload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fileInput = form.elements.namedItem("photo") as HTMLInputElement | null;
    const file = fileInput?.files?.[0];
    if (!file || !title.trim()) return;

    setBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("title", title.trim());
      fd.append("location", location.trim());
      fd.append("eventDate", eventDate.trim());
      fd.append("caption", caption.trim());
      fd.append("photo", file);

      const res = await fetch("/api/gallery", { method: "POST", body: fd });
      const data = (await res.json()) as {
        error?: string;
        slug?: string;
        photoUrl?: string;
        status?: "approved" | "pending";
      };
      if (!res.ok || !data.photoUrl) {
        setMsg({ ok: false, text: data.error ?? "Upload failed." });
        return;
      }

      const refreshed = await fetch("/api/gallery");
      if (refreshed.ok) {
        const list = (await refreshed.json()) as {
          albums?: GalleryAlbumItem[];
          pendingPhotos?: UserPendingPhoto[];
        };
        if (list.albums) setAlbums(list.albums);
        if (list.pendingPhotos) setPendingPhotos(list.pendingPhotos);
      }

      setMsg({
        ok: true,
        text:
          data.status === "approved"
            ? "Photo uploaded and published to the gallery."
            : "Photo uploaded! It is hidden until verified by an administrator.",
      });
      setTitle("");
      setCaption("");
      form.reset();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-10">
      {canUpload ? (
        <form
          onSubmit={handleUpload}
          className="grid gap-4 rounded-[4px] border border-border bg-surface p-6 sm:grid-cols-2"
        >
          <div className="sm:col-span-2">
            <h2 className="font-serif text-2xl">Upload Photo to Gallery</h2>
            <p className="mt-1 text-xs text-muted">
              Anyone signed in can submit JPEG, PNG, or WebP photos (up to 5 MB). Submissions
              appear publicly once verified by an administrator.
            </p>
          </div>
          {msg && (
            <div
              role={msg.ok ? "status" : "alert"}
              className={`rounded-[4px] border p-3 text-sm sm:col-span-2 ${
                msg.ok
                  ? "border-status-active/30 bg-status-active/10 text-status-active"
                  : "border-accent/30 bg-accent/10 text-accent"
              }`}
            >
              {msg.text}
            </div>
          )}
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Album title (e.g. Convocation 2026)"
            className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g. Chak Ganjaria)"
            className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Photo caption (optional)"
            className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="file"
            name="photo"
            accept="image/jpeg,image/png,image/webp"
            required
            className="text-sm sm:col-span-2"
          />
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {busy ? "Uploading..." : "Upload for Verification"}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-border bg-surface p-5 text-sm">
          <p className="text-muted">
            Have reunion or campus photos to share? Sign in to upload — all submissions appear
            after administrator verification.
          </p>
          <Link
            href="/login?next=/gallery"
            className="rounded-[4px] bg-accent px-4 py-2 font-mono text-xs font-semibold text-white uppercase hover:opacity-90"
          >
            Sign in to Upload
          </Link>
        </div>
      )}

      {pendingPhotos.length > 0 && (
        <section className="space-y-4 rounded-[4px] border border-brand/30 bg-brand/5 p-6">
          <div className="border-b border-border pb-2">
            <span className="font-mono text-[11px] font-semibold text-brand uppercase">
              YOUR SUBMISSIONS (PRIVATE UNTIL APPROVED)
            </span>
            <h2 className="mt-1 font-serif text-xl font-normal">
              Awaiting Administrator Verification
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pendingPhotos.map((p) => (
              <div
                key={p.id}
                className="overflow-hidden rounded-[4px] border border-border bg-background"
              >
                <div className="relative aspect-[4/3] w-full">
                  <Image
                    src={p.url}
                    alt={p.caption ?? p.albumTitle}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                  <div className="min-w-0 truncate">
                    <span className="font-medium text-foreground">{p.albumTitle}</span>
                    {p.caption ? ` · ${p.caption}` : ""}
                  </div>
                  <span
                    className={`shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] uppercase ${
                      p.status === "rejected"
                        ? "bg-accent/10 text-accent"
                        : "bg-brand/10 text-brand"
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="space-y-8">
        {albums.map((album) => (
          <section
            key={album.id}
            className="space-y-4 rounded-[4px] border border-border bg-background p-6"
          >
            <div className="border-b border-border pb-3">
              <div className="font-mono text-xs text-muted uppercase">
                {[album.eventDate, album.location].filter(Boolean).join(" · ") || "IIITL ARCHIVE"}
              </div>
              <h2 className="mt-1 font-serif text-3xl font-normal">{album.title}</h2>
              {album.description && <p className="mt-1 text-sm text-muted">{album.description}</p>}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {album.photos.map((photo, idx) => (
                <figure
                  key={`${photo.url}-${idx}`}
                  className="overflow-hidden rounded-[4px] border border-border bg-surface"
                >
                  <div className="relative aspect-[4/3] w-full">
                    <Image
                      src={photo.url}
                      alt={photo.caption ?? album.title}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                  {photo.caption && (
                    <figcaption className="px-3 py-2 text-xs text-muted">{photo.caption}</figcaption>
                  )}
                </figure>
              ))}
            </div>
          </section>
        ))}

        {albums.length === 0 && (
          <div className="rounded-[4px] border border-border bg-surface p-12 text-center">
            <p className="font-serif text-2xl">Photographic archive is ready for albums.</p>
            <p className="mt-1 text-sm text-muted">
              Verified reunion &amp; campus photos uploaded by members will appear here once
              approved by an administrator.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
