"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, AlertCircle } from "lucide-react";
import { adminLoginSchema } from "@/lib/validators/auth";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    const parsed = adminLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your credentials.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json()) as {
        success?: boolean;
        error?: { message?: string };
      };

      if (!response.ok || !payload.success) {
        setError(payload.error?.message ?? "Invalid email or password.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="-mt-20 mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <div className="glass-panel rounded-2xl p-8 sm:p-10">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
          <Lock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          <span>Luxx Cellar Administration</span>
        </div>

        <h1 className="mt-3 font-display text-4xl font-semibold text-cream">
          Admin Sign In
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-soft-grey">
          Sign in with your administrator credentials created via{" "}
          <code className="text-cream">npm run admin:create</code>.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 rounded-xl border border-amber-300/40 bg-warm-black p-3.5 text-xs text-amber-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-cream">
              Email Address
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
              placeholder="admin@luxxbotanicals.com"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-medium text-cream"
            >
              Password
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
              placeholder="••••••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-gold px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream disabled:opacity-60"
          >
            {submitting ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 border-t border-gold/15 pt-5 text-center">
          <Link
            href="/"
            className="text-xs text-soft-grey underline decoration-gold/40 underline-offset-4 hover:text-cream"
          >
            Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
