"use client";

import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  formatBlogDate,
  parseBlogContent,
  type BlogPostRow,
} from "../../../lib/blog-posts";
import { supabase } from "../../../lib/supabase";

const BLOG_CATEGORIES = [
  "Guides",
  "AI Tools",
  "Community",
  "Hosting",
  "Reviews",
  "Tips",
  "News",
];

function makeSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function AdminBlogPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  // Login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Blog posts list & editor state
  const [posts, setPosts] = useState<BlogPostRow[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEditedManually, setSlugEditedManually] = useState(false);
  const [category, setCategory] = useState("Guides");
  const [readTime, setReadTime] = useState("4 min read");
  const [publishedAt, setPublishedAt] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const loadPosts = async () => {
    setPostsLoading(true);
    const { data, error } = await supabase
      .from("blog_posts")
      .select(
        "id, slug, title, excerpt, category, published_at, read_time, content, is_published, created_at"
      )
      .order("published_at", { ascending: false })
      .order("created_at", { ascending: false });

    setPostsLoading(false);
    if (error) {
      setStatusMsg({ type: "err", text: `Could not load posts: ${error.message}` });
      return;
    }
    setPosts((data as BlogPostRow[] | null) ?? []);
  };

  const verifyAdminAndLoad = async (activeSession: Session | null) => {
    setSession(activeSession);
    if (!activeSession) {
      setIsAdmin(false);
      setPosts([]);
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
      setPosts([]);
      return;
    }

    setIsAdmin(true);
    setPublishedAt((prev) => prev || getTodayIso());
    await loadPosts();
  };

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
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setSlugEditedManually(false);
    setCategory("Guides");
    setReadTime("4 min read");
    setPublishedAt(getTodayIso());
    setExcerpt("");
    setContent("");
    setIsPublished(true);
    setShowPreview(false);
  };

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
    resetForm();
    setStatusMsg(null);
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editingId && !slugEditedManually) {
      setSlug(makeSlug(val));
    }
  };

  const handleEdit = (post: BlogPostRow) => {
    setEditingId(post.id);
    setTitle(post.title);
    setSlug(post.slug);
    setSlugEditedManually(true);
    setCategory(post.category);
    setReadTime(post.read_time);
    setPublishedAt(post.published_at);
    setExcerpt(post.excerpt);
    setContent(post.content);
    setIsPublished(post.is_published);
    setShowPreview(false);
    setStatusMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatusMsg(null);

    const cleanSlug = makeSlug(slug || title);
    if (!cleanSlug) {
      setStatusMsg({ type: "err", text: "Please enter a valid title or slug." });
      return;
    }

    setSaving(true);
    const payload = {
      title: title.trim(),
      slug: cleanSlug,
      category: category.trim() || "Guides",
      read_time: readTime.trim() || "4 min read",
      published_at: publishedAt || getTodayIso(),
      excerpt: excerpt.trim(),
      content: content.trim(),
      is_published: isPublished,
    };

    const { error } = editingId
      ? await supabase.from("blog_posts").update(payload).eq("id", editingId)
      : await supabase.from("blog_posts").insert([payload]);

    setSaving(false);

    if (error) {
      if (error.code === "23505") {
        setStatusMsg({
          type: "err",
          text: "A blog post with this slug already exists. Please change the slug.",
        });
      } else {
        setStatusMsg({ type: "err", text: error.message });
      }
      return;
    }

    const actionWord = editingId ? "updated" : isPublished ? "published" : "saved as draft";
    resetForm();
    setStatusMsg({
      type: "ok",
      text: `Blog post ${actionWord} successfully!`,
    });
    await loadPosts();
  };

  const handleTogglePublish = async (post: BlogPostRow) => {
    setStatusMsg(null);
    const { error } = await supabase
      .from("blog_posts")
      .update({ is_published: !post.is_published })
      .eq("id", post.id);

    if (error) {
      setStatusMsg({ type: "err", text: error.message });
      return;
    }

    setStatusMsg({
      type: "ok",
      text: !post.is_published
        ? `"${post.title}" is now live on /blog.`
        : `"${post.title}" moved to draft.`,
    });
    await loadPosts();
  };

  const handleDelete = async (id: string) => {
    setStatusMsg(null);
    const { error } = await supabase.from("blog_posts").delete().eq("id", id);

    setConfirmDeleteId(null);
    if (error) {
      setStatusMsg({ type: "err", text: error.message });
      return;
    }

    if (editingId === id) {
      resetForm();
    }
    setStatusMsg({ type: "ok", text: "Blog post deleted." });
    await loadPosts();
  };

  if (!authChecked || checkingAdmin) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-xl border border-indigo-100 bg-white/90 p-6 text-sm text-slate-600 shadow-sm">
          Checking admin session...
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="mx-auto max-w-md px-4 py-12">
        <section className="rounded-2xl border border-indigo-200/80 bg-white/90 p-6 shadow-sm backdrop-blur-sm sm:p-8">
          <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
            Admin Only
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            Blog Admin Login
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in with your Supabase Auth admin account to write, edit, or
            publish blog articles.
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
            <Link href="/blog" className="text-indigo-700 hover:underline">
              ← Back to public Blog
            </Link>
          </p>
        </section>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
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
          <p className="text-xs text-slate-600">
            Run this in Supabase SQL Editor to grant admin blog access:
          </p>
          <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
{`INSERT INTO public.admin_users (user_id, email)
VALUES ('${session.user.id}', '${session.user.email ?? ""}');`}
          </pre>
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

  const previewSections = parseBlogContent(content);

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
        <div>
          <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            Admin Authenticated
          </span>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
            {editingId ? "Edit Blog Post" : "Write New Blog Post"}
          </h1>
          <p className="text-xs text-slate-500">
            Signed in as {session.user.email}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/blog"
            className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-sm font-medium text-indigo-800 hover:bg-indigo-100"
          >
            View Live Blog ↗
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Sign Out
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-indigo-100 bg-white/95 p-6 shadow-sm backdrop-blur-sm">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">
            {editingId ? "Editing Article" : "Post Editor"}
          </h2>
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
          >
            {showPreview ? "Back to Editor" : "Preview Formatting"}
          </button>
        </div>

        {statusMsg && (
          <div
            className={`mb-4 rounded-lg border p-3 text-sm ${
              statusMsg.type === "err"
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {showPreview ? (
          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-5">
            <div>
              <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-800">
                {category}
              </span>
              <span className="ml-2 text-xs text-slate-500">{readTime}</span>
              <h3 className="mt-2 text-2xl font-bold text-slate-900">
                {title || "Untitled Article"}
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                {excerpt || "Short summary appears here."}
              </p>
            </div>
            <div className="space-y-4 border-t border-slate-200 pt-4">
              {previewSections.length === 0 ? (
                <p className="text-sm text-slate-400">
                  Start writing content to preview headings and paragraphs.
                </p>
              ) : (
                previewSections.map((sec, idx) => (
                  <div key={idx} className="space-y-2">
                    {sec.heading && (
                      <h4 className="text-lg font-semibold text-slate-900">
                        {sec.heading}
                      </h4>
                    )}
                    {sec.paragraphs.map((p, pIdx) => (
                      <p
                        key={pIdx}
                        className="text-sm leading-relaxed text-slate-700"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Article Title *
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g. Best Free AI Tools for Beginners in 2026"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={slug}
                  onChange={(e) => {
                    setSlugEditedManually(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="best-free-ai-tools-2026"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <p className="mt-1 text-xs text-slate-400">
                  URL: /blog/{makeSlug(slug || title) || "your-slug"}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  {BLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Read Time *
                </label>
                <input
                  type="text"
                  required
                  maxLength={30}
                  value={readTime}
                  onChange={(e) => setReadTime(e.target.value)}
                  placeholder="4 min read"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Publish Date *
                </label>
                <input
                  type="date"
                  required
                  value={publishedAt}
                  onChange={(e) => setPublishedAt(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Short Summary / Excerpt *
              </label>
              <textarea
                required
                rows={2}
                maxLength={260}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="1–2 line summary shown on the Blog card and Google search results..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Article Content *
              </label>
              <p className="mb-1.5 text-xs text-slate-500">
                Start a line with <code>## </code> to add a section heading. Leave
                a blank line between paragraphs.
              </p>
              <textarea
                required
                rows={12}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={"## 1. First Heading\n\nWrite your first paragraph here.\n\n## 2. Second Heading\n\nWrite another paragraph here."}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-800">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Publish immediately (uncheck to save as hidden draft)
            </label>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : isPublished
                      ? "Publish Post"
                      : "Save Draft"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Manage Posts ({posts.length})
          </h2>
          <button
            type="button"
            onClick={() => void loadPosts()}
            className="text-xs font-medium text-indigo-700 hover:underline"
          >
            Refresh list
          </button>
        </div>

        {postsLoading ? (
          <div className="rounded-xl border border-indigo-100 bg-white/85 p-5 text-sm text-slate-500">
            Loading posts...
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white/85 p-6 text-center text-sm text-slate-600">
            No blog posts in Supabase yet. Write your first post above!
          </div>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => (
              <div
                key={post.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-indigo-100 bg-white/90 p-4 shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        post.is_published
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {post.is_published ? "Published" : "Draft"}
                    </span>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-800">
                      {post.category}
                    </span>
                    <span className="text-slate-400">
                      {formatBlogDate(post.published_at)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 truncate text-base font-semibold text-slate-900">
                    {post.title}
                  </h3>
                  <p className="truncate text-xs text-slate-500">
                    /blog/{post.slug}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                  {post.is_published && (
                    <Link
                      href={`/blog/${post.slug}`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
                    >
                      View
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => handleEdit(post)}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-indigo-800 hover:bg-indigo-100"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleTogglePublish(post)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
                  >
                    {post.is_published ? "Unpublish" : "Publish"}
                  </button>
                  {confirmDeleteId === post.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleDelete(post.id)}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-white hover:bg-rose-700"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-600 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(post.id)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-rose-700 hover:bg-rose-100"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
