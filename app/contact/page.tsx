"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

const MIN_SUBMIT_MS = 2000;
const COOLDOWN_MS = 15000;
const COOLDOWN_KEY = "wr_last_contact_ts";

function countLinks(text: string): number {
  const matches = text.match(/https?:\/\//gi);
  return matches ? matches.length : 0;
}

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("General Inquiry");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const formLoadedAtRef = useRef<number>(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    formLoadedAtRef.current = Date.now();
  }, []);

  const resetForm = () => {
    setName("");
    setEmail("");
    setSubject("General Inquiry");
    setMessage("");
    setHoneypot("");
    formLoadedAtRef.current = Date.now();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);

    // Silent drop if honeypot is filled or submitted inhumanly fast
    if (
      honeypot.trim() !== "" ||
      (formLoadedAtRef.current > 0 &&
        Date.now() - formLoadedAtRef.current < MIN_SUBMIT_MS)
    ) {
      resetForm();
      setStatus({
        type: "ok",
        text: "Thank you! Your message has been received. We will review it shortly.",
      });
      return;
    }

    try {
      const lastSubmit = Number(sessionStorage.getItem(COOLDOWN_KEY) || "0");
      if (lastSubmit > 0 && Date.now() - lastSubmit < COOLDOWN_MS) {
        setStatus({
          type: "err",
          text: "Please wait a few seconds before sending another message.",
        });
        return;
      }
    } catch {
      // Ignore storage errors
    }

    if (countLinks(message) > 3) {
      setStatus({
        type: "err",
        text: "Please remove extra links (maximum 3 links allowed in a message).",
      });
      return;
    }

    setLoading(true);

    const { error } = await supabase.from("contact_messages").insert([
      {
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      },
    ]);

    setLoading(false);

    if (error) {
      setStatus({
        type: "err",
        text: `Could not send message: ${error.message}`,
      });
      return;
    }

    try {
      sessionStorage.setItem(COOLDOWN_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }

    resetForm();
    setStatus({
      type: "ok",
      text: "Thank you! Your message has been received. We will review it shortly.",
    });
  };

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Contact Us
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Have a correction, review removal request, spam report, or partnership
          question? Send us a message using the form below or email us directly.
        </p>

        <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Email
            </div>
            <a
              href="mailto:contact@websitereviews.in"
              className="mt-1 inline-block font-semibold text-blue-600 hover:underline"
            >
              contact@websitereviews.in
            </a>
          </div>
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Response Time
            </div>
            <p className="mt-1 font-medium text-slate-800">
              Usually within 24–48 business hours
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          Send a Message
        </h2>

        <form onSubmit={handleSubmit} className="relative space-y-4">
          {/* Honeypot anti-spam field (hidden from real users) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
          >
            <label htmlFor="contact-company-fax">Leave this field empty</label>
            <input
              id="contact-company-fax"
              name="company_fax"
              type="text"
              tabIndex={-1}
              autoComplete="new-password"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Your Name *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul Verma"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Email Address *
              </label>
              <input
                type="email"
                required
                maxLength={150}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Subject *
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="General Inquiry">General Inquiry</option>
              <option value="Report Fake / Spam Review">
                Report Fake / Spam Review
              </option>
              <option value="Website Correction / Update">
                Website Correction / Update
              </option>
              <option value="Copyright / Takedown Request">
                Copyright / Takedown Request
              </option>
              <option value="Partnership / Advertising">
                Partnership / Advertising
              </option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Message *
            </label>
            <textarea
              required
              rows={5}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your question, correction, or review link here..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {status && (
            <div
              className={`rounded-lg border p-3 text-sm ${
                status.type === "err"
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {status.text}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? "Sending..." : "Send Message"}
          </button>
        </form>

        <p className="mt-4 text-xs text-slate-500">
          By submitting this form, you agree to our{" "}
          <Link href="/privacy-policy" className="text-blue-600 hover:underline">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/terms" className="text-blue-600 hover:underline">
            Terms &amp; Conditions
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
