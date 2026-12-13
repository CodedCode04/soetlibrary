import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/books", "/about", "/privacy", "/terms", "/help"],
        disallow: ["/dashboard", "/auth", "/settings", "/reports", "/transactions", "/users"],
      },
    ],
    sitemap: "https://soetlibrary.tech/sitemap.xml",
  };
}
