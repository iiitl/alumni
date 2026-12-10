import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.AUTH_URL || "https://alumni.axiosiiitl.dev";
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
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
        ],
        disallow: [
          "/admin",
          "/dashboard",
          "/profile",
          "/messages",
          "/mentorship",
          "/onboarding",
          "/claim",
          "/verify-email",
          "/verify-personal-email",
          "/setup-password",
          "/reset-password",
          "/invite",
          "/api/",
        ],
      },
    ],
    sitemap: `${baseUrl.replace(/\/+$/, "")}/sitemap.xml`,
  };
}
