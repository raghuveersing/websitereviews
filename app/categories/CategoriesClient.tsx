"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type CategoryWebsite = {
  id: string;
  name: string;
  slug: string;
  url: string;
  category: string;
  summary: string | null;
  avg_rating: number;
  review_count: number;
};

const DEFAULT_CATEGORIES = [
  "Review",
  "AI Tools",
  "E-commerce",
  "Developer Tools",
  "SaaS",
  "Education",
  "Finance",
  "Other",
];

export default function CategoriesClient({
  websites,
}: {
  websites: CategoryWebsite[];
}) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const site of websites) {
      counts.set(site.category, (counts.get(site.category) ?? 0) + 1);
    }
    return counts;
  }, [websites]);

  const categories = useMemo(() => {
    const orderedNonEmpty = Array.from(
      new Set([...DEFAULT_CATEGORIES, ...Array.from(categoryCounts.keys())])
    ).filter((cat) => (categoryCounts.get(cat) ?? 0) > 0);
    return ["All", ...orderedNonEmpty];
  }, [categoryCounts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return websites.filter((site) => {
      const matchesCat =
        selectedCategory === "All" || site.category === selectedCategory;
      const matchesSearch =
        !q ||
        site.name.toLowerCase().includes(q) ||
        site.category.toLowerCase().includes(q) ||
        (site.summary ?? "").toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [websites, selectedCategory, search]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search websites by name, category, or keyword..."
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />

        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((cat) => {
            const count =
              cat === "All" ? websites.length : (categoryCounts.get(cat) ?? 0);
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-800">
            No websites match your search yet.
          </p>
          <Link
            href="/submit"
            className="mt-3 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Submit a Website
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((site) => (
            <div
              key={site.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {site.category}
                    </span>
                    <h3 className="mt-2 text-lg font-semibold text-slate-900">
                      <Link
                        href={`/website/${site.slug}`}
                        className="hover:text-blue-700"
                      >
                        {site.name}
                      </Link>
                    </h3>
                    <p className="truncate text-xs text-slate-500">{site.url}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-base font-bold text-amber-600">
                      ★ {Number(site.avg_rating).toFixed(1)}
                    </div>
                    <div className="text-xs text-slate-500">
                      {site.review_count}{" "}
                      {site.review_count === 1 ? "review" : "reviews"}
                    </div>
                  </div>
                </div>
                {site.summary && (
                  <p className="mt-3 text-sm text-slate-600">{site.summary}</p>
                )}
              </div>

              <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3 text-sm">
                <Link
                  href={`/website/${site.slug}`}
                  className="font-medium text-blue-600 hover:underline"
                >
                  Read Reviews
                </Link>
                <a
                  href={site.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-500 hover:underline"
                >
                  Visit Site ↗
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
