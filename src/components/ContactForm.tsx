"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, AlertCircle, Send } from "lucide-react";
import {
  contactMessageSchema,
  type ContactMessageInput,
} from "@/lib/validators/engagement";

type ContactFieldErrors = Partial<Record<keyof ContactMessageInput, string>>;

export function ContactForm() {
  const [form, setForm] = useState<ContactMessageInput>({
    fullName: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const [fieldErrors, setFieldErrors] = useState<ContactFieldErrors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  function updateField<K extends keyof ContactMessageInput>(
    key: K,
    value: ContactMessageInput[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    if (status !== "idle") {
      setStatus("idle");
      setFeedback("");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;

    const parsed = contactMessageSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors: ContactFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ContactMessageInput | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setStatus("submitting");
    setFeedback("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json()) as {
        success?: boolean;
        message?: string;
        error?: {
          message?: string;
          details?: Record<string, string[]>;
        };
      };

      if (!response.ok || !payload.success) {
        if (payload.error?.details) {
          const serverErrors: ContactFieldErrors = {};
          for (const [k, msgs] of Object.entries(payload.error.details)) {
            if (msgs?.[0]) {
              serverErrors[k as keyof ContactMessageInput] = msgs[0];
            }
          }
          setFieldErrors(serverErrors);
        }
        setStatus("error");
        setFeedback(
          payload.error?.message ?? "Unable to send your message right now. Please try again.",
        );
        return;
      }

      setStatus("success");
      setFeedback(
        payload.message ??
          "Thank you for reaching out. Our Westlands concierge will respond within one business day.",
      );
      setForm({
        fullName: "",
        email: "",
        phone: "",
        subject: "",
        message: "",
      });
    } catch {
      setStatus("error");
      setFeedback("Network error while sending message. Please try again.");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="glass-panel rounded-2xl p-6 sm:p-8 space-y-5"
    >
      <div>
        <h2 className="font-display text-2xl font-semibold text-cream sm:text-3xl">
          Send a Note to Concierge
        </h2>
        <p className="mt-1.5 text-xs text-soft-grey">
          Inquire about private event pairings, corporate gifting, or custom Nairobi orders.
        </p>
      </div>

      {status === "success" && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-gold/40 bg-charcoal/80 p-4 text-xs text-cream"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {status === "error" && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-300/40 bg-charcoal/80 p-4 text-xs text-amber-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <div>
        <label htmlFor="contact-fullName" className="block text-xs font-medium text-cream">
          Full Name
        </label>
        <input
          id="contact-fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          value={form.fullName}
          onChange={(e) => updateField("fullName", e.target.value)}
          aria-invalid={Boolean(fieldErrors.fullName)}
          className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
          placeholder="Your full name"
        />
        {fieldErrors.fullName && (
          <p className="mt-1 text-xs text-amber-300">{fieldErrors.fullName}</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-email" className="block text-xs font-medium text-cream">
            Email Address
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
            placeholder="you@example.com"
          />
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-amber-300">{fieldErrors.email}</p>
          )}
        </div>

        <div>
          <label htmlFor="contact-phone" className="block text-xs font-medium text-cream">
            Phone (Optional)
          </label>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            aria-invalid={Boolean(fieldErrors.phone)}
            className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none tabular-nums"
            placeholder="0712345678"
          />
          {fieldErrors.phone && (
            <p className="mt-1 text-xs text-amber-300">{fieldErrors.phone}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className="block text-xs font-medium text-cream">
          Subject
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          required
          value={form.subject}
          onChange={(e) => updateField("subject", e.target.value)}
          aria-invalid={Boolean(fieldErrors.subject)}
          className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
          placeholder="Event curation, delivery window, or bottle recommendation"
        />
        {fieldErrors.subject && (
          <p className="mt-1 text-xs text-amber-300">{fieldErrors.subject}</p>
        )}
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-medium text-cream">
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          required
          value={form.message}
          onChange={(e) => updateField("message", e.target.value)}
          aria-invalid={Boolean(fieldErrors.message)}
          className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
          placeholder="Share how we can help..."
        />
        {fieldErrors.message && (
          <p className="mt-1 text-xs text-amber-300">{fieldErrors.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={status === "submitting"}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream disabled:opacity-60"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        <span>{status === "submitting" ? "Sending Message..." : "Send Message"}</span>
      </button>
    </form>
  );
}
