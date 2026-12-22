"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";

const MIN_SUBMIT_MS = 2000;
const COOLDOWN_MS = 15000;
const COOLDOWN_KEY = "wr_last_review_ts";

function countLinks(text: string): number {
  const matches = text.match(/https?:\/\//gi);
  return matches ? matches.length : 0;
}

export default function ReviewForm({ websiteId }: { websiteId: string }) {
  const router = useRouter();
  const [authorName, setAuthorName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const formLoadedAtRef = useRef<number>(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    formLoadedAtRef.current = Date.now();
  }, []);

  const resetFields = () => {
    setAuthorName("");
    setRating(5);
    setComment("");
    setHoneypot("");
    formLoadedAtRef.current = Date.now();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage(null);

    // Silent drop if honeypot is filled or submitted inhumanly fast
    if (
      honeypot.trim() !== "" ||
      (formLoadedAtRef.current > 0 &&
        Date.now() - formLoadedAtRef.current < MIN_SUBMIT_MS)
    ) {
      resetFields();
      setMessage({
        type: "ok",
        text: "Thanks! Your review has been submitted and is pending admin approval.",
      });
      return;
    }

    try {
      const lastSubmit = Number(sessionStorage.getItem(COOLDOWN_KEY) || "0");
      if (lastSubmit > 0 && Date.now() - lastSubmit < COOLDOWN_MS) {
        setMessage({
          type: "err",
          text: "Please wait a few seconds before posting another review.",
        });
        return;
      }
    } catch {
      // Ignore storage errors
    }

    if (countLinks(comment) > 3) {
      setMessage({
        type: "err",
        text: "Please remove extra promotional links (maximum 3 links allowed).",
      });
      return;
    }

    setLoading(true);

    const { error } = await supabase.from("reviews").insert([
      {
        website_id: websiteId,
        author_name: authorName.trim(),
        rating: Number(rating),
        comment: comment.trim(),
        is_approved: false,
      },
    ]);

    setLoading(false);

    if (error) {
      setMessage({ type: "err", text: error.message });
      return;
    }

    try {
      sessionStorage.setItem(COOLDOWN_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }

    resetFields();
    setMessage({
      type: "ok",
      text: "Thanks! Your review has been submitted and is pending admin approval. It will appear on the site once approved.",
    });
    router.refresh();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="relative space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      {/* Honeypot anti-spam field (hidden from real users) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
      >
        <label htmlFor="review-company-fax">Leave this field empty</label>
        <input
          id="review-company-fax"
          name="company_fax"
          type="text"
          tabIndex={-1}
          autoComplete="new-password"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div>
        <h3 className="text-base font-semibold text-slate-900">Write a Review</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          All new reviews are moderated before appearing publicly.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Your Name *
          </label>
          <input
            type="text"
            required
            maxLength={100}
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="Your name"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Rating *
          </label>
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value={5}>5 ★★★★★ — Excellent</option>
            <option value={4}>4 ★★★★ — Good</option>
            <option value={3}>3 ★★★ — Average</option>
            <option value={2}>2 ★★ — Poor</option>
            <option value={1}>1 ★ — Very Bad</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-slate-700">
          Your Review *
        </label>
        <textarea
          required
          rows={3}
          maxLength={2000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="What did you like or dislike?"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {message && (
        <p
          className={`text-sm ${
            message.type === "err" ? "text-rose-600" : "text-emerald-700"
          }`}
        >
          {message.text}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
      >
        {loading ? "Posting..." : "Post Review"}
      </button>
    </form>
  );
}
