import type { MetadataRoute } from "next";

import { getAllPosts } from "@/lib/api";
import { routes } from "@/lib/routes";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  const posts = await getAllPosts();

  return [
    { url: `${base}${routes.home}`, changeFrequency: "daily", priority: 1 },
    ...posts.flatMap((post) => [
      { url: `${base}${routes.post(post.id)}`, priority: 0.8 },
      { url: `${base}${routes.postComments(post.id)}`, priority: 0.5 },
    ]),
  ];
}
