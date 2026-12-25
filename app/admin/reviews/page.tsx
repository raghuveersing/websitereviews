"use client";

import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../../../lib/supabase";

type ModerationStatus = "pending" | "approved" | "rejected";
type SectionTab = "websites" | "reviews";

type WebsiteModerationRow = {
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
  is_approved: boolean;
  is_rejected: boolean;
  created_at: string;
};

type ReviewModerationRow = {
  id: string;
  website_id: string;
  author_name: string;
  rating: number;
  comment: string;
  is_approved: boolean;
  is_rejected: boolean;
  created_at: string;
};

function getItemStatus(row: {
  is_approved: boolean;
  is_rejected?: boolean | null;
}): ModerationStatus {
  if (row.is_approved) return "approved";
  if (row.is_rejected) return "rejected";
  return "pending";
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function notifyNavRefresh() {
  window.dispatchEvent(new Event("admin-moderation-updated"));
}

export default function AdminReviewsPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Moderation data & filters
  const [websites, setWebsites] = useState<WebsiteModerationRow[]>([]);
  const [reviews, setReviews] = useState<ReviewModerationRow[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [sectionTab, setSectionTab] = useState<SectionTab>("websites");
  const [statusTab, setStatusTab] = useState<ModerationStatus>("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoadingData(true);
    const [sitesRes, revsRes] = await Promise.all([
      supabase
        .from("websites")
        .select(
          "id, name, slug, url, category, summary, pros, cons, avg_rating, review_count, is_approved, is_rejected, created_at"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("reviews")
        .select(
          "id, website_id, author_name, rating, comment, is_approved, is_rejected, created_at"
        )
        .order("created_at", { ascending: false }),
    ]);

    setLoadingData(false);

    if (sitesRes.error) {
      setStatusMsg({
        type: "err",
        text: `Unable to load websites: ${sitesRes.error.message}`,
      });
      return;
    }
    if (revsRes.error) {
      setStatusMsg({
        type: "err",
        text: `Unable to load reviews: ${revsRes.error.message}`,
      });
      return;
    }

    setWebsites((sitesRes.data as WebsiteModerationRow[] | null) ?? []);
    setReviews((revsRes.data as ReviewModerationRow[] | null) ?? []);
    notifyNavRefresh();
  }, []);

  const verifyAdminAndLoad = useCallback(
    async (activeSession: Session | null) => {
      setSession(activeSession);
      if (!activeSession) {
        setIsAdmin(false);
        setWebsites([]);
        setReviews([]);
        return;
      }

      setCheckingAdmin(true);
      const { data, error } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", activeSession.user.id)
        .maybeSingle();
      setCheckingAdmin(false);

      if (error || !data) {
        setIsAdmin(false);
        setWebsites([]);
        setReviews([]);
        return;
      }

      setIsAdmin(true);
      await loadData();
    },
    [loadData]
  );

  useEffect(() => {
    let mounted = true;

    async function init() {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      await verifyAdminAndLoad(data.session);
      if (mounted) {
        setAuthChecked(true);
      }
    }

    void init();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!mounted) return;
        void verifyAdminAndLoad(nextSession);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [verifyAdminAndLoad]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setAuthLoading(false);
    if (error) {
      setAuthError(error.message);
      return;
    }
    setPassword("");
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setStatusMsg(null);
  };

  const updateWebsiteStatus = async (
    site: WebsiteModerationRow,
    target: ModerationStatus
  ) => {
    setBusyId(site.id);
    setStatusMsg(null);
    setConfirmDeleteKey(null);

    const payload =
      target === "approved"
        ? { is_approved: true, is_rejected: false }
        : target === "rejected"
          ? { is_approved: false, is_rejected: true }
          : { is_approved: false, is_rejected: false };

    const { error } = await supabase
      .from("websites")
      .update(payload)
      .eq("id", site.id);

    setBusyId(null);
    if (error) {
      setStatusMsg({ type: "err", text: error.message });
      return;
    }

    const label =
      target === "approved"
        ? "approved and live"
        : target === "rejected"
          ? "moved to Rejected"
          : "hidden (moved to Pending)";
    setStatusMsg({ type: "ok", text: `"${site.name}" ${label}.` });
    await loadData();
  };

  const deleteWebsite = async (site: WebsiteModerationRow) => {
    setBusyId(site.id);
    setStatusMsg(null);

    const { error } = await supabase.from("websites").delete().eq("id", site.id);
    setBusyId(null);
    setConfirmDeleteKey(null);

    if (error) {
      if (error.code === "23503") {
        setStatusMsg({
          type: "err",
          text: `Delete reviews for "${site.name}" first before deleting the website.`,
        });
      } else {
        setStatusMsg({ type: "err", text: error.message });
      }
      return;
    }

    setStatusMsg({ type: "ok", text: `Website "${site.name}" deleted.` });
    await loadData();
  };

  const updateReviewStatus = async (
    rev: ReviewModerationRow,
    target: ModerationStatus
  ) => {
    setBusyId(rev.id);
    setStatusMsg(null);
    setConfirmDeleteKey(null);

    const payload =
      target === "approved"
        ? { is_approved: true, is_rejected: false }
        : target === "rejected"
          ? { is_approved: false, is_rejected: true }
          : { is_approved: false, is_rejected: false };

    const { error } = await supabase
      .from("reviews")
      .update(payload)
      .eq("id", rev.id);

    setBusyId(null);
    if (error) {
      setStatusMsg({ type: "err", text: error.message });
      return;
    }

    const label =
      target === "approved"
        ? "approved (rating recalculated)"
        : target === "rejected"
          ? "moved to Rejected (rating recalculated)"
          : "hidden (moved to Pending)";
    setStatusMsg({
      type: "ok",
      text: `Review by "${rev.author_name}" ${label}.`,
    });
    await loadData();
  };

  const deleteReview = async (rev: ReviewModerationRow) => {
    setBusyId(rev.id);
    setStatusMsg(null);

    const { error } = await supabase.from("reviews").delete().eq("id", rev.id);
    setBusyId(null);
    setConfirmDeleteKey(null);

    if (error) {
      setStatusMsg({ type: "err", text: error.message });
      return;
    }

    setStatusMsg({
      type: "ok",
      text: `Review by "${rev.author_name}" deleted.`,
    });
    await loadData();
  };

  const websiteMap = useMemo(() => {
    const map = new Map<string, WebsiteModerationRow>();
    for (const site of websites) {
      map.set(site.id, site);
    }
    return map;
  }, [websites]);

  const websiteCounts = useMemo(() => {
    const counts = { pending: 0, approved: 0, rejected: 0 };
    for (const site of websites) {
      counts[getItemStatus(site)] += 1;
    }
    return counts;
  }, [websites]);

  const reviewCounts = useMemo(() => {
    const counts = { pending: 0, approved: 0, rejected: 0 };
    for (const rev of reviews) {
      counts[getItemStatus(rev)] += 1;
    }
    return counts;
  }, [reviews]);

  const activeCounts = sectionTab === "websites" ? websiteCounts : reviewCounts;
  const q = searchQuery.trim().toLowerCase();

  const filteredWebsites = useMemo(() => {
    return websites.filter((site) => {
      if (getItemStatus(site) !== statusTab) return false;
      if (!q) return true;
      return (
        site.name.toLowerCase().includes(q) ||
        site.slug.toLowerCase().includes(q) ||
        site.url.toLowerCase().includes(q) ||
        site.category.toLowerCase().includes(q) ||
        (site.summary ?? "").toLowerCase().includes(q)
      );
    });
  }, [websites, statusTab, q]);

  const filteredReviews = useMemo(() => {
    return reviews.filter((rev) => {
      if (getItemStatus(rev) !== statusTab) return false;
      if (!q) return true;
      const parentName = websiteMap.get(rev.website_id)?.name ?? "";
      return (
        rev.author_name.toLowerCase().includes(q) ||
        rev.comment.toLowerCase().includes(q) ||
        parentName.toLowerCase().includes(q)
      );
    });
  }, [reviews, statusTab, q, websiteMap]);

  if (!authChecked || checkingAdmin) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <div className="rounded-xl border border-indigo-100 bg-white/90 p-6 text-sm text-slate-600 shadow-sm">
          Checking admin session...
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <section className="rounded-2xl border border-indigo-200/80 bg-white/90 p-6 shadow-sm backdrop-blur-sm sm:p-8">
          <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
            Admin Only
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            Reviews Admin Login
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in with your Supabase Auth admin account to approve, hide,
            reject, or delete websites and reviews.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {authError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {authLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            <Link href="/" className="text-indigo-700 hover:underline">
              ← Back to Website Reviews
            </Link>
          </p>
        </section>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10">
        <section className="space-y-4 rounded-2xl border border-amber-200 bg-white/95 p-6 shadow-sm sm:p-8">
          <h1 className="text-xl font-bold text-slate-900">
            Admin Access Not Enabled Yet
          </h1>
          <p className="text-sm text-slate-700">
            You are signed in as <strong>{session.user.email}</strong>, but this
            account is not listed in <code>public.admin_users</code> yet.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void verifyAdminAndLoad(session)}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Re-check Access
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Sign Out
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="space-y-6">
      <section className="rounded-2xl border border-indigo-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Moderation Panel
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Review submitted websites and user reviews — approve to publish
              live, hide to pull back to pending, reject spam, or delete.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loadingData}
            className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-sm font-medium text-indigo-800 hover:bg-indigo-100 disabled:opacity-60"
          >
            {loadingData ? "Refreshing..." : "Refresh List"}
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-indigo-100 bg-slate-50/70 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Websites
            </div>
            <div className="mt-1 flex flex-wrap gap-3 text-sm font-semibold">
              <span className="text-amber-700">
                {websiteCounts.pending} Pending
              </span>
              <span className="text-emerald-700">
                {websiteCounts.approved} Approved
              </span>
              <span className="text-rose-700">
                {websiteCounts.rejected} Rejected
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-indigo-100 bg-slate-50/70 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              User Reviews
            </div>
            <div className="mt-1 flex flex-wrap gap-3 text-sm font-semibold">
              <span className="text-amber-700">
                {reviewCounts.pending} Pending
              </span>
              <span className="text-emerald-700">
                {reviewCounts.approved} Approved
              </span>
              <span className="text-rose-700">
                {reviewCounts.rejected} Rejected
              </span>
            </div>
          </div>
        </div>
      </section>

      {statusMsg && (
        <div
          className={`rounded-xl border p-3.5 text-sm shadow-sm ${
            statusMsg.type === "err"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <section className="space-y-4 rounded-2xl border border-indigo-100 bg-white/95 p-5 shadow-sm backdrop-blur-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSectionTab("websites")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                sectionTab === "websites"
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Websites ({websites.length})
            </button>
            <button
              type="button"
              onClick={() => setSectionTab("reviews")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                sectionTab === "reviews"
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Reviews ({reviews.length})
            </button>
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              sectionTab === "websites"
                ? "Filter websites by name, URL..."
                : "Filter reviews by author, comment..."
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:w-64"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(["pending", "approved", "rejected"] as ModerationStatus[]).map(
            (tab) => {
              const isSelected = statusTab === tab;
              const badgeColor =
                tab === "pending"
                  ? isSelected
                    ? "bg-amber-300 text-slate-950"
                    : "bg-amber-100 text-amber-900"
                  : tab === "approved"
                    ? isSelected
                      ? "bg-emerald-300 text-slate-950"
                      : "bg-emerald-100 text-emerald-900"
                    : isSelected
                      ? "bg-rose-300 text-slate-950"
                      : "bg-rose-100 text-rose-900";

              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusTab(tab)}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                    isSelected
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span>{tab}</span>
                  <span className={`rounded-full px-2 py-0.5 ${badgeColor}`}>
                    {activeCounts[tab]}
                  </span>
                </button>
              );
            }
          )}
        </div>

        {loadingData ? (
          <div className="rounded-xl border border-indigo-100 bg-slate-50 p-6 text-center text-sm text-slate-500">
            Loading {sectionTab}...
          </div>
        ) : sectionTab === "websites" ? (
          filteredWebsites.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-8 text-center text-sm text-slate-600">
              No {statusTab} websites found.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredWebsites.map((site) => {
                const status = getItemStatus(site);
                const deleteKey = `website:${site.id}`;
                const isBusy = busyId === site.id;

                return (
                  <article
                    key={site.id}
                    className="rounded-xl border border-indigo-100 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`rounded-full px-2 py-0.5 font-semibold capitalize ${
                              status === "approved"
                                ? "bg-emerald-50 text-emerald-700"
                                : status === "rejected"
                                  ? "bg-rose-50 text-rose-700"
                                  : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {status}
                          </span>
                          <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-800">
                            {site.category}
                          </span>
                          <span className="font-semibold text-amber-600">
                            ★ {Number(site.avg_rating).toFixed(1)} (
                            {site.review_count})
                          </span>
                          <span className="text-slate-400">
                            {formatDate(site.created_at)}
                          </span>
                        </div>

                        <h2 className="text-lg font-semibold text-slate-900">
                          {site.name}
                        </h2>
                        <a
                          href={site.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block break-all text-xs text-indigo-600 hover:underline"
                        >
                          {site.url} ↗
                        </a>

                        {site.summary && (
                          <p className="text-sm text-slate-700">
                            {site.summary}
                          </p>
                        )}

                        {(site.pros || site.cons) && (
                          <div className="grid gap-2 pt-1 text-xs sm:grid-cols-2">
                            {site.pros && (
                              <div className="rounded-lg bg-emerald-50/70 p-2 text-emerald-900">
                                <strong>Pros:</strong> {site.pros}
                              </div>
                            )}
                            {site.cons && (
                              <div className="rounded-lg bg-rose-50/70 p-2 text-rose-900">
                                <strong>Cons:</strong> {site.cons}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                        {status === "approved" && (
                          <Link
                            href={`/website/${site.slug}`}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
                          >
                            View ↗
                          </Link>
                        )}

                        {status !== "approved" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void updateWebsiteStatus(site, "approved")
                            }
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            Approve
                          </button>
                        )}

                        {status === "approved" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void updateWebsiteStatus(site, "pending")
                            }
                            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-amber-900 hover:bg-amber-100 disabled:opacity-60"
                          >
                            Hide
                          </button>
                        )}

                        {status === "rejected" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void updateWebsiteStatus(site, "pending")
                            }
                            className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-indigo-800 hover:bg-indigo-100 disabled:opacity-60"
                          >
                            Restore
                          </button>
                        )}

                        {status !== "rejected" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void updateWebsiteStatus(site, "rejected")
                            }
                            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                          >
                            Reject
                          </button>
                        )}

                        {confirmDeleteKey === deleteKey ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void deleteWebsite(site)}
                              className="rounded-lg bg-rose-600 px-3 py-1.5 text-white hover:bg-rose-700 disabled:opacity-60"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-600 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteKey(deleteKey)}
                            className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : filteredReviews.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-8 text-center text-sm text-slate-600">
            No {statusTab} reviews found.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredReviews.map((rev) => {
              const status = getItemStatus(rev);
              const parentSite = websiteMap.get(rev.website_id);
              const deleteKey = `review:${rev.id}`;
              const isBusy = busyId === rev.id;

              return (
                <article
                  key={rev.id}
                  className="rounded-xl border border-indigo-100 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold capitalize ${
                            status === "approved"
                              ? "bg-emerald-50 text-emerald-700"
                              : status === "rejected"
                                ? "bg-rose-50 text-rose-700"
                                : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {status}
                        </span>
                        <span className="font-semibold text-amber-600">
                          {"★".repeat(Math.max(1, Math.min(5, rev.rating)))} (
                          {rev.rating}/5)
                        </span>
                        {parentSite ? (
                          parentSite.is_approved ? (
                            <Link
                              href={`/website/${parentSite.slug}`}
                              className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-800 hover:underline"
                            >
                              {parentSite.name}
                            </Link>
                          ) : (
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                              {parentSite.name} (not live)
                            </span>
                          )
                        ) : (
                          <span className="text-slate-400">
                            Website ID: {rev.website_id}
                          </span>
                        )}
                        <span className="text-slate-400">
                          {formatDate(rev.created_at)}
                        </span>
                      </div>

                      <div className="text-sm font-semibold text-slate-900">
                        {rev.author_name}
                      </div>
                      <p className="text-sm leading-relaxed text-slate-700">
                        {rev.comment}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      {status !== "approved" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void updateReviewStatus(rev, "approved")
                          }
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          Approve
                        </button>
                      )}

                      {status === "approved" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void updateReviewStatus(rev, "pending")
                          }
                          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-amber-900 hover:bg-amber-100 disabled:opacity-60"
                        >
                          Hide
                        </button>
                      )}

                      {status === "rejected" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void updateReviewStatus(rev, "pending")
                          }
                          className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-indigo-800 hover:bg-indigo-100 disabled:opacity-60"
                        >
                          Restore
                        </button>
                      )}

                      {status !== "rejected" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void updateReviewStatus(rev, "rejected")
                          }
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                        >
                          Reject
                        </button>
                      )}

                      {confirmDeleteKey === deleteKey ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void deleteReview(rev)}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-white hover:bg-rose-700 disabled:opacity-60"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-600 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteKey(deleteKey)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
