"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

const CATEGORIES = [
  "Review",
  "AI Tools",
  "E-commerce",
  "Developer Tools",
  "SaaS",
  "Education",
  "Finance",
  "Other",
];

const MIN_SUBMIT_MS = 2000;
const COOLDOWN_MS = 15000;
const COOLDOWN_KEY = "wr_last_submit_ts";

function makeSlug(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `site-${Date.now()}`
  );
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function countLinks(text: string): number {
  const matches = text.match(/https?:\/\//gi);
  return matches ? matches.length : 0;
}

export default function SubmitReviewPage() {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState("Review");
  const [summary, setSummary] = useState("");
  const [pros, setPros] = useState("");
  const [cons, setCons] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const formLoadedAtRef = useRef<number>(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    formLoadedAtRef.current = Date.now();
  }, []);

  const resetForm = () => {
    setName("");
    setUrl("");
    setCategory("Review");
    setSummary("");
    setPros("");
    setCons("");
    setAuthorName("");
    setRating(5);
    setComment("");
    setHoneypot("");
    formLoadedAtRef.current = Date.now();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    // Silent drop if honeypot is filled or submitted inhumanly fast
    if (
      honeypot.trim() !== "" ||
      (formLoadedAtRef.current > 0 &&
        Date.now() - formLoadedAtRef.current < MIN_SUBMIT_MS)
    ) {
      resetForm();
      setSuccessMsg(
        "Thank you! Your review has been submitted and is pending admin approval."
      );
      return;
    }

    try {
      const lastSubmit = Number(sessionStorage.getItem(COOLDOWN_KEY) || "0");
      if (lastSubmit > 0 && Date.now() - lastSubmit < COOLDOWN_MS) {
        setErrorMsg("Please wait a few seconds before submitting another review.");
        return;
      }
    } catch {
      // Ignore storage access errors in restricted browsers
    }

    if (countLinks(comment) > 3) {
      setErrorMsg(
        "Please remove extra promotional links (maximum 3 links allowed in a review)."
      );
      return;
    }

    setLoading(true);

    try {
      const slug = makeSlug(name);
      const cleanUrl = normalizeUrl(url);

      const { data: existing, error: lookupError } = await supabase
        .from("websites")
        .select("id, slug")
        .eq("slug", slug)
        .eq("is_approved", true)
        .maybeSingle();

      if (lookupError) {
        throw new Error(lookupError.message);
      }

      let websiteId: string;
      let isNewWebsite = false;

      if (existing) {
        websiteId = existing.id;
      } else {
        isNewWebsite = true;
        websiteId = crypto.randomUUID();

        const { error: createError } = await supabase
          .from("websites")
          .insert([
            {
              id: websiteId,
              name: name.trim(),
              slug,
              url: cleanUrl,
              category,
              summary: summary.trim() || null,
              pros: pros.trim() || null,
              cons: cons.trim() || null,
              is_approved: false,
            },
          ]);

        if (createError) {
          if (createError.code === "23505") {
            throw new Error(
              "This website has already been submitted and is currently pending admin approval."
            );
          }
          throw new Error(createError.message || "Could not save website.");
        }
      }

      const { error: reviewError } = await supabase.from("reviews").insert([
        {
          website_id: websiteId,
          author_name: authorName.trim(),
          rating: Number(rating),
          comment: comment.trim(),
          is_approved: false,
        },
      ]);

      if (reviewError) {
        throw new Error(reviewError.message);
      }

      try {
        sessionStorage.setItem(COOLDOWN_KEY, String(Date.now()));
      } catch {
        // Ignore storage errors
      }

      resetForm();
      setSuccessMsg(
        isNewWebsite
          ? "Thank you! Your website and review have been submitted and are pending admin approval. They will appear live once approved."
          : "Thank you! Your review has been submitted and is pending admin approval. It will appear on the website page once approved."
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Something went wrong. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Submit a Website &amp; Review
      </h1>
      <p className="mt-1 mb-6 text-sm text-slate-600">
        Share your honest experience without signing in. All new websites and
        reviews are reviewed by our team before going live.
      </p>

      <form
        onSubmit={handleSubmit}
        className="relative space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {/* Honeypot anti-spam field (hidden from real users) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
        >
          <label htmlFor="submit-company-fax">Leave this field empty</label>
          <input
            id="submit-company-fax"
            name="company_fax"
            type="text"
            tabIndex={-1}
            autoComplete="new-password"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Website Name *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Hostinger India"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Website URL *
            </label>
            <input
              type="url"
              required
              maxLength={250}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Your Name *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="e.g. Amit Sharma"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Short Summary (optional)
          </label>
          <input
            type="text"
            maxLength={200}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="One-line overview of what this website does"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-emerald-700">
              Pros (optional, one per line)
            </label>
            <textarea
              rows={3}
              maxLength={600}
              value={pros}
              onChange={(e) => setPros(e.target.value)}
              placeholder={"Fast loading\nGood pricing"}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-rose-700">
              Cons (optional, one per line)
            </label>
            <textarea
              rows={3}
              maxLength={600}
              value={cons}
              onChange={(e) => setCons(e.target.value)}
              placeholder={"High renewal fees\nSlow chat support"}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none focus:ring-1 focus:ring-rose-500"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Rating (1–5 Stars) *
          </label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${
                  rating >= star
                    ? "border-amber-400 bg-amber-50 text-amber-600"
                    : "border-slate-200 bg-slate-50 text-slate-400"
                }`}
              >
                ★ {star}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Your Honest Review *
          </label>
          <textarea
            required
            rows={4}
            maxLength={2000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your real experience — speed, support, pricing, reliability..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            {successMsg}{" "}
            <Link href="/" className="font-semibold underline">
              Back to Home
            </Link>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {loading ? "Submitting Review..." : "Submit Review"}
        </button>

        <p className="text-center text-xs text-slate-400">
          Protected against automated spam. No sign-in required.
        </p>
      </form>
    </main>
  );
}
