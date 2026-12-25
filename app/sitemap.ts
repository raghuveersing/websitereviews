import type { MetadataRoute } from "next";
import { supabase } from "../lib/supabase";

const SITE_URL = "https://www.websitereviews.in";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${SITE_URL}/categories`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/ai-tools`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/blog`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/submit`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/about`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/contact`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/privacy-policy`,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/terms`,
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ];

  let blogPages: MetadataRoute.Sitemap = [];
  let websitePages: MetadataRoute.Sitemap = [];

  try {
    const { data, error } = await supabase
      .from("blog_posts")
      .select("slug, published_at")
      .eq("is_published", true)
      .order("published_at", { ascending: false });

    if (!error && data) {
      blogPages = data.map((post) => ({
        url: `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`,
        lastModified: post.published_at ? new Date(post.published_at) : undefined,
        changeFrequency: "monthly",
        priority: 0.7,
      }));
    }
  } catch {
    // Fallback if Supabase blog_posts lookup fails
  }

  try {
    const { data, error } = await supabase
      .from("websites")
      .select("slug, created_at")
      .eq("is_approved", true)
      .order("created_at", { ascending: false });

    if (!error && data) {
      websitePages = data.map((site) => ({
        url: `${SITE_URL}/website/${encodeURIComponent(site.slug)}`,
        lastModified: site.created_at ? new Date(site.created_at) : undefined,
        changeFrequency: "weekly",
        priority: 0.8,
      }));
    }
  } catch {
    // Fallback if Supabase websites lookup fails
  }

  return [...staticPages, ...blogPages, ...websitePages];
}
