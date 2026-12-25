import type { Metadata } from "next";
import Link from "next/link";
import { BLOG_POSTS } from "../../lib/blog-posts";

const SITE_URL = "https://www.websitereviews.in";

export const metadata: Metadata = {
  title: "Blog & Review Guides — websitereviews.in",
  description:
    "Practical guides on spotting fake reviews, comparing AI tools, and evaluating websites before spending time or money.",
  alternates: {
    canonical: `${SITE_URL}/blog`,
  },
};

export default function BlogPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      <section className="rounded-2xl border border-indigo-200/80 bg-white/85 p-6 shadow-sm backdrop-blur-sm sm:p-8">
        <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
          Blog
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Guides, Tips &amp; Website Insights
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
          Short, practical articles to help you judge online services, spot
          unreliable reviews, and choose better tools.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {BLOG_POSTS.map((post) => (
          <article
            key={post.slug}
            className="flex flex-col justify-between rounded-xl border border-indigo-100 bg-white/90 p-5 shadow-sm backdrop-blur-sm transition hover:border-indigo-300 hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-800">
                  {post.category}
                </span>
                <span className="text-slate-500">{post.readTime}</span>
              </div>

              <h2 className="mt-3 text-lg font-semibold leading-snug text-slate-900">
                <Link
                  href={`/blog/${post.slug}`}
                  className="hover:text-indigo-700"
                >
                  {post.title}
                </Link>
              </h2>

              <p className="mt-2 text-sm text-slate-600">{post.excerpt}</p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <span className="text-slate-400">
                {new Date(post.publishedAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
              <Link
                href={`/blog/${post.slug}`}
                className="font-semibold text-indigo-600 hover:underline"
              >
                Read article →
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-white/85 p-6 shadow-sm backdrop-blur-sm">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Have real experience with a website or AI tool?
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Share your honest review without signing up — reviewed before going
            live.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/ai-tools"
            className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-4 py-2 text-sm font-medium text-indigo-800 hover:bg-indigo-100"
          >
            Browse AI Tools
          </Link>
          <Link
            href="/submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Submit Review
          </Link>
        </div>
      </section>
    </main>
  );
}
