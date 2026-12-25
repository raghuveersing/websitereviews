export type BlogSection = {
  heading: string;
  paragraphs: string[];
};

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  publishedAt: string;
  readTime: string;
  sections: BlogSection[];
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "how-to-spot-fake-website-reviews",
    title: "How to Spot Fake Website Reviews Before You Buy",
    excerpt:
      "Learn practical warning signs that separate genuine user experiences from rushed promotional spam.",
    category: "Guides",
    publishedAt: "2026-12-25",
    readTime: "4 min read",
    sections: [
      {
        heading: "1. Look for Specific Details, Not Just Praise",
        paragraphs: [
          "Genuine reviews usually mention real tasks: how fast support answered a ticket, how pricing changed at renewal, or which exact feature saved time. Vague lines like 'best site ever' rarely reflect actual usage.",
          "Pay close attention to reviews that describe both a strength and a small drawback. Real users almost always notice at least one limitation.",
        ],
      },
      {
        heading: "2. Check Timing and Rating Patterns",
        paragraphs: [
          "A sudden wave of identical five-star ratings posted on the same day can signal a coordinated campaign. Healthy platforms receive reviews steadily across weeks with a realistic mix of opinions.",
        ],
      },
      {
        heading: "3. Watch Out for Promotional Links",
        paragraphs: [
          "Reviews overloaded with referral links or coupon codes often prioritize commissions over honest feedback. On Website Reviews, every submission is moderated before appearing publicly to keep listings useful.",
        ],
      },
    ],
  },
  {
    slug: "how-to-evaluate-ai-tools",
    title: "How to Evaluate AI Tools: Speed, Privacy & Real Pricing",
    excerpt:
      "A simple checklist to compare AI writing, image, video, and coding platforms before paying for a subscription.",
    category: "AI Tools",
    publishedAt: "2026-12-25",
    readTime: "5 min read",
    sections: [
      {
        heading: "Test Real Workflows on the Free Tier",
        paragraphs: [
          "Before upgrading, run three tasks you actually do every week instead of demo prompts. Measure output quality, editing time, and export formats (plain text, HD video, or clean code).",
        ],
      },
      {
        heading: "Check Usage Limits and Renewal Terms",
        paragraphs: [
          "Many AI tools advertise low monthly pricing that relies on strict credit caps. Check whether unused credits roll over, how fast limits reset, and whether cancellation takes one click.",
        ],
      },
      {
        heading: "Review Data Privacy Defaults",
        paragraphs: [
          "If you upload client files, personal photos, or private code, verify whether your inputs are used to train future models and look for a clear opt-out toggle in settings.",
        ],
      },
    ],
  },
  {
    slug: "why-honest-reviews-matter-for-websites",
    title: "Why Honest Community Reviews Matter for Growing Websites",
    excerpt:
      "Transparent feedback helps visitors make safer choices and gives genuine online businesses lasting credibility.",
    category: "Community",
    publishedAt: "2026-12-25",
    readTime: "3 min read",
    sections: [
      {
        heading: "Trust Is Earned Through Transparency",
        paragraphs: [
          "Visitors hesitate to try an unfamiliar website or SaaS tool without hearing from someone who already tested it. Clear ratings, pros, and cons reduce guesswork and build confidence.",
        ],
      },
      {
        heading: "Moderation Keeps Quality High",
        paragraphs: [
          "Reviewing submissions before publishing prevents bots, spam links, and low-effort noise from crowding out helpful advice. Website owners also benefit when real users share constructive suggestions.",
        ],
      },
      {
        heading: "How to Contribute",
        paragraphs: [
          "You do not need an account to share feedback here. Submit a website with honest pros and cons, and once approved it becomes searchable for everyone.",
        ],
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
