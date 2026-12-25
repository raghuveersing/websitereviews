import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "websitereviews.in \u2013 Honest Website & Service Reviews",
  description:
    "Discover honest community ratings, pros & cons, and real user reviews for websites, AI tools, e-commerce, and developer platforms.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col animate-page-bg text-slate-900">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <Link href="/" className="group">
              <div className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-700">
                Website Reviews
              </div>
              <p className="text-xs text-slate-500">
                Honest website &amp; service reviews
              </p>
            </Link>
            <nav className="flex flex-wrap items-center gap-4 text-sm font-medium text-slate-700">
              <Link href="/" className="hover:text-slate-900">
                Home
              </Link>
              <Link href="/categories" className="hover:text-slate-900">
                Categories
              </Link>
              <Link href="/ai-tools" className="hover:text-slate-900">
                AI Tools
              </Link>
              <Link href="/blog" className="hover:text-slate-900">
                Blog
              </Link>
              <Link href="/about" className="hover:text-slate-900">
                About
              </Link>
              <Link
                href="/submit"
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Submit / Review
              </Link>
            </nav>
          </div>
        </header>

        <div className="flex-1">{children}</div>

        <footer className="mt-12 border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row">
            <p>
              &copy; 2026 websitereviews.in &mdash; Community-driven website
              reviews.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <Link href="/categories" className="hover:text-slate-800">
                Categories
              </Link>
              <Link href="/ai-tools" className="hover:text-slate-800">
                AI Tools
              </Link>
              <Link href="/blog" className="hover:text-slate-800">
                Blog
              </Link>
              <Link href="/submit" className="hover:text-slate-800">
                Submit Review
              </Link>
              <Link href="/about" className="hover:text-slate-800">
                About
              </Link>
              <Link href="/contact" className="hover:text-slate-800">
                Contact
              </Link>
              <Link href="/privacy-policy" className="hover:text-slate-800">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:text-slate-800">
                Terms &amp; Conditions
              </Link>
              <Link
                href="/admin/blog"
                rel="nofollow"
                className="text-slate-400 transition hover:text-indigo-700"
              >
                Admin
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
