import { NextRequest, NextResponse } from "next/server";
import {
  cartValidateRequestSchema,
  createOrderRequestSchema,
  orderTrackRequestSchema,
} from "@/lib/validators/checkout";
import {
  placeOrder,
  trackOrder,
  validateCartAgainstServer,
} from "@/server/services/orderService";
import { enforceRateLimit, getClientIp } from "@/server/middleware/rateLimit";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function validateCartController(request: NextRequest): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = cartValidateRequestSchema.parse(body);
    const result = await validateCartAgainstServer(parsed);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function createOrderController(request: NextRequest): Promise<NextResponse> {
  try {
    const ip = getClientIp(request);
    await enforceRateLimit({
      key: `orders:${ip}`,
      maxRequests: 10,
      windowSeconds: 300,
    });

    const body: unknown = await request.json();
    const parsed = createOrderRequestSchema.parse(body);
    const confirmation = await placeOrder(parsed);

    return NextResponse.json(
      {
        success: true,
        data: confirmation,
      },
      { status: confirmation.idempotentReplay ? 200 : 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function trackOrderController(request: NextRequest): Promise<NextResponse> {
  try {
    const ip = getClientIp(request);
    await enforceRateLimit({
      key: `track:${ip}`,
      maxRequests: 20,
      windowSeconds: 300,
    });

    const body: unknown = await request.json();
    const parsed = orderTrackRequestSchema.parse(body);
    const result = await trackOrder(parsed);

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return handleApiError(error);
  }
}
