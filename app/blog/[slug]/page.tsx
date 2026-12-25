import type { Metadata } from "next";
import Link from "next/link";
import { cache, Suspense } from "react";
import {
  formatBlogDate,
  parseBlogContent,
  safeImageUrl,
  type BlogPostRow,
} from "../../../lib/blog-posts";
import { supabase } from "../../../lib/supabase";

type PageProps = {
  params: Promise<{ slug: string }>;
};

const SITE_URL = "https://www.websitereviews.in";

const getPublishedBlogPost = cache(
  async (
    slug: string
  ): Promise<{
    post: BlogPostRow | null;
    errorMessage: string | null;
  }> => {
    try {
      const { data, error } = await supabase
        .from("blog_posts")
        .select(
          "id, slug, title, excerpt, category, published_at, read_time, content, cover_image_url, is_published, created_at"
        )
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle();

      if (error) {
        return { post: null, errorMessage: error.message };
      }

      return {
        post: (data as BlogPostRow | null) ?? null,
        errorMessage: null,
      };
    } catch {
      return {
        post: null,
        errorMessage:
          "Could not reach Supabase right now. Please try again shortly.",
      };
    }
  }
);

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { post, errorMessage } = await getPublishedBlogPost(slug);

  if (errorMessage) {
    return {
      title: "Blog Article - websitereviews.in",
      description: "Read guides and website insights on websitereviews.in.",
    };
  }

  if (!post) {
    return {
      title: "Article Not Found - websitereviews.in",
      description: "The requested blog article could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const canonicalUrl = `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`;
  const ogImage = safeImageUrl(post.cover_image_url);

  return {
    title: `${post.title} - websitereviews.in`,
    description: post.excerpt,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      url: canonicalUrl,
      siteName: "websitereviews.in",
      type: "article",
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
  };
}

async function BlogPostContent({ params }: PageProps) {
  const { slug } = await params;
  const { post, errorMessage } = await getPublishedBlogPost(slug);

  if (errorMessage) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Unable to load article: {errorMessage}
      </div>
    );
  }

  if (!post) {
    return (
      <div className="rounded-xl border border-indigo-100 bg-white/90 p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Article Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          We couldn&apos;t find a blog post matching &quot;{slug}&quot;.
        </p>
        <Link
          href="/blog"
          className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Back to Blog
        </Link>
      </div>
    );
  }

  const sections = parseBlogContent(post.content);
  const coverUrl = safeImageUrl(post.cover_image_url);

  return (
    <article className="space-y-6">
      <div className="text-xs text-slate-500">
        <Link href="/" className="hover:underline">
          Home
        </Link>{" "}
        /{" "}
        <Link href="/blog" className="hover:underline">
          Blog
        </Link>{" "}
        / <span className="text-slate-800">{post.title}</span>
      </div>

      <header className="rounded-2xl border border-indigo-200/80 bg-white/90 p-6 shadow-sm backdrop-blur-sm sm:p-8">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="rounded bg-indigo-50 px-2.5 py-0.5 font-medium text-indigo-800">
            {post.category}
          </span>
          <span className="text-slate-500">{post.read_time}</span>
          <span className="text-slate-400">
            {formatBlogDate(post.published_at)}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {post.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
          {post.excerpt}
        </p>
        {coverUrl && (
          <img
            src={coverUrl}
            alt={post.title}
            className="mt-5 aspect-video w-full rounded-xl border border-indigo-100 object-cover"
          />
        )}
      </header>

      <div className="space-y-6 rounded-2xl border border-indigo-100 bg-white/90 p-6 shadow-sm backdrop-blur-sm sm:p-8">
        {sections.map((section, sIdx) => (
          <section key={sIdx} className="space-y-2.5">
            {section.heading && (
              <h2 className="text-lg font-semibold text-slate-900">
                {section.heading}
              </h2>
            )}
            {section.paragraphs.map((text, pIdx) => (
              <p
                key={pIdx}
                className="text-sm leading-relaxed text-slate-700 sm:text-base"
              >
                {text}
              </p>
            ))}
          </section>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-white/85 p-5 shadow-sm">
        <Link
          href="/blog"
          className="text-sm font-medium text-indigo-700 hover:underline"
        >
          ← Back to all articles
        </Link>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/ai-tools"
            className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-1.5 text-sm font-medium text-indigo-800 hover:bg-indigo-100"
          >
            AI Tools
          </Link>
          <Link
            href="/submit"
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
          >
            Submit Review
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function BlogPostPage({ params }: PageProps) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Suspense
        fallback={
          <div className="rounded-lg border border-indigo-100 bg-white/85 p-6 text-sm text-slate-500">
            Loading article...
          </div>
        }
      >
        <BlogPostContent params={params} />
      </Suspense>
    </main>
  );
}
