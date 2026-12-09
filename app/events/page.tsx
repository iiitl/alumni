import { events } from "@/lib/data";
import EventsClient from "@/app/events/EventsClient";

export const metadata = { title: "Events" };

export default function EventsPage() {
  return <EventsClient events={events} />;
}
