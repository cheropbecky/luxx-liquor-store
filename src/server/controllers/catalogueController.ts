import { NextRequest, NextResponse } from "next/server";
import { catalogueQuerySchema } from "@/lib/validators/catalogue";
import {
  getProductDetail,
  listCatalogueProducts,
  listCategories,
} from "@/server/services/catalogueService";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function getProductsController(req: NextRequest): Promise<NextResponse> {
  try {
    const searchParams = req.nextUrl.searchParams;
    const parsed = catalogueQuerySchema.parse({
      q: searchParams.get("q") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      sort: searchParams.get("sort") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });

    const [catalogue, categories] = await Promise.all([
      listCatalogueProducts(parsed),
      listCategories(),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        ...catalogue,
        categories,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function getProductBySlugController(slug: string): Promise<NextResponse> {
  try {
    const detail = await getProductDetail(slug);
    return NextResponse.json({
      success: true,
      data: detail,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
