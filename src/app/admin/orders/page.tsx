import { requireAdminPageSession } from "@/server/auth/session";
import { getAdminOrders } from "@/server/services/adminOrderService";
import { AdminShell } from "@/components/admin/AdminShell";
import { OrdersManager } from "@/components/admin/OrdersManager";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const session = await requireAdminPageSession();
  const orders = await getAdminOrders({});

  return (
    <AdminShell adminEmail={session.email}>
      <OrdersManager initialOrders={orders} />
    </AdminShell>
  );
}
