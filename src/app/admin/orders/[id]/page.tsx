import { notFound } from "next/navigation";
import { requireAdminPageSession } from "@/server/auth/session";
import { getAdminOrderDetail } from "@/server/services/adminOrderService";
import { NotFoundError } from "@/server/errors/AppError";
import { AdminShell } from "@/components/admin/AdminShell";
import { OrderDetailManager } from "@/components/admin/OrderDetailManager";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage(context: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAdminPageSession();
  const { id: rawId } = await context.params;
  const orderId = Number(rawId);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    notFound();
  }

  let order;
  try {
    order = await getAdminOrderDetail(orderId);
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }

  return (
    <AdminShell adminEmail={session.email}>
      <OrderDetailManager initialOrder={order} />
    </AdminShell>
  );
}
