import { NextRequest, NextResponse } from "next/server";
import { requireAdminApiSession } from "@/server/auth/session";
import { ValidationError } from "@/server/errors/AppError";
import {
  adminCategoryCreateSchema,
  adminCategoryUpdateSchema,
  adminMessageUpdateSchema,
  adminOrderUpdateSchema,
  adminProductCreateSchema,
  adminProductUpdateSchema,
} from "@/lib/validators/admin";
import {
  createAdminCategory,
  createAdminProduct,
  deleteAdminCategory,
  deleteAdminProduct,
  getAdminCategoriesList,
  getAdminProduct,
  getAdminProductsList,
  updateAdminCategory,
  updateAdminProduct,
} from "@/server/services/adminCatalogueService";
import {
  getAdminCustomerDetail,
  getAdminCustomers,
  getAdminOrderDetail,
  getAdminOrders,
  updateAdminOrder,
} from "@/server/services/adminOrderService";
import {
  getAdminEngagementData,
  setAdminMessageReadState,
} from "@/server/services/adminEngagementService";
import { processAndUploadAdminImage } from "@/server/services/adminUploadService";

function parsePositiveId(raw: string, label = "ID"): number {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new ValidationError(`Invalid ${label}.`);
  }
  return num;
}

async function parseJsonBody(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON.");
  }
}

export async function handleAdminListProducts(request: NextRequest) {
  await requireAdminApiSession(request, { checkCsrf: false });
  const params = request.nextUrl.searchParams;
  const q = params.get("q") ?? undefined;
  const categoryIdRaw = params.get("categoryId");
  const categoryId = categoryIdRaw ? parsePositiveId(categoryIdRaw, "categoryId") : undefined;
  const statusParam = params.get("status");
  const status =
    statusParam === "active" ||
    statusParam === "inactive" ||
    statusParam === "low_stock"
      ? statusParam
      : "all";

  const products = await getAdminProductsList({ q, categoryId, status });
  return NextResponse.json({ success: true, data: products });
}

export async function handleAdminGetProduct(request: NextRequest, rawId: string) {
  await requireAdminApiSession(request, { checkCsrf: false });
  const id = parsePositiveId(rawId, "product ID");
  const product = await getAdminProduct(id);
  return NextResponse.json({ success: true, data: product });
}

export async function handleAdminCreateProduct(request: NextRequest) {
  await requireAdminApiSession(request);
  const body = await parseJsonBody(request);
  const parsed = adminProductCreateSchema.safeParse(body);
  if (!parsed.success) {
    throw new ValidationError("Invalid product details.", parsed.error.flatten().fieldErrors);
  }
  const created = await createAdminProduct(parsed.data);
  return NextResponse.json({ success: true, data: created }, { status: 201 });
}

export async function handleAdminUpdateProduct(request: NextRequest, rawId: string) {
  await requireAdminApiSession(request);
  const id = parsePositiveId(rawId, "product ID");
  const body = await parseJsonBody(request);
  const parsed = adminProductUpdateSchema.safeParse(body);
  if (!parsed.success) {
    throw new ValidationError("Invalid product update.", parsed.error.flatten().fieldErrors);
  }
  const updated = await updateAdminProduct(id, parsed.data);
  return NextResponse.json({ success: true, data: updated });
}

export async function handleAdminDeleteProduct(request: NextRequest, rawId: string) {
  await requireAdminApiSession(request);
  const id = parsePositiveId(rawId, "product ID");
  const result = await deleteAdminProduct(id);
  return NextResponse.json({ success: true, data: result });
}

export async function handleAdminListCategories(request: NextRequest) {
  await requireAdminApiSession(request, { checkCsrf: false });
  const categories = await getAdminCategoriesList();
  return NextResponse.json({ success: true, data: categories });
}

export async function handleAdminCreateCategory(request: NextRequest) {
  await requireAdminApiSession(request);
  const body = await parseJsonBody(request);
  const parsed = adminCategoryCreateSchema.safeParse(body);
  if (!parsed.success) {
    throw new ValidationError("Invalid category details.", parsed.error.flatten().fieldErrors);
  }
  const created = await createAdminCategory(parsed.data);
  return NextResponse.json({ success: true, data: created }, { status: 201 });
}

