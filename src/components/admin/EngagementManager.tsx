"use client";

import { useState } from "react";
import { Mail, Check, Copy } from "lucide-react";
import type {
  AdminContactMessage,
  AdminNewsletterSubscriber,
} from "@/server/repositories/adminEngagementRepository";

interface EngagementManagerProps {
  initialMessages: AdminContactMessage[];
  initialSubscribers: AdminNewsletterSubscriber[];
}

export function EngagementManager({
  initialMessages,
  initialSubscribers,
}: EngagementManagerProps) {
  const [tab, setTab] = useState<"messages" | "subscribers">("messages");
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [messages, setMessages] = useState<AdminContactMessage[]>(initialMessages);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const unreadCount = messages.filter((m) => !m.isRead).length;
  const visibleMessages = messages.filter((m) => {
    if (filter === "unread") return !m.isRead;
    if (filter === "read") return m.isRead;
    return true;
  });

  async function toggleRead(message: AdminContactMessage) {
    setBusyId(message.id);
    try {
      const response = await fetch(`/api/admin/messages/${message.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isRead: !message.isRead }),
      });
      const payload = (await response.json()) as {
        success?: boolean;
        data?: AdminContactMessage;
      };
      if (response.ok && payload.success && payload.data) {
        const updated = payload.data;
        setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleCopySubscribers() {
    const list = initialSubscribers.map((s) => s.email).join(", ");
    if (!list) return;
    await navigator.clipboard.writeText(list);
    setCopiedAll(true);
    window.setTimeout(() => setCopiedAll(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-gold/20 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
            Concierge Inbox &amp; Dispatch List
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-cream sm:text-4xl">
            Messages &amp; Subscribers
          </h1>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("messages")}
            className={`rounded-sm border px-4 py-2 text-xs font-semibold transition-colors ${
              tab === "messages"
                ? "border-gold bg-gold text-charcoal"
                : "border-gold/25 bg-warm-black text-cream hover:border-gold"
            }`}
          >
            Contact Messages ({unreadCount} unread)
          </button>
          <button
            type="button"
            onClick={() => setTab("subscribers")}
            className={`rounded-sm border px-4 py-2 text-xs font-semibold transition-colors ${
              tab === "subscribers"
                ? "border-gold bg-gold text-charcoal"
                : "border-gold/25 bg-warm-black text-cream hover:border-gold"
            }`}
          >
            Newsletter ({initialSubscribers.length})
          </button>
        </div>
      </div>

      {tab === "messages" ? (
        <div className="space-y-4">
          <div className="flex gap-2">
            {(["all", "unread", "read"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-sm border px-3 py-1.5 text-xs capitalize transition-colors ${
                  filter === f
                    ? "border-gold bg-gold/15 font-semibold text-gold"
                    : "border-gold/20 text-soft-grey hover:text-cream"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {visibleMessages.length === 0 ? (
            <div className="glass-surface rounded-xl p-10 text-center text-sm text-soft-grey">
              No contact messages in this view.
            </div>
          ) : (
            <div className="space-y-4">
              {visibleMessages.map((msg) => (
                <article
                  key={msg.id}
                  className={`glass-surface rounded-xl p-6 ${
                    !msg.isRead ? "border-l-2 border-l-gold" : ""
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-gold" aria-hidden="true" />
                        <h2 className="font-display text-xl font-semibold text-cream">
                          {msg.subject}
                        </h2>
                        {!msg.isRead && (
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-gold">
                            · Unread
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-soft-grey">
                        From <strong className="text-cream">{msg.fullName}</strong> ({msg.email}
                        {msg.phone ? ` · ${msg.phone}` : ""}) ·{" "}
                        {new Date(msg.createdAt).toLocaleString("en-KE", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === msg.id}
                      onClick={() => toggleRead(msg)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gold/35 px-3.5 py-1.5 text-xs font-medium text-cream hover:border-gold hover:text-gold disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{msg.isRead ? "Mark Unread" : "Mark Read"}</span>
                    </button>
                  </div>

                  <p className="mt-4 whitespace-pre-line border-t border-gold/15 pt-4 text-sm leading-relaxed text-cream/90">
                    {msg.message}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="glass-surface overflow-hidden rounded-xl">
          <div className="flex items-center justify-between border-b border-gold/20 px-6 py-4">
            <p className="text-xs text-soft-grey tabular-nums">
              {initialSubscribers.length} verified newsletter subscriber(s)
            </p>
            {initialSubscribers.length > 0 && (
              <button
                type="button"
                onClick={handleCopySubscribers}
                className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 px-3.5 py-1.5 text-xs font-medium text-cream hover:border-gold hover:text-gold"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copiedAll ? "Copied Emails" : "Copy All Emails"}</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gold/20 bg-warm-black/60 text-xs uppercase text-soft-grey">
                <tr>
                  <th className="px-6 py-3 font-medium">Email Address</th>
                  <th className="px-6 py-3 text-right font-medium">Subscribed On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/10">
                {initialSubscribers.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-6 py-10 text-center text-sm text-soft-grey">
                      No newsletter subscribers yet.
                    </td>
                  </tr>
                ) : (
                  initialSubscribers.map((sub) => (
                    <tr key={sub.id} className="hover:bg-warm-black/40">
                      <td className="px-6 py-3 font-medium text-cream">{sub.email}</td>
                      <td className="px-6 py-3 text-right text-xs text-soft-grey tabular-nums">
                        {new Date(sub.createdAt).toLocaleDateString("en-KE", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
