import { requireAdminPageSession } from "@/server/auth/session";
import { getAdminEngagementData } from "@/server/services/adminEngagementService";
import { AdminShell } from "@/components/admin/AdminShell";
import { EngagementManager } from "@/components/admin/EngagementManager";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  const session = await requireAdminPageSession();
  const { messages, subscribers } = await getAdminEngagementData("all");

  return (
    <AdminShell adminEmail={session.email}>
      <EngagementManager
        initialMessages={messages}
        initialSubscribers={subscribers}
      />
    </AdminShell>
  );
}
