import type { Metadata } from "next";
import AdminNav from "./AdminNav";

export const metadata: Metadata = {
  title: "Admin Panel — websitereviews.in",
  description: "Private admin area for managing blog posts and reviews.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <AdminNav />
      {children}
    </main>
  );
}
