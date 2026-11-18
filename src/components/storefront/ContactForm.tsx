"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";

export function ContactForm() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 700);
  };

  if (submitted) {
    return (
      <div className="py-12 text-center space-y-3">
        <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
        <h3 className="text-lg font-bold text-stone-900">Message Received!</h3>
        <p className="text-xs text-stone-500 max-w-xs mx-auto">
          Thank you for reaching out. One of our team members will respond within 2-4 hours.
        </p>
        <button
          onClick={() => setSubmitted(false)}
          className="text-xs text-brand font-semibold hover:underline pt-2 block mx-auto"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wider pb-2 border-b border-stone-100">
        Send a Message
      </h2>

      <div>
        <label className="block text-xs font-semibold text-stone-700 mb-1">
          Your Name *
        </label>
        <input
          type="text"
          required
          placeholder="e.g. Chioma Okeke"
          className="w-full px-3 py-2 text-xs rounded border border-stone-300 focus:border-brand outline-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Email Address *
          </label>
          <input
            type="email"
            required
            placeholder="chioma@example.com"
            className="w-full px-3 py-2 text-xs rounded border border-stone-300 focus:border-brand outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Phone (WhatsApp)
          </label>
          <input
            type="tel"
            placeholder="0802 000 0000"
            className="w-full px-3 py-2 text-xs rounded border border-stone-300 focus:border-brand outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-stone-700 mb-1">
          Message *
        </label>
        <textarea
          rows={4}
          required
          placeholder="How can we help you today?"
          className="w-full px-3 py-2 text-xs rounded border border-stone-300 focus:border-brand outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 px-4 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded transition shadow-sm disabled:opacity-50"
      >
        {loading ? "Sending..." : "Submit Inquiry"}
      </button>
    </form>
  );
}
