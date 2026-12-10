"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import type { GalleryPhotoStatus } from "@/models/GalleryAlbum";

export type AdminGalleryPhotoRow = {
  albumId: string;
  albumTitle: string;
  albumDate: string | null;
  albumLocation: string | null;
  photoId: string;
  url: string;
  caption: string | null;
  uploadedByName: string | null;
  uploadedByEmail: string | null;
  status: GalleryPhotoStatus;
  createdAt: string | null;
};

export default function AdminGalleryClient({
  initialPhotos,
}: {
  initialPhotos: AdminGalleryPhotoRow[];
}) {
  const [photos, setPhotos] = useState(initialPhotos);
  const [filter, setFilter] = useState<GalleryPhotoStatus | "all">("pending");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const p of photos) {
      if (p.status === "pending") pending += 1;
      else if (p.status === "approved") approved += 1;
      else rejected += 1;
    }
    return { pending, approved, rejected, all: photos.length };
  }, [photos]);

  const filtered = useMemo(() => {
    return photos.filter((p) => (filter === "all" ? true : p.status === filter));
  }, [photos, filter]);

  async function handleStatus(
    row: AdminGalleryPhotoRow,
    nextStatus: "approved" | "rejected"
  ) {
    const key = `${row.albumId}:${row.photoId}`;
    setBusyKey(key);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/admin/gallery", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          albumId: row.albumId,
          photoId: row.photoId,
          status: nextStatus,
        }),
      });
      const data = (await res.json()) as { error?: string; photoUrl?: string };
      if (!res.ok) {
        setStatusMessage({ ok: false, text: data.error ?? "Failed to update photo status." });
        return;
      }
      setPhotos((prev) =>
        prev.map((p) =>
          p.albumId === row.albumId && p.photoId === row.photoId
            ? { ...p, status: nextStatus, url: data.photoUrl ?? p.url }
            : p
        )
      );
      setStatusMessage({
        ok: true,
        text:
          nextStatus === "approved"
            ? `Approved photo in "${row.albumTitle}" — now live on /gallery.`
            : `Rejected photo in "${row.albumTitle}".`,
      });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDelete(row: AdminGalleryPhotoRow) {
    const key = `${row.albumId}:${row.photoId}`;
    setBusyKey(key);
    setStatusMessage(null);
    try {
      const params = new URLSearchParams({
        albumId: row.albumId,
        photoId: row.photoId,
      });
      const res = await fetch(`/api/admin/gallery?${params}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatusMessage({ ok: false, text: data.error ?? "Failed to remove photo." });
        return;
      }
      setPhotos((prev) =>
        prev.filter((p) => !(p.albumId === row.albumId && p.photoId === row.photoId))
      );
      setStatusMessage({ ok: true, text: `Deleted photo from "${row.albumTitle}".` });
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-6">
      {statusMessage && (
        <div
          role={statusMessage.ok ? "status" : "alert"}
          className={`rounded-[4px] border p-3 text-sm ${
            statusMessage.ok
              ? "border-status-active/30 bg-status-active/10 text-status-active"
              : "border-accent/30 bg-accent/10 text-accent"
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "pending", label: `Pending Review (${counts.pending})` },
            { key: "approved", label: `Approved (${counts.approved})` },
            { key: "rejected", label: `Rejected (${counts.rejected})` },
            { key: "all", label: `All (${counts.all})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`cursor-pointer rounded-[2px] border px-3 py-1.5 font-mono text-[11px] font-semibold uppercase ${
              filter === tab.key
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-surface text-foreground hover:border-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((row) => {
          const key = `${row.albumId}:${row.photoId}`;
          const isBusy = busyKey === key;
          return (
            <div
              key={key}
              className="flex flex-col justify-between overflow-hidden rounded-[4px] border border-border bg-background"
            >
              <div>
                <div className="relative aspect-[4/3] w-full bg-surface">
                  <Image
                    src={row.url}
                    alt={row.caption ?? row.albumTitle}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  <span
                    className={`absolute top-2 right-2 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                      row.status === "approved"
                        ? "bg-status-active text-white"
                        : row.status === "rejected"
                          ? "bg-accent text-white"
                          : "bg-foreground text-background"
                    }`}
                  >
                    {row.status}
                  </span>
                </div>

                <div className="space-y-1 p-4 text-sm">
                  <div className="font-serif text-lg font-medium text-foreground">
                    {row.albumTitle}
                  </div>
                  {(row.albumDate || row.albumLocation) && (
                    <div className="font-mono text-[11px] text-muted uppercase">
                      {[row.albumDate, row.albumLocation].filter(Boolean).join(" · ")}
                    </div>
                  )}
                  {row.caption && <p className="text-xs text-muted">{row.caption}</p>}
                  {(row.uploadedByName || row.uploadedByEmail) && (
                    <p className="pt-1 font-mono text-[11px] text-brand">
                      Uploaded by: {[row.uploadedByName, row.uploadedByEmail].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-border bg-surface px-4 py-3">
                {row.status !== "approved" &&
                  !(row.status === "rejected" && !row.url.startsWith("/api/gallery/media/")) && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatus(row, "approved")}
                      className="cursor-pointer rounded-[2px] bg-brand px-3 py-1 font-mono text-[11px] font-semibold text-white uppercase hover:bg-brand-700 disabled:opacity-50"
                    >
                      Approve
                    </button>
                  )}
                {row.status === "rejected" && !row.url.startsWith("/api/gallery/media/") && (
                  <span className="font-mono text-[10px] text-muted uppercase">
                    File purged on reject
                  </span>
                )}
                {row.status !== "rejected" && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleStatus(row, "rejected")}
                    className="cursor-pointer rounded-[2px] border border-border bg-background px-3 py-1 font-mono text-[11px] text-foreground uppercase hover:border-foreground disabled:opacity-50"
                  >
                    Reject
                  </button>
                )}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDelete(row)}
                  className="ml-auto cursor-pointer rounded-[2px] border border-accent/40 bg-accent/10 px-3 py-1 font-mono text-[11px] text-accent uppercase hover:bg-accent/20 disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="col-span-full rounded-[4px] border border-border bg-surface p-10 text-center text-sm text-muted">
            No gallery submissions matching this filter.
          </div>
        )}
      </div>
    </div>
  );
}
