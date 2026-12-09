import Image from "next/image";
import { initials } from "@/lib/alumni-display";

/**
 * An alumnus's photo, desaturated like the rest of the site's portraits, or
 * their initials when there's none. Fills its parent, which must be
 * `relative` with `overflow-hidden`.
 *
 * Photos come from the scraper's R2 bucket already sized at 400px, so they are
 * served as they are rather than through the image optimizer.
 */
export function AlumnusPhoto({
  name,
  photoUrl,
  initialsClassName,
}: {
  name: string;
  photoUrl: string | null;
  initialsClassName: string;
}) {
  if (!photoUrl) {
    return (
      <span aria-hidden="true" className={initialsClassName}>
        {initials(name)}
      </span>
    );
  }
  return (
    <>
      <Image src={photoUrl} alt="" fill unoptimized className="object-cover" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-white mix-blend-saturation"
      />
    </>
  );
}
