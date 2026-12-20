import Link from "next/link";
import { Suspense } from "react";
import { supabase } from '../lib/supabase';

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

const FALLBACK_WEBSITES: WebsiteRow[] = [
  {
    id: "fallback-1",
    name: "Hostinger India",
    slug: "hostinger-india",
    url: "https://www.hostinger.in",
    category: "Hosting",
    summary: "Budget web hosting and domain services in India.",
    avg_rating: 4.6,
    review_count: 1,
  },
  {
    id: "fallback-2",
    name: "Supabase",
    slug: "supabase",
    url: "https://supabase.com",
    category: "Developer Tools",
    summary: "Open-source Postgres database, auth, and APIs.",
    avg_rating: 4.8,
    review_count: 1,
  },
];

async function WebsiteList() {
  let websites: WebsiteRow[] = [];
  let connectionNote: string | null = null;

  try {
    const { data, error } = await supabase
      .from("websites")
      .select("id, name, slug, url, category, summary, avg_rating, review_count")
      .order("avg_rating", { ascending: false });

    if (error) {
      connectionNote = `Supabase query error: ${error.message}`;
      websites = FALLBACK_WEBSITES;
    } else {
      websites = (data as WebsiteRow[] | null) ?? [];
    }
  } catch {
    connectionNote =
      "Live Supabase DNS could not be resolved on this network; showing local preview cards.";
    websites = FALLBACK_WEBSITES;
  }

  return (
    <>
      {connectionNote && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          {connectionNote}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {websites.map((site) => (
          <div
            key={site.id}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                  {site.category}
                </span>
                <h3 className="mt-2 text-lg font-semibold">{site.name}</h3>
                <p className="text-xs text-slate-500">{site.url}</p>
              </div>
              <div className="text-right">
                <div className="text-base font-bold text-amber-600">
                  ? {Number(site.avg_rating).toFixed(1)}
                </div>
                <div className="text-xs text-slate-500">
                  {site.review_count} reviews
                </div>
              </div>
            </div>

            {site.summary && (
              <p className="mt-3 text-sm text-slate-600">{site.summary}</p>
            )}

            <div className="mt-4 flex items-center gap-4 text-sm">
              <Link
                href={`/reviews/${site.slug}`}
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
                Visit Site ?
              </a>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight">websitereviews.in</h1>
            <p className="text-xs text-slate-500">Honest website & service reviews</p>
          </div>
          <Link
            href="/submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Submit / Review
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-8">
        <h2 className="mb-4 text-lg font-semibold">Top Rated Websites</h2>

        <Suspense
          fallback={
            <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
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
