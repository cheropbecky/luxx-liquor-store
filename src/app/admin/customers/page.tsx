import { requireAdminPageSession } from "@/server/auth/session";
import { getAdminCustomers } from "@/server/services/adminOrderService";
import { AdminShell } from "@/components/admin/AdminShell";
import { CustomersManager } from "@/components/admin/CustomersManager";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const session = await requireAdminPageSession();
  const customers = await getAdminCustomers();

  return (
    <AdminShell adminEmail={session.email}>
      <CustomersManager initialCustomers={customers} />
    </AdminShell>
  );
}
