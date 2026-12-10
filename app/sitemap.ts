import type { MetadataRoute } from "next";
import { getAllNews } from "@/lib/news";
import { connectDB } from "@/lib/db";
import EventModel from "@/models/Event";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.AUTH_URL || "https://alumni.axiosiiitl.dev").replace(/\/+$/, "");

  const staticRoutes = [
    "",
    "/about",
    "/directory",
    "/events",
    "/jobs",
    "/news",
    "/gallery",
    "/giving",
    "/contact",
    "/privacy",
    "/terms",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));

  const newsPosts = await getAllNews();
  const newsRoutes = newsPosts.map((post) => ({
    url: `${baseUrl}/news/${post.slug}`,
    lastModified: new Date(`${post.date}T00:00:00Z`),
  }));

  let eventRoutes: MetadataRoute.Sitemap = [];
  if (process.env.MONGODB_URI) {
    try {
      await connectDB();
      const events = await EventModel.find({ status: "published" })
        .select("slug updatedAt")
        .lean();
      eventRoutes = events.map((ev) => ({
        url: `${baseUrl}/events/${ev.slug}`,
        lastModified: ev.updatedAt ?? new Date(),
      }));
    } catch {
      eventRoutes = [];
    }
  }

  return [...staticRoutes, ...newsRoutes, ...eventRoutes];
}
