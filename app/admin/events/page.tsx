import { getAdmin } from "@/lib/admin";
import { getPublishedEvents } from "@/lib/events";
import AdminEventsClient from "@/app/admin/events/AdminEventsClient";

export const metadata = {
  title: "Manage Events",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const admin = await getAdmin();
  if (!admin) return null;

  const events = await getPublishedEvents();

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <span className="font-mono text-[11px] font-semibold text-accent uppercase">
          PHASE 4 · EVENTS &amp; RSVPS
        </span>
        <h1 className="mt-1 font-serif text-3xl font-normal">Manage Events</h1>
      </div>

      <AdminEventsClient initialEvents={events} />
    </div>
  );
}
