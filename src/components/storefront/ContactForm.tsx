"use client";

import React, { useState } from "react";
import { CheckCircle2, Mail, MessageSquare } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface ContactFormProps {
  whatsappNumber: string;
  brandName: string;
  supportEmail: string;
}

export function ContactForm({ whatsappNumber, brandName, supportEmail }: ContactFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const formattedMessage = `Hello ${brandName}, my name is ${name.trim()} (${email.trim()}${
    phone.trim() ? `, ${phone.trim()}` : ""
  }).\n\nInquiry:\n${message.trim()}`;

  const whatsappHref =
    name.trim() && message.trim()
      ? buildWhatsAppUrl(whatsappNumber, formattedMessage)
      : buildWhatsAppUrl(whatsappNumber, `Hello ${brandName}, I have a fragrance inquiry.`);

  const mailtoHref = `mailto:${supportEmail}?subject=${encodeURIComponent(
    `Fragrance Inquiry from ${name.trim() || "Customer"}`
  )}&body=${encodeURIComponent(formattedMessage)}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  const reset = () => {
    setName("");
    setEmail("");
    setPhone("");
    setMessage("");
    setSubmitted(false);
  };

  if (submitted) {
    return (
      <div className="py-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/80 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-stone-900">Your Message Is Ready</h3>
          <p className="text-xs text-stone-600 max-w-xs mx-auto leading-relaxed">
            Choose how you would like to send your inquiry directly to our fragrance concierge for the fastest reply.
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 liquid-glass-button text-white text-xs font-semibold rounded-full flex items-center justify-center gap-2 transition"
          >
            <MessageSquare className="w-4 h-4" /> Send Instantly via WhatsApp
          </a>
          <a
            href={mailtoHref}
            className="w-full py-2.5 px-4 liquid-glass-pill text-stone-800 hover:text-brand text-xs font-semibold rounded-full flex items-center justify-center gap-2 transition"
          >
            <Mail className="w-4 h-4" /> Open in Email App
          </a>
          <button
            type="button"
            onClick={reset}
            className="text-xs text-stone-500 hover:text-brand font-semibold pt-2 block mx-auto"
          >
            Write Another Message
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-sm font-bold text-stone-900 uppercase tracking-[0.12em] pb-2.5 border-b border-stone-200/70">
        Send a Message
      </h2>

      <div>
        <label className="block text-xs font-bold text-stone-700 mb-1.5">Your Name *</label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Chioma Okeke"
          className="w-full px-3.5 py-2.5 text-xs rounded-xl liquid-glass-input outline-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1.5">Email Address *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="chioma@example.com"
            className="w-full px-3.5 py-2.5 text-xs rounded-xl liquid-glass-input outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1.5">Phone (WhatsApp)</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0802 000 0000"
            className="w-full px-3.5 py-2.5 text-xs rounded-xl liquid-glass-input outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-stone-700 mb-1.5">Message *</label>
        <textarea
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ask us about fragrance notes, longevity, gift sets, or delivery..."
          className="w-full px-3.5 py-2.5 text-xs rounded-xl liquid-glass-input outline-none"
        />
      </div>

      <button
        type="submit"
        className="w-full py-3 px-4 liquid-glass-button text-white text-xs font-semibold rounded-full transition"
      >
        Prepare Message
      </button>
    </form>
  );
}
