import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          About websitereviews.in
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          <strong>websitereviews.in</strong> is an independent, community-driven
          review platform built to help users discover trustworthy websites, web
          hosts, AI tools, e-commerce stores, and developer services — before
          signing up or paying.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">How We Rate</h2>
        <p className="mt-2 text-sm text-slate-600">
          Every website&apos;s overall rating (1.0 to 5.0 stars) is calculated
          automatically from community reviews submitted by real users:
        </p>
        <ul className="mt-3 space-y-2 text-sm text-slate-700">
          <li>
            <strong>5 Stars (Excellent):</strong> Reliable performance, fair
            pricing, and strong support.
          </li>
          <li>
            <strong>4 Stars (Good):</strong> Solid experience with minor
            limitations.
          </li>
          <li>
            <strong>3 Stars (Average):</strong> Works as described, but has
            noticeable trade-offs.
          </li>
          <li>
            <strong>2 Stars (Poor):</strong> Frequent issues or underwhelming
            value.
          </li>
          <li>
            <strong>1 Star (Very Bad):</strong> Unreliable service or serious
            trust concerns.
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Disclaimer &amp; Review Policy
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          Reviews published on websitereviews.in reflect the personal opinions
          and experiences of individual contributors, not official endorsements.
          All product names, logos, and brands are the property of their
          respective owners. We reserve the right to remove spam, fake reviews,
          or abusive content.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Contact Us</h2>
        <p className="mt-2 text-sm text-slate-700">
          Have a correction, takedown request, or partnership inquiry? Reach out
          at{" "}
          <a
            href="mailto:contact@websitereviews.in"
            className="font-medium text-blue-600 hover:underline"
          >
            contact@websitereviews.in
          </a>{" "}
          or share your feedback directly by submitting a review.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Submit / Review
          </Link>
          <Link
            href="/categories"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Explore Categories
          </Link>
        </div>
      </section>
    </main>
  );
}
