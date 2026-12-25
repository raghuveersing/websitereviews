"use client";

import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
import { ADMIN_COUNTS_EVENT } from "../AdminNav";

type WebsiteModRow = {
  id: string;
  name: string;
  slug: string;
  url: string;
  category: string;
  summary: string | null;
  pros?: string | null;
  cons?: string | null;
  avg_rating: number;
  review_count: number;
  is_approved: boolean;
  created_at: string;
};

type ReviewModRow = {
  id: string;
  website_id: string;
  author_name: string;
  rating: number;
  comment: string;
  is_approved: boolean;
  created_at: string;
};

type StatusTab = "pending" | "approved";
type TypeFilter = "all" | "websites" | "reviews";

function safeExternalUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function splitLines(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function notifyNavCounts() {
  window.dispatchEvent(new Event(ADMIN_COUNTS_EVENT));
}

export default function AdminReviewsPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  // Login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Moderation data & UI state
  const [websites, setWebsites] = useState<WebsiteModRow[]>([]);
  const [reviews, setReviews] = useState<ReviewModRow[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [statusTab, setStatusTab] = useState<StatusTab>("pending");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoadingData(true);
    const [websitesRes, reviewsRes] = await Promise.all([
      supabase
        .from("websites")
        .select(
          "id, name, slug, url, category, summary, pros, cons, avg_rating, review_count, is_approved, created_at"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("reviews")
        .select(
          "id, website_id, author_name, rating, comment, is_approved, created_at"
        )
        .order("created_at", { ascending: false }),
    ]);
    setLoadingData(false);

    if (websitesRes.error) {
      setStatusMsg({
        type: "err",
        text: `Could not load websites: ${websitesRes.error.message}`,
      });
      return;
    }
    if (reviewsRes.error) {
      setStatusMsg({
        type: "err",
        text: `Could not load reviews: ${reviewsRes.error.message}`,
      });
      return;
    }

    setWebsites((websitesRes.data as WebsiteModRow[] | null) ?? []);
    setReviews((reviewsRes.data as ReviewModRow[] | null) ?? []);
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

  const handleWebsiteApproval = async (
    site: WebsiteModRow,
    approve: boolean
  ) => {
    const key = `website:${site.id}`;
    setBusyKey(key);
    setStatusMsg(null);

    const { error } = await supabase
      .from("websites")
      .update({ is_approved: approve })
      .eq("id", site.id);

    setBusyKey(null);
    if (error) {
      setStatusMsg({ type: "err", text: error.message });
      return;
    }

    setStatusMsg({
      type: "ok",
      text: approve
        ? `"${site.name}" approved and is now live.`
        : `"${site.name}" hidden from the public site.`,
    });
    await loadData();
    notifyNavCounts();
  };

  const handleWebsiteDelete = async (site: WebsiteModRow) => {
    const key = `website:${site.id}`;
    setBusyKey(key);
    setConfirmDeleteKey(null);
    setStatusMsg(null);

    const { error } = await supabase
      .from("websites")
      .delete()
      .eq("id", site.id);

    setBusyKey(null);
    if (error) {
      setStatusMsg({ type: "err", text: error.message });
      return;
    }

    setStatusMsg({
      type: "ok",
      text: `"${site.name}" deleted permanently.`,
    });
    await loadData();
    notifyNavCounts();
  };

  const handleReviewApproval = async (rev: ReviewModRow, approve: boolean) => {
    const key = `review:${rev.id}`;
    setBusyKey(key);
    setStatusMsg(null);

    const { error } = await supabase
      .from("reviews")
      .update({ is_approved: approve })
      .eq("id", rev.id);

    setBusyKey(null);
    if (error) {
      setStatusMsg({ type: "err", text: error.message });
      return;
    }

    setStatusMsg({
      type: "ok",
      text: approve
        ? `Review by "${rev.author_name}" approved (website rating updated).`
        : `Review by "${rev.author_name}" hidden (website rating updated).`,
    });
    await loadData();
    notifyNavCounts();
  };

  const handleReviewDelete = async (rev: ReviewModRow) => {
    const key = `review:${rev.id}`;
    setBusyKey(key);
    setConfirmDeleteKey(null);
    setStatusMsg(null);

    const { error } = await supabase.from("reviews").delete().eq("id", rev.id);

    setBusyKey(null);
    if (error) {
      setStatusMsg({ type: "err", text: error.message });
      return;
    }

    setStatusMsg({
      type: "ok",
      text: `Review by "${rev.author_name}" deleted permanently.`,
    });
    await loadData();
    notifyNavCounts();
  };

  if (!authChecked || checkingAdmin) {
    return (
      <div className="rounded-xl border border-indigo-100 bg-white/90 p-6 text-sm text-slate-600 shadow-sm">
        Checking admin session...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-md py-6">
        <section className="rounded-2xl border border-indigo-200/80 bg-white/90 p-6 shadow-sm backdrop-blur-sm sm:p-8">
          <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
            Admin Only
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            Admin Login
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in with your Supabase Auth admin account to approve, hide, or
            delete submitted websites and reviews.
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
              ← Back to Homepage
            </Link>
          </p>
        </section>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl py-6">
        <section className="space-y-4 rounded-2xl border border-amber-200 bg-white/95 p-6 shadow-sm sm:p-8">
          <h1 className="text-xl font-bold text-slate-900">
            Admin Access Not Enabled Yet
          </h1>
          <p className="text-sm text-slate-700">
            You are signed in as <strong>{session.user.email}</strong>, but this
            account is not listed in <code>public.admin_users</code> yet.
          </p>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
            <div className="font-semibold text-slate-900">Your User UID:</div>
            <code className="mt-1 block break-all">{session.user.id}</code>
          </div>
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
      </div>
    );
  }

  const websiteMap = new Map<string, WebsiteModRow>();
  for (const site of websites) {
    websiteMap.set(site.id, site);
  }

  const showApproved = statusTab === "approved";
  const pendingWebsites = websites.filter((w) => !w.is_approved);
  const approvedWebsites = websites.filter((w) => w.is_approved);
  const pendingReviews = reviews.filter((r) => !r.is_approved);
  const approvedReviews = reviews.filter((r) => r.is_approved);

  const visibleWebsites = showApproved ? approvedWebsites : pendingWebsites;
  const visibleReviews = showApproved ? approvedReviews : pendingReviews;

  const pendingTotal = pendingWebsites.length + pendingReviews.length;
  const approvedTotal = approvedWebsites.length + approvedReviews.length;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-indigo-100 bg-white/95 p-5 shadow-sm backdrop-blur-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Moderation Panel — Websites &amp; Reviews
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Approve pushes items live immediately; Hide sets{" "}
              <code>is_approved = false</code> without deleting data.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              void loadData();
              notifyNavCounts();
            }}
            disabled={loadingData}
            className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 disabled:opacity-60"
          >
            {loadingData ? "Refreshing..." : "Refresh List"}
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-b border-slate-100 pb-4">
          <button
            type="button"
            onClick={() => setStatusTab("pending")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              statusTab === "pending"
                ? "bg-amber-500 text-white shadow-sm"
                : "border border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100"
            }`}
          >
            <span>Pending / Hidden</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                statusTab === "pending"
                  ? "bg-white/25 text-white"
                  : "bg-amber-200 text-amber-950"
              }`}
            >
              {pendingTotal}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusTab("approved")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              statusTab === "approved"
                ? "bg-emerald-600 text-white shadow-sm"
                : "border border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
            }`}
          >
            <span>Approved</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                statusTab === "approved"
                  ? "bg-white/25 text-white"
                  : "bg-emerald-200 text-emerald-950"
              }`}
            >
              {approvedTotal}
            </span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTypeFilter("all")}
            className={`rounded-full px-3 py-1 transition ${
              typeFilter === "all"
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            All ({visibleWebsites.length + visibleReviews.length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter("websites")}
            className={`rounded-full px-3 py-1 transition ${
              typeFilter === "websites"
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            Websites ({visibleWebsites.length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter("reviews")}
            className={`rounded-full px-3 py-1 transition ${
              typeFilter === "reviews"
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            Reviews ({visibleReviews.length})
          </button>
        </div>

        {statusMsg && (
          <div
            className={`mt-4 rounded-lg border p-3 text-sm ${
              statusMsg.type === "err"
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {statusMsg.text}
          </div>
        )}
      </section>

      {loadingData && websites.length === 0 && reviews.length === 0 ? (
        <div className="rounded-xl border border-indigo-100 bg-white/90 p-6 text-sm text-slate-500">
          Loading submissions...
        </div>
      ) : (
        <div className="space-y-8">
          {(typeFilter === "all" || typeFilter === "websites") && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-900">
                {showApproved
                  ? `Approved Websites (${visibleWebsites.length})`
                  : `Pending / Hidden Websites (${visibleWebsites.length})`}
              </h2>

              {visibleWebsites.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white/85 p-6 text-center text-sm text-slate-500">
                  {showApproved
                    ? "No approved websites found."
                    : "All submitted websites are reviewed — nothing pending!"}
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleWebsites.map((site) => {
                    const key = `website:${site.id}`;
                    const isBusy = busyKey === key;
                    const safeUrl = safeExternalUrl(site.url);
                    const prosList = splitLines(site.pros);
                    const consList = splitLines(site.cons);

                    return (
                      <article
                        key={site.id}
                        className="rounded-xl border border-indigo-100 bg-white/95 p-5 shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span
                                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                                  site.is_approved
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-800"
                                }`}
                              >
                                {site.is_approved
                                  ? "Approved"
                                  : "Pending / Hidden"}
                              </span>
                              <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-800">
                                {site.category}
                              </span>
                              <span className="text-slate-400">
                                {formatDate(site.created_at)}
                              </span>
                              <span className="font-semibold text-amber-600">
                                ★ {Number(site.avg_rating).toFixed(1)} (
                                {site.review_count})
                              </span>
                            </div>

                            <h3 className="text-base font-bold text-slate-900">
                              {site.is_approved ? (
                                <Link
                                  href={`/website/${site.slug}`}
                                  className="hover:text-indigo-700 hover:underline"
                                >
                                  {site.name}
                                </Link>
                              ) : (
                                site.name
                              )}
                            </h3>

                            {safeUrl ? (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer nofollow"
                                className="block truncate text-xs text-indigo-600 hover:underline"
                              >
                                {safeUrl} ↗
                              </a>
                            ) : (
                              <p className="truncate text-xs text-slate-500">
                                {site.url}
                              </p>
                            )}

                            {site.summary && (
                              <p className="pt-1 text-sm text-slate-700">
                                {site.summary}
                              </p>
                            )}

                            {(prosList.length > 0 || consList.length > 0) && (
                              <div className="grid gap-2 pt-2 text-xs sm:grid-cols-2">
                                {prosList.length > 0 && (
                                  <div className="rounded-lg bg-emerald-50/70 p-2.5 text-emerald-900">
                                    <span className="font-semibold">Pros:</span>{" "}
                                    {prosList.join(" · ")}
                                  </div>
                                )}
                                {consList.length > 0 && (
                                  <div className="rounded-lg bg-rose-50/70 p-2.5 text-rose-900">
                                    <span className="font-semibold">Cons:</span>{" "}
                                    {consList.join(" · ")}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                            {site.is_approved ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleWebsiteApproval(site, false)
                                }
                                className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-amber-900 hover:bg-amber-100 disabled:opacity-60"
                              >
                                {isBusy ? "Updating..." : "Hide"}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleWebsiteApproval(site, true)
                                }
                                className="rounded-lg bg-emerald-600 px-3.5 py-2 text-white hover:bg-emerald-700 disabled:opacity-60"
                              >
                                {isBusy ? "Updating..." : "Approve"}
                              </button>
                            )}

                            {confirmDeleteKey === key ? (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleWebsiteDelete(site)
                                  }
                                  className="rounded-lg bg-rose-600 px-3 py-2 text-white hover:bg-rose-700 disabled:opacity-60"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(null)}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-600 hover:bg-slate-50"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteKey(key)}
                                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 hover:bg-rose-100 disabled:opacity-60"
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
          )}

          {(typeFilter === "all" || typeFilter === "reviews") && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-900">
                {showApproved
                  ? `Approved Reviews (${visibleReviews.length})`
                  : `Pending / Hidden Reviews (${visibleReviews.length})`}
              </h2>

              {visibleReviews.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white/85 p-6 text-center text-sm text-slate-500">
                  {showApproved
                    ? "No approved reviews found."
                    : "All user reviews are moderated — nothing pending!"}
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleReviews.map((rev) => {
                    const key = `review:${rev.id}`;
                    const isBusy = busyKey === key;
                    const linkedSite = websiteMap.get(rev.website_id);
                    const safeStars = Math.max(1, Math.min(5, rev.rating));

                    return (
                      <article
                        key={rev.id}
                        className="rounded-xl border border-indigo-100 bg-white/95 p-5 shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span
                                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                                  rev.is_approved
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-800"
                                }`}
                              >
                                {rev.is_approved
                                  ? "Approved"
                                  : "Pending / Hidden"}
                              </span>
                              <span className="font-semibold text-amber-600">
                                {"★".repeat(safeStars)} ({rev.rating}/5)
                              </span>
                              <span className="text-slate-400">
                                {formatDate(rev.created_at)}
                              </span>
                            </div>

                            <div className="text-sm font-semibold text-slate-900">
                              {rev.author_name}{" "}
                              <span className="font-normal text-slate-500">
                                reviewed
                              </span>{" "}
                              {linkedSite ? (
                                linkedSite.is_approved ? (
                                  <Link
                                    href={`/website/${linkedSite.slug}`}
                                    className="text-indigo-700 hover:underline"
                                  >
                                    {linkedSite.name}
                                  </Link>
                                ) : (
                                  <span className="text-slate-700">
                                    {linkedSite.name} (pending site)
                                  </span>
                                )
                              ) : (
                                <span className="text-slate-400">
                                  Deleted/Unknown site
                                </span>
                              )}
                            </div>

                            <p className="text-sm leading-relaxed text-slate-700">
                              {rev.comment}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                            {rev.is_approved ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleReviewApproval(rev, false)
                                }
                                className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-amber-900 hover:bg-amber-100 disabled:opacity-60"
                              >
                                {isBusy ? "Updating..." : "Hide"}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleReviewApproval(rev, true)
                                }
                                className="rounded-lg bg-emerald-600 px-3.5 py-2 text-white hover:bg-emerald-700 disabled:opacity-60"
                              >
                                {isBusy ? "Updating..." : "Approve"}
                              </button>
                            )}

                            {confirmDeleteKey === key ? (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleReviewDelete(rev)}
                                  className="rounded-lg bg-rose-600 px-3 py-2 text-white hover:bg-rose-700 disabled:opacity-60"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(null)}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-600 hover:bg-slate-50"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteKey(key)}
                                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 hover:bg-rose-100 disabled:opacity-60"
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
          )}
        </div>
      )}
    </div>
  );
}
