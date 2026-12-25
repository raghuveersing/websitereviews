import Link from "next/link";
import { cache, Suspense } from "react";
import { supabase } from "../lib/supabase";

type WebsiteRow = {
  id: string;
  name: string;
  slug: string;
  url: string;
  category: string;
  summary: string | null;
  avg_rating: number;
  review_count: number;
};

const PREFERRED_CATEGORIES = [
  "Review",
  "AI Tools",
  "E-commerce",
  "Developer Tools",
  "SaaS",
  "Education",
  "Finance",
  "Other",
];

// React cache() ensures QuickCategoryPills and WebsiteList share one Supabase call per request
const getApprovedWebsites = cache(
  async (): Promise<{
    websites: WebsiteRow[];
    errorMessage: string | null;
  }> => {
    try {
      const { data, error } = await supabase
        .from("websites")
        .select("id, name, slug, url, category, summary, avg_rating, review_count")
        .eq("is_approved", true)
        .order("avg_rating", { ascending: false });

      if (error) {
        return {
          websites: [],
          errorMessage: `Unable to load websites: ${error.message}`,
        };
      }

      return {
        websites: (data as WebsiteRow[] | null) ?? [],
        errorMessage: null,
      };
    } catch {
      return {
        websites: [],
        errorMessage: "Could not reach Supabase right now. Please try again shortly.",
      };
    }
  }
);

async function QuickCategoryPills() {
  const { websites } = await getApprovedWebsites();

  const counts = new Map<string, number>();
  for (const site of websites) {
    counts.set(site.category, (counts.get(site.category) ?? 0) + 1);
  }

  // Show only categories with at least 1 approved website (max 6 quick pills)
  const activeCategories = Array.from(
    new Set([...PREFERRED_CATEGORIES, ...Array.from(counts.keys())])
  )
    .filter((cat) => (counts.get(cat) ?? 0) > 0)
    .slice(0, 6);

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2">
      {activeCategories.map((cat) => (
        <Link
          key={cat}
          href="/categories"
          className="rounded-full border border-indigo-200/80 bg-indigo-50/70 px-3 py-1 text-xs font-medium text-indigo-900 hover:bg-indigo-100"
        >
          {cat}
        </Link>
      ))}
      <Link
        href="/categories"
        className="px-2 py-1 text-xs font-semibold text-indigo-700 hover:underline"
      >
        View all categories →
      </Link>
    </div>
  );
}

async function WebsiteList() {
  const { websites, errorMessage } = await getApprovedWebsites();

  if (errorMessage) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        {errorMessage}
      </div>
    );
  }

  if (websites.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white/90 p-8 text-center">
        <p className="text-base font-medium text-slate-800">
          No websites reviewed yet.
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Be the first to share an honest website review and rating.
        </p>
        <Link
          href="/submit"
          className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Submit First Review
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {websites.map((site) => (
        <div
          key={site.id}
          className="flex flex-col justify-between rounded-xl border border-indigo-100 bg-white/90 p-5 shadow-sm backdrop-blur-sm transition hover:border-indigo-300 hover:shadow-md"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  href="/categories"
                  className="inline-block rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-800 hover:bg-indigo-100"
                >
                  {site.category}
                </Link>
                <h3 className="mt-2 text-lg font-semibold text-slate-900">
                  <Link
                    href={`/website/${site.slug}`}
                    className="hover:text-indigo-700"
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
              className="font-medium text-indigo-600 hover:underline"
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
  );
}

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link
        href="/submit"
        aria-label="No sign-up or login required to write a review - FREE Backlink. Submit a review."
        className="animate-bg-roll mb-6 block cursor-pointer overflow-hidden rounded-xl border border-indigo-400/40 py-3 text-sm font-medium text-white shadow-md transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
      >
        <div className="animate-marquee">
          <span className="shrink-0 whitespace-nowrap pr-12">
            ✦ No sign-up or login required to write a review. -{" "}
            <strong className="rounded-full bg-amber-300 px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-slate-950 shadow-sm">
              FREE Backlink
            </strong>
          </span>
          <span className="shrink-0 whitespace-nowrap pr-12" aria-hidden="true">
            ✦ No sign-up or login required to write a review. -{" "}
            <strong className="rounded-full bg-amber-300 px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-slate-950 shadow-sm">
              FREE Backlink
            </strong>
          </span>
          <span className="shrink-0 whitespace-nowrap pr-12" aria-hidden="true">
            ✦ No sign-up or login required to write a review. -{" "}
            <strong className="rounded-full bg-amber-300 px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-slate-950 shadow-sm">
              FREE Backlink
            </strong>
          </span>
          <span className="shrink-0 whitespace-nowrap pr-12" aria-hidden="true">
            ✦ No sign-up or login required to write a review. -{" "}
            <strong className="rounded-full bg-amber-300 px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-slate-950 shadow-sm">
              FREE Backlink
            </strong>
          </span>
        </div>
      </Link>

      <section className="mb-8 rounded-2xl border border-indigo-200/80 bg-white/85 p-6 shadow-sm backdrop-blur-sm sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Honest reviews for websites &amp; online services
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
          Compare real ratings, pros &amp; cons, and community experiences before
          you spend time or money on any platform.
        </p>

        <Suspense
          fallback={
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Link
                href="/categories"
                className="px-2 py-1 text-xs font-medium text-indigo-700 hover:underline"
              >
                View all categories →
              </Link>
            </div>
          }
        >
          <QuickCategoryPills />
        </Suspense>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Top Rated Websites
          </h2>
          <Link
            href="/submit"
            className="text-sm font-medium text-indigo-700 hover:underline"
          >
            + Add a review
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="rounded-lg border border-indigo-100 bg-white/85 p-6 text-sm text-slate-500">
              Loading websites...
            </div>
          }
        >
          <WebsiteList />
        </Suspense>
      </section>
    </main>
  );
}