export async function handleAdminUpdateCategory(request: NextRequest, rawId: string) {
  await requireAdminApiSession(request);
  const id = parsePositiveId(rawId, "category ID");
  const body = await parseJsonBody(request);
  const parsed = adminCategoryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    throw new ValidationError("Invalid category update.", parsed.error.flatten().fieldErrors);
  }
  const updated = await updateAdminCategory(id, parsed.data);
  return NextResponse.json({ success: true, data: updated });
}

export async function handleAdminDeleteCategory(request: NextRequest, rawId: string) {
  await requireAdminApiSession(request);
  const id = parsePositiveId(rawId, "category ID");
  const result = await deleteAdminCategory(id);
  return NextResponse.json({ success: true, data: result });
}

export async function handleAdminListOrders(request: NextRequest) {
  await requireAdminApiSession(request, { checkCsrf: false });
  const params = request.nextUrl.searchParams;
  const status = params.get("status") ?? undefined;
  const q = params.get("q") ?? undefined;
  const orders = await getAdminOrders({ status, q });
  return NextResponse.json({ success: true, data: orders });
}

export async function handleAdminGetOrder(request: NextRequest, rawId: string) {
  await requireAdminApiSession(request, { checkCsrf: false });
  const id = parsePositiveId(rawId, "order ID");
  const order = await getAdminOrderDetail(id);
  return NextResponse.json({ success: true, data: order });
}

export async function handleAdminUpdateOrder(request: NextRequest, rawId: string) {
  await requireAdminApiSession(request);
  const id = parsePositiveId(rawId, "order ID");
  const body = await parseJsonBody(request);
  const parsed = adminOrderUpdateSchema.safeParse(body);
  if (!parsed.success) {
    throw new ValidationError("Invalid order update.", parsed.error.flatten().fieldErrors);
  }
  const updated = await updateAdminOrder(id, parsed.data);
  return NextResponse.json({ success: true, data: updated });
}

export async function handleAdminListCustomers(request: NextRequest) {
  await requireAdminApiSession(request, { checkCsrf: false });
  const q = request.nextUrl.searchParams.get("q") ?? undefined;
  const customers = await getAdminCustomers(q);
  return NextResponse.json({ success: true, data: customers });
}

export async function handleAdminGetCustomer(request: NextRequest, rawId: string) {
  await requireAdminApiSession(request, { checkCsrf: false });
  const id = parsePositiveId(rawId, "customer ID");
  const customer = await getAdminCustomerDetail(id);
  return NextResponse.json({ success: true, data: customer });
}

export async function handleAdminListEngagement(request: NextRequest) {
  await requireAdminApiSession(request, { checkCsrf: false });
  const filterParam = request.nextUrl.searchParams.get("filter");
  const filter =
    filterParam === "unread" || filterParam === "read" ? filterParam : "all";
  const data = await getAdminEngagementData(filter);
  return NextResponse.json({ success: true, data });
}

export async function handleAdminUpdateMessage(request: NextRequest, rawId: string) {
  await requireAdminApiSession(request);
  const id = parsePositiveId(rawId, "message ID");
  const body = await parseJsonBody(request);
  const parsed = adminMessageUpdateSchema.safeParse(body);
  if (!parsed.success) {
    throw new ValidationError("Invalid message update.", parsed.error.flatten().fieldErrors);
  }
  const updated = await setAdminMessageReadState(id, parsed.data.isRead);
  return NextResponse.json({ success: true, data: updated });
}

export async function handleAdminUploadImage(request: NextRequest) {
  await requireAdminApiSession(request);
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    throw new ValidationError("Request must use multipart/form-data.");
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    throw new ValidationError("Select an image file to upload.");
  }

  const folderRaw = formData.get("folder");
  const folder = folderRaw === "categories" ? "categories" : "products";

  const result = await processAndUploadAdminImage({ file, folder });
  return NextResponse.json({ success: true, data: result }, { status: 201 });
}
