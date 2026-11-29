"use client";

import React, { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";

export function ContactCard() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [receiptId, setReceiptId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    try {
      const res = await fetch("/api/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          channel: "ui-systems",
          message,
          website,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setError(data?.error?.message ?? "Please check the highlighted fields.");
        if (data?.error?.details) setFieldErrors(data.error.details);
        return;
      }

      setReceiptId(data.receipt?.id ?? "SENT");
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="scroll-mt-24">
      <div className="glass-card mx-auto max-w-3xl rounded-3xl p-6 sm:p-8">
        <div className="text-center">
          <span className="accent-text text-xs font-semibold uppercase tracking-widest">
            Get In Touch
          </span>
          <h2 className="font-display mt-1 text-2xl font-bold text-white sm:text-3xl">
            Send a message through the Vercel backend
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Protected by input validation, spam filtering, and rate limiting.
          </p>
        </div>

        {receiptId ? (
          <div className="glass-subcard mt-6 rounded-2xl p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            <h3 className="font-display mt-3 text-lg font-bold text-white">Message Sent!</h3>
            <p className="mt-1 text-sm text-slate-400">
              Confirmation ID: <span className="font-mono-tech text-white">{receiptId}</span>
            </p>
            <button
              type="button"
              onClick={() => setReceiptId(null)}
              className="glass-pill mt-4 rounded-full px-4 py-2 text-xs font-semibold text-white"
            >
              Send another message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              className="hidden"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">Your Name</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Vance"
                  className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/30 focus:outline-none"
                />
                {fieldErrors.name && (
                  <p className="text-xs text-rose-400">{fieldErrors.name}</p>
                )}
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">Email Address</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/30 focus:outline-none"
                />
                {fieldErrors.email && (
                  <p className="text-xs text-rose-400">{fieldErrors.email}</p>
                )}
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Message</span>
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what you think about the UI showcase..."
                className="w-full rounded-2xl border border-white/10 bg-black/30 p-4 text-sm text-white placeholder-slate-500 focus:border-white/30 focus:outline-none"
              />
              {fieldErrors.message && (
                <p className="text-xs text-rose-400">{fieldErrors.message}</p>
              )}
            </label>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="accent-bg inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-slate-950 transition-transform hover:scale-[1.01] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? "Sending..." : "Send Message"}</span>
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
