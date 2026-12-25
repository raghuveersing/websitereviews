import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { supabase } from "../../lib/supabase";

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

const SITE_URL = "https://www.websitereviews.in";

export const metadata: Metadata = {
  title: "AI Tools Reviews & Ratings — websitereviews.in",
  description:
    "Discover honest community reviews, ratings, and pros & cons for AI writing, coding, image, video, and productivity tools.",
  alternates: {
    canonical: `${SITE_URL}/ai-tools`,
  },
};

const AI_TOOL_GROUPS = [
  {
    title: "Writing & Content AI",
    desc: "Assistants for drafting articles, summaries, emails, and editing workflows.",
  },
  {
    title: "Image & Video Generation",
    desc: "Creative studios for design visuals, thumbnails, voiceovers, and short videos.",
  },
  {
    title: "Coding & Developer AI",
    desc: "Code editors, debugging helpers, API platforms, and deployment assistants.",
  },
  {
    title: "Productivity & Automation",
    desc: "Research assistants, meeting note takers, and no-code workflow builders.",
  },
];

async function AiToolsList() {
  let websites: WebsiteRow[] = [];
  let errorMessage: string | null = null;

  try {
    const { data, error } = await supabase
      .from("websites")
      .select("id, name, slug, url, category, summary, avg_rating, review_count")
      .eq("is_approved", true)
      .eq("category", "AI Tools")
      .order("avg_rating", { ascending: false });

    if (error) {
      errorMessage = `Unable to load AI tools: ${error.message}`;
    } else {
      websites = (data as WebsiteRow[] | null) ?? [];
    }
  } catch {
    errorMessage = "Could not reach Supabase right now. Please try again shortly.";
  }

  if (errorMessage) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        {errorMessage}
      </div>
    );
  }

  if (websites.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/90 p-8 text-center shadow-sm backdrop-blur-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          No AI Tools Approved Yet
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
          Share your honest experience with any AI platform — select the{" "}
          <strong>AI Tools</strong> category on the submit form, and it will
          appear here right after approval.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Submit an AI Tool
          </Link>
          <Link
            href="/blog/how-to-evaluate-ai-tools"
            className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-4 py-2 text-sm font-medium text-indigo-800 hover:bg-indigo-100"
          >
            Read AI Tool Guide →
          </Link>
        </div>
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
                <span className="inline-block rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-800">
                  {site.category}
                </span>
                <h2 className="mt-2 text-lg font-semibold text-slate-900">
                  <Link
                    href={`/website/${site.slug}`}
                    className="hover:text-indigo-700"
                  >
                    {site.name}
                  </Link>
                </h2>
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

export default function AiToolsPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      <section className="rounded-2xl border border-indigo-200/80 bg-white/85 p-6 shadow-sm backdrop-blur-sm sm:p-8">
        <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
          Directory
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          AI Tools Reviews &amp; Ratings
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
          Compare community-reviewed AI platforms across writing, media creation,
          coding, and productivity before choosing a paid plan.
        </p>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Reviewed AI Tools
          </h2>
          <Link
            href="/submit"
            className="text-sm font-medium text-indigo-700 hover:underline"
          >
            + Submit AI tool
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="rounded-lg border border-indigo-100 bg-white/85 p-6 text-sm text-slate-500">
              Loading AI tools...
            </div>
          }
        >
          <AiToolsList />
        </Suspense>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          What AI Tools You Can Review
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {AI_TOOL_GROUPS.map((group) => (
            <div
              key={group.title}
              className="rounded-xl border border-indigo-100 bg-white/85 p-5 shadow-sm backdrop-blur-sm"
            >
              <h3 className="text-base font-semibold text-slate-900">
                {group.title}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">{group.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
