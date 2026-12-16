import { NextRequest, NextResponse } from "next/server";
import {
  contactMessageSchema,
  newsletterSchema,
} from "@/lib/validators/engagement";
import {
  submitContactMessage,
  subscribeToNewsletter,
} from "@/server/services/engagementService";
import { enforceRateLimit, getClientIp } from "@/server/middleware/rateLimit";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function submitContactController(
  request: NextRequest,
): Promise<NextResponse> {
  try {
    const ip = getClientIp(request);
    await enforceRateLimit({
      key: `contact:${ip}`,
      maxRequests: 5,
      windowSeconds: 600,
    });

    const body: unknown = await request.json();
    const parsed = contactMessageSchema.parse(body);
    const result = await submitContactMessage(parsed);

    return NextResponse.json(
      {
        success: true,
        message: result.message,
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function subscribeNewsletterController(
  request: NextRequest,
): Promise<NextResponse> {
  try {
    const ip = getClientIp(request);
    await enforceRateLimit({
      key: `newsletter:${ip}`,
      maxRequests: 8,
      windowSeconds: 600,
    });

    const body: unknown = await request.json();
    const parsed = newsletterSchema.parse(body);
    const result = await subscribeToNewsletter(parsed.email);

    return NextResponse.json(
      {
        success: true,
        message: result.message,
        data: result,
      },
      { status: result.alreadySubscribed ? 200 : 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
