import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.siesels.com";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/staff/", "/api/staff/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
