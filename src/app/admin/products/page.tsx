import { requireAdminPageSession } from "@/server/auth/session";
import {
  getAdminCategoriesList,
  getAdminProductsList,
} from "@/server/services/adminCatalogueService";
import { storageService } from "@/server/storage/storageService";
import { AdminShell } from "@/components/admin/AdminShell";
import { ProductsManager } from "@/components/admin/ProductsManager";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const session = await requireAdminPageSession();
  const [products, categories] = await Promise.all([
    getAdminProductsList({}),
    getAdminCategoriesList(),
  ]);

  return (
    <AdminShell adminEmail={session.email}>
      <ProductsManager
        initialProducts={products}
        categories={categories}
        storageConfigured={storageService.isConfigured()}
      />
    </AdminShell>
  );
}
