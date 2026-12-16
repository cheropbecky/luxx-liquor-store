import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/server/errors/AppError";

interface PgErrorShape {
  code?: string;
  constraint?: string;
}

function isPgError(error: unknown): error is PgErrorShape {
  return typeof error === "object" && error !== null && "code" in error;
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Please review the submitted fields.",
          details: error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    );
  }

  if (error instanceof AppError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      },
      { status: error.statusCode },
    );
  }

  if (isPgError(error)) {
    if (error.code === "23505") {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "CONFLICT",
            message: "A record with that value already exists.",
          },
        },
        { status: 409 },
      );
    }
    if (error.code === "23503" || error.code === "23514") {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_REFERENCE",
            message: "The submitted data violates a data integrity constraint.",
          },
        },
        { status: 400 },
      );
    }
  }

  if (process.env.NODE_ENV !== "production") {
    console.error("[API Error]", error);
  } else {
    console.error("[API Error]", error instanceof Error ? error.message : "Unknown error");
  }

  return NextResponse.json(
    {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred. Please try again.",
      },
    },
    { status: 500 },
  );
}
