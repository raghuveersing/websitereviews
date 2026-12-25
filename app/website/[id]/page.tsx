import type { Metadata } from "next";
import Link from "next/link";
import { cache, Suspense } from "react";
import { supabase } from "../../../lib/supabase";
import ReviewForm from "./ReviewForm";

type WebsiteDetailRow = {
  id: string;
  name: string;
  slug: string;
  url: string;
  category: string;
  summary: string | null;
  pros: string | null;
  cons: string | null;
  avg_rating: number;
  review_count: number;
};

type ReviewRow = {
  id: string;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
};

type PageProps = {
  params: Promise<{ id: string }>;
};

const SITE_URL = "https://www.websitereviews.in";
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function splitLines(text: string | null): string[] {
  if (!text) return [];
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

// React cache() ensures generateMetadata and WebsiteDetailContent share one Supabase lookup
const getApprovedWebsite = cache(
  async (
    id: string
  ): Promise<{
    website: WebsiteDetailRow | null;
    errorMessage: string | null;
  }> => {
    try {
      const baseQuery = supabase
        .from("websites")
        .select(
          "id, name, slug, url, category, summary, pros, cons, avg_rating, review_count"
        )
        .eq("is_approved", true);

      const { data, error } = await (
        UUID_REGEX.test(id) ? baseQuery.eq("id", id) : baseQuery.eq("slug", id)
      ).maybeSingle();

      if (error) {
        return { website: null, errorMessage: error.message };
      }

      return {
        website: (data as WebsiteDetailRow | null) ?? null,
        errorMessage: null,
      };
    } catch {
      return {
        website: null,
        errorMessage:
          "Could not reach Supabase right now. Please try again shortly.",
      };
    }
  }
);

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const { website, errorMessage } = await getApprovedWebsite(id);

  // Temporary DB error: return safe fallback without noindex so valid pages stay indexed
  if (errorMessage) {
    return {
      title: "Website Review — websitereviews.in",
      description:
        "Read honest website reviews, ratings, and pros & cons on websitereviews.in.",
    };
  }

  if (!website) {
    return {
      title: "Website Not Found — websitereviews.in",
      description:
        "This website listing could not be found or is pending approval.",
      robots: { index: false, follow: false },
    };
  }

  const ratingText = Number(website.avg_rating).toFixed(1);
  const reviewLabel = website.review_count === 1 ? "review" : "reviews";
  const title = `${website.name} Review & Rating (${ratingText}/5) — websitereviews.in`;

  const rawDescription = website.summary
    ? `${website.summary} Rated ${ratingText}/5 from ${website.review_count} ${reviewLabel} on websitereviews.in.`
    : `Read honest ${website.name} reviews (${ratingText}/5 from ${website.review_count} ${reviewLabel}), pros & cons, and real user experiences in ${website.category} on websitereviews.in.`;

  const description =
    rawDescription.length > 160
      ? `${rawDescription.slice(0, 157).trimEnd()}...`
      : rawDescription;

  const canonicalUrl = `${SITE_URL}/website/${encodeURIComponent(website.slug)}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "websitereviews.in",
      type: "article",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

async function WebsiteDetailContent({ params }: PageProps) {
  const { id } = await params;
  const { website, errorMessage } = await getApprovedWebsite(id);

  if (errorMessage) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Unable to load website details: {errorMessage}
      </div>
    );
  }

  if (!website) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-slate-900">Website Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          We couldn&apos;t find a listing matching &quot;{id}&quot;.
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <Link
            href="/"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Back Home
          </Link>
          <Link
            href="/submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Submit This Website
          </Link>
        </div>
      </div>
    );
  }

  const prosList = splitLines(website.pros);
  const consList = splitLines(website.cons);

  const { data: reviewsData } = await supabase
    .from("reviews")
    .select("id, author_name, rating, comment, created_at")
    .eq("website_id", website.id)
    .eq("is_approved", true)
    .order("created_at", { ascending: false });

  const reviews = (reviewsData as ReviewRow[] | null) ?? [];

  return (
    <div className="space-y-6">
      <div className="text-xs text-slate-500">
        <Link href="/" className="hover:underline">
          Home
        </Link>{" "}
        /{" "}
        <Link href="/categories" className="hover:underline">
          {website.category}
        </Link>{" "}
        / <span className="text-slate-800">{website.name}</span>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {website.category}
            </span>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              {website.name}
            </h1>
            <a
              href={website.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-sm text-blue-600 hover:underline"
            >
              {website.url} ↗
            </a>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-center">
            <div className="text-2xl font-bold text-amber-600">
              ★ {Number(website.avg_rating).toFixed(1)}
            </div>
            <div className="text-xs font-medium text-amber-900">
              {website.review_count}{" "}
              {website.review_count === 1 ? "review" : "reviews"}
            </div>
          </div>
        </div>

        {website.summary && (
          <p className="mt-4 text-sm text-slate-700 sm:text-base">
            {website.summary}
          </p>
        )}
      </section>

      {(prosList.length > 0 || consList.length > 0) && (
        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-emerald-800">
              Pros
            </h2>
            {prosList.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">No pros listed yet.</p>
            ) : (
              <ul className="mt-3 space-y-1.5 text-sm text-slate-800">
                {prosList.map((item) => (
                  <li key={item}>✓ {item}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-rose-800">
              Cons
            </h2>
            {consList.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">No cons listed yet.</p>
            ) : (
              <ul className="mt-3 space-y-1.5 text-sm text-slate-800">
                {consList.map((item) => (
                  <li key={item}>✕ {item}</li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          User Reviews ({reviews.length})
        </h2>

        {reviews.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
            No user reviews yet. Be the first to review {website.name} below.
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-slate-900">
                    {rev.author_name}
                  </div>
                  <div className="text-sm font-semibold text-amber-600">
                    {"★".repeat(Math.max(1, Math.min(5, rev.rating)))} ({rev.rating}/5)
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-700">{rev.comment}</p>
                <p className="mt-2 text-xs text-slate-400">
                  {new Date(rev.created_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <ReviewForm websiteId={website.id} />
    </div>
  );
}

export default function WebsiteDetailPage({ params }: PageProps) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Suspense
        fallback={
          <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
            Loading website details...
          </div>
        }
      >
        <WebsiteDetailContent params={params} />
      </Suspense>
    </main>
  );
}
