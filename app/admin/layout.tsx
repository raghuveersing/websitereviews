import type { Metadata } from "next";
import AdminNav from "./AdminNav";

export const metadata: Metadata = {
  title: "Admin Panel — websitereviews.in",
  description: "Private admin area for managing blog posts, websites, and reviews.",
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
    <div className="mx-auto max-w-5xl px-4 py-6">
      <AdminNav />
      {children}
    </div>
  );
}
