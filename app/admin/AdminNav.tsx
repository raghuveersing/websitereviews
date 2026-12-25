"use client";

import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function AdminNav() {
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const loadPendingCount = useCallback(async () => {
    const [sitesRes, revsRes] = await Promise.all([
      supabase
        .from("websites")
        .select("id", { count: "exact", head: true })
        .eq("is_approved", false)
        .eq("is_rejected", false),
      supabase
        .from("reviews")
        .select("id", { count: "exact", head: true })
        .eq("is_approved", false)
        .eq("is_rejected", false),
    ]);

    const total = (sitesRes.count ?? 0) + (revsRes.count ?? 0);
    setPendingCount(total);
  }, []);

  const checkAdminSession = useCallback(
    async (activeSession: Session | null) => {
      setSession(activeSession);
      if (!activeSession) {
        setIsAdmin(false);
        setPendingCount(0);
        return;
      }

      const { data, error } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", activeSession.user.id)
        .maybeSingle();

      if (error || !data) {
        setIsAdmin(false);
        setPendingCount(0);
        return;
      }

      setIsAdmin(true);
      await loadPendingCount();
    },
    [loadPendingCount]
  );

  useEffect(() => {
    let mounted = true;

    async function init() {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      await checkAdminSession(data.session);
    }

    void init();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!mounted) return;
        void checkAdminSession(nextSession);
      }
    );

    const handleModerationUpdate = () => {
      if (!mounted) return;
      void loadPendingCount();
    };

    window.addEventListener("admin-moderation-updated", handleModerationUpdate);

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
      window.removeEventListener(
        "admin-moderation-updated",
        handleModerationUpdate
      );
    };
  }, [checkAdminSession, loadPendingCount]);

  if (!session || !isAdmin) {
    return null;
  }

  const isBlogActive = pathname?.startsWith("/admin/blog");
  const isReviewsActive = pathname?.startsWith("/admin/reviews");

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
          Admin Panel
        </span>

        <Link
          href="/admin/blog"
          className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
            isBlogActive
              ? "bg-slate-900 text-white shadow-sm"
              : "border border-indigo-200/80 bg-indigo-50/70 text-indigo-800 hover:bg-indigo-100"
          }`}
        >
          Blog Posts
        </Link>

        <Link
          href="/admin/reviews"
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
            isReviewsActive
              ? "bg-slate-900 text-white shadow-sm"
              : "border border-indigo-200/80 bg-indigo-50/70 text-indigo-800 hover:bg-indigo-100"
          }`}
        >
          <span>Reviews &amp; Sites</span>
          {pendingCount > 0 && (
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                isReviewsActive
                  ? "bg-amber-300 text-slate-950"
                  : "bg-amber-200 text-amber-950"
              }`}
            >
              {pendingCount}
            </span>
          )}
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="hidden text-slate-500 sm:inline">
          {session.user.email}
        </span>
        <Link
          href="/"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
        >
          View Site ↗
        </Link>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}
