"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { newsletterSchema } from "@/lib/validators/engagement";

export function NewsletterSignup() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = newsletterSchema.safeParse({ email });
    if (!parsed.success) {
      setStatus("error");
      setMessage(parsed.error.issues[0]?.message ?? "Invalid email address.");
      return;
    }

    setStatus("submitting");
    setMessage("");

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: parsed.data.email }),
      });

      const payload = (await response.json()) as {
        success?: boolean;
        message?: string;
        error?: { message?: string };
      };

      if (!response.ok || !payload.success) {
        setStatus("error");
        setMessage(payload.error?.message ?? "Could not subscribe right now. Please try again.");
        return;
      }

      setStatus("success");
      setMessage(payload.message ?? "You are on the cellar list for new small-batch releases.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Network error while subscribing. Please try again.");
    }
  }

  return (
    <div className="glass-panel rounded-2xl p-8 sm:p-12">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-soft-grey">
          The Cellar Dispatch
        </p>
        <h2 className="mt-3 font-display text-3xl font-semibold text-cream sm:text-4xl text-balance">
          First pour on seasonal botanical releases
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-soft-grey">
          Receive quiet dispatches on limited Kenyan single-estate infusions, tasting
          evenings in Westlands, and zero-proof pairing notes.
        </p>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-stretch"
        >
          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>
          <input
            id="newsletter-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status !== "idle") {
                setStatus("idle");
                setMessage("");
              }
            }}
            placeholder="you@example.com"
            className="flex-1 rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/70 focus:border-gold focus:outline-none"
          />
          <button
            type="submit"
            disabled={status === "submitting"}
            className="inline-flex items-center justify-center gap-2 rounded-sm bg-gold px-6 py-3 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <span>{status === "submitting" ? "Joining..." : "Join List"}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        {status === "success" && (
          <p
            role="status"
            className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-cream"
          >
            <CheckCircle2 className="h-4 w-4 text-gold" aria-hidden="true" />
            <span>{message}</span>
          </p>
        )}

        {status === "error" && (
          <p role="alert" className="mt-4 text-xs font-medium text-amber-300">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
