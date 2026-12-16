import { requireAdminPageSession } from "@/server/auth/session";
import { getAdminCategoriesList } from "@/server/services/adminCatalogueService";
import { storageService } from "@/server/storage/storageService";
import { AdminShell } from "@/components/admin/AdminShell";
import { CategoriesManager } from "@/components/admin/CategoriesManager";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const session = await requireAdminPageSession();
  const categories = await getAdminCategoriesList();

  return (
    <AdminShell adminEmail={session.email}>
      <CategoriesManager
        initialCategories={categories}
        storageConfigured={storageService.isConfigured()}
      />
    </AdminShell>
  );
}
