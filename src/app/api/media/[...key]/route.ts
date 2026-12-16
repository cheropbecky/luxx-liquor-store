import { NextRequest, NextResponse } from "next/server";
import {
  sanitizeStorageKeySegments,
  storageService,
} from "@/server/storage/storageService";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ key: string[] }> },
) {
  const { key: rawSegments } = await context.params;
  const safeKey = sanitizeStorageKeySegments(rawSegments);
  if (!safeKey) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_KEY", message: "Invalid media key." } },
      { status: 400 },
    );
  }

  try {
    const obj = await storageService.getObject(safeKey);
    if (!obj) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Media object not found." } },
        { status: 404 },
      );
    }

    const bodyBuffer = Buffer.from(obj.bytes);
    return new NextResponse(bodyBuffer, {
      status: 200,
      headers: {
        "Content-Type": obj.contentType || "image/webp",
        "Content-Length": String(bodyBuffer.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[MediaProxy] Failed to read media object:", error);
    return NextResponse.json(
      { success: false, error: { code: "MEDIA_ERROR", message: "Unable to load media asset." } },
      { status: 500 },
    );
  }
}
