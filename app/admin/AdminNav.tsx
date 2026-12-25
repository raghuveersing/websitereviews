"use client";

import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export const ADMIN_COUNTS_EVENT = "admin-counts-updated";

export default function AdminNav() {
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const loadPendingCount = useCallback(async () => {
    const [websitesRes, reviewsRes] = await Promise.all([
      supabase
        .from("websites")
        .select("id", { count: "exact", head: true })
        .eq("is_approved", false),
      supabase
        .from("reviews")
        .select("id", { count: "exact", head: true })
        .eq("is_approved", false),
    ]);

    const total = (websitesRes.count ?? 0) + (reviewsRes.count ?? 0);
    setPendingCount(total);
  }, []);

  const verifySession = useCallback(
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
      await verifySession(data.session);
    }

    void init();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!mounted) return;
        void verifySession(nextSession);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [verifySession]);

  useEffect(() => {
    if (!isAdmin) return;

    const refresh = () => {
      void loadPendingCount();
    };

    window.addEventListener(ADMIN_COUNTS_EVENT, refresh);
    return () => {
      window.removeEventListener(ADMIN_COUNTS_EVENT, refresh);
    };
  }, [isAdmin, pathname, loadPendingCount]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  if (!session || !isAdmin) {
    return null;
  }

  const isBlog = pathname === "/admin/blog";
  const isReviews = pathname === "/admin/reviews";

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-sm sm:px-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="pr-2">
          <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            Admin
          </span>
          <p className="mt-0.5 max-w-[200px] truncate text-xs text-slate-500">
            {session.user.email}
          </p>
        </div>

        <nav
          aria-label="Admin sections"
          className="flex flex-wrap items-center gap-2"
        >
          <Link
            href="/admin/blog"
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              isBlog
                ? "bg-slate-900 text-white shadow-sm"
                : "border border-indigo-200/80 bg-indigo-50/70 text-indigo-900 hover:bg-indigo-100"
            }`}
          >
            Blog Posts
          </Link>

          <Link
            href="/admin/reviews"
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              isReviews
                ? "bg-slate-900 text-white shadow-sm"
                : "border border-indigo-200/80 bg-indigo-50/70 text-indigo-900 hover:bg-indigo-100"
            }`}
          >
            <span>Reviews &amp; Sites</span>
            {pendingCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  isReviews
                    ? "bg-amber-300 text-slate-950"
                    : "bg-amber-200 text-amber-950"
                }`}
              >
                {pendingCount}
              </span>
            )}
          </Link>
        </nav>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/"
          className="rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-medium text-indigo-800 hover:bg-indigo-50"
        >
          View Site ↗
        </Link>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Sign Out
        </button>
      </div>
    </header>
  );
}
