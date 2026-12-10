import { getPublishedEvents } from "@/lib/events";
import EventsClient from "@/app/events/EventsClient";

export const metadata = { title: "Events" };
export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const events = await getPublishedEvents();
  return <EventsClient events={events} />;
}
