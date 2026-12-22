import { Suspense } from "react";
import { supabase } from "../../lib/supabase";
import CategoriesClient, { type CategoryWebsite } from "./CategoriesClient";

async function CategoriesLoader() {
  const { data, error } = await supabase
    .from("websites")
    .select("id, name, slug, url, category, summary, avg_rating, review_count")
    .eq("is_approved", true)
    .order("avg_rating", { ascending: false });

  if (error) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Unable to load categories: {error.message}
      </div>
    );
  }

  return <CategoriesClient websites={(data as CategoryWebsite[] | null) ?? []} />;
}

export default function CategoriesPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Browse by Category
      </h1>
      <p className="mt-1 mb-6 text-sm text-slate-600">
        Filter websites across Review, AI Tools, E-commerce, Developer Tools,
        and more.
      </p>

      <Suspense
        fallback={
          <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
            Loading categories...
          </div>
        }
      >
        <CategoriesLoader />
      </Suspense>
    </main>
  );
}
