import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { Routes } from "@/core/routes";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    Routes.home.path,
    Routes.demo.path,
    Routes.privacy.path,
    Routes.terms.path,
  ].map((path) => ({
    url: new URL(path, siteConfig.url).href,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: path === Routes.home.path ? 1 : 0.5,
  }));
}
