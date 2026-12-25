export type BlogSection = {
  heading: string;
  paragraphs: string[];
};

export type BlogPostRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  published_at: string;
  read_time: string;
  content: string;
cover_image_url: string | null;
  is_published: boolean;
  created_at: string;
};

export function parseBlogContent(content: string): BlogSection[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const sections: BlogSection[] = [];
  let currentHeading = "";
  let currentParagraphLines: string[] = [];

  const flushParagraph = () => {
    const text = currentParagraphLines.join(" ").trim();
    if (!text) {
      currentParagraphLines = [];
      return;
    }
    if (sections.length === 0) {
      sections.push({ heading: currentHeading, paragraphs: [] });
    }
    sections[sections.length - 1].paragraphs.push(text);
    currentParagraphLines = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith("## ")) {
      flushParagraph();
      currentHeading = line.slice(3).trim();
      sections.push({ heading: currentHeading, paragraphs: [] });
    } else if (line === "") {
      flushParagraph();
    } else {
      currentParagraphLines.push(line);
    }
  }
  flushParagraph();

  return sections.filter(
    (s) => s.heading.length > 0 || s.paragraphs.length > 0
  );
}

export function formatBlogDate(dateStr: string): string {
  const safe = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? `${dateStr}T00:00:00Z`
    : dateStr;
  return new Date(safe).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function safeImageUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}
