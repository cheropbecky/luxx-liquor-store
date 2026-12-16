import crypto from "node:crypto";
import sharp, { type Metadata } from "sharp";
import { ValidationError } from "@/server/errors/AppError";
import { storageService } from "@/server/storage/storageService";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const ALLOWED_SHARP_FORMATS = new Set(["jpeg", "png", "webp", "avif"]);

export interface UploadedImageResult {
  key: string;
  url: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export async function processAndUploadAdminImage(params: {
  file: File;
  folder: "products" | "categories";
}): Promise<UploadedImageResult> {
  const { file, folder } = params;

  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new ValidationError(
      "Unsupported file type. Upload a JPEG, PNG, WebP, or AVIF image.",
    );
  }

  if (file.size <= 0) {
    throw new ValidationError("Uploaded file is empty.");
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ValidationError("Image exceeds the 5 MB upload limit.");
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());

  let metadata: Metadata;
  try {
    metadata = await sharp(rawBuffer).metadata();
  } catch {
    throw new ValidationError("Invalid or corrupted image file.");
  }

  if (!metadata.format || !ALLOWED_SHARP_FORMATS.has(metadata.format)) {
    throw new ValidationError(
      "File content does not match a supported raster image format (JPEG, PNG, WebP, AVIF).",
    );
  }

  // Auto-orient, resize to max 1200px, strip EXIF metadata, and convert to WebP
  const { data: webpBuffer, info } = await sharp(rawBuffer)
    .rotate()
    .resize(1200, 1200, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toBuffer({ resolveWithObject: true });

  const key = `${folder}/${Date.now()}-${crypto.randomUUID()}.webp`;
  const uploaded = await storageService.uploadImage({
    key,
    buffer: webpBuffer,
    contentType: "image/webp",
  });

  return {
    key: uploaded.key,
    url: uploaded.url,
    width: info.width,
    height: info.height,
    sizeBytes: info.size,
  };
}
