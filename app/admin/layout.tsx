import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Blog Editor — websitereviews.in",
  description: "Private admin area for managing blog posts.",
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
  return children;
}
