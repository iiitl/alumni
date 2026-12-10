import Image from "next/image";
import { initials } from "@/lib/alumni-display";

/**
 * An alumnus's photo, or their initials when there's none. Fills its parent,
 * which must be `relative` with `overflow-hidden`.
 *
 * Photos come from local assets or the scraper's R2 bucket already sized, so
 * they are served as they are rather than through the image optimizer.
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
  return <Image src={photoUrl} alt="" fill unoptimized className="object-cover" />;
}
