import { revalidatePath, revalidateTag } from "next/cache";
import {
  findAdminCustomerDetail,
  findAdminOrderById,
  listAdminCustomers,
  listAdminOrders,
  transitionAdminOrderStatus,
  type AdminCustomerDetail,
  type AdminCustomerSummary,
  type AdminOrderDetail,
  type AdminOrderSummary,
} from "@/server/repositories/adminOrderRepository";
import type { AdminOrderUpdateInput } from "@/lib/validators/admin";
import { NotFoundError } from "@/server/errors/AppError";

export async function getAdminOrders(filters: {
  status?: string;
  q?: string;
}): Promise<AdminOrderSummary[]> {
  return listAdminOrders(filters);
}

export async function getAdminOrderDetail(id: number): Promise<AdminOrderDetail> {
  const order = await findAdminOrderById(id);
  if (!order) {
    throw new NotFoundError("Order not found.");
  }
  return order;
}

export async function updateAdminOrder(
  id: number,
  input: AdminOrderUpdateInput,
): Promise<AdminOrderDetail> {
  const { order, stockRestored } = await transitionAdminOrderStatus(id, input);

  if (stockRestored) {
    revalidateTag("products");
    revalidatePath("/");
    revalidatePath("/shop");
  }

  return order;
}

export async function getAdminCustomers(q?: string): Promise<AdminCustomerSummary[]> {
  return listAdminCustomers(q);
}

export async function getAdminCustomerDetail(id: number): Promise<AdminCustomerDetail> {
  const customer = await findAdminCustomerDetail(id);
  if (!customer) {
    throw new NotFoundError("Customer not found.");
  }
  return customer;
}
