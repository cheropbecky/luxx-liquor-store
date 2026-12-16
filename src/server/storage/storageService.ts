import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getServerEnv } from "@/server/env";
import { ServiceUnavailableError } from "@/server/errors/AppError";

export interface StorageObjectData {
  bytes: Uint8Array;
  contentType: string;
  contentLength?: number;
}

export interface StorageService {
  isConfigured(): boolean;
  uploadImage(params: {
    key: string;
    buffer: Buffer;
    contentType: string;
  }): Promise<{ key: string; url: string }>;
  getObject(key: string): Promise<StorageObjectData | null>;
  deleteObject(key: string): Promise<void>;
}

const MEDIA_PREFIX = "/api/media/";
const SAFE_KEY_SEGMENT_REGEX = /^[a-zA-Z0-9._-]+$/;

export function sanitizeStorageKeySegments(segments: string[]): string | null {
  if (segments.length < 2 || segments.length > 4) {
    return null;
  }

  for (const segment of segments) {
    if (
      !segment ||
      segment === "." ||
      segment === ".." ||
      !SAFE_KEY_SEGMENT_REGEX.test(segment)
    ) {
      return null;
    }
  }

  const folder = segments[0];
  if (folder !== "products" && folder !== "categories") {
    return null;
  }

  return segments.join("/");
}

export function extractManagedMediaKey(imageUrl: string | null | undefined): string | null {
  if (!imageUrl || !imageUrl.startsWith(MEDIA_PREFIX)) {
    return null;
  }
  const raw = imageUrl.slice(MEDIA_PREFIX.length);
  const segments = raw.split("/").filter(Boolean);
  return sanitizeStorageKeySegments(segments);
}

class NeonObjectStorageService implements StorageService {
  private client: S3Client | null = null;

  private getConfig() {
    const env = getServerEnv();
    return {
      endpoint: env.OBJECT_STORAGE_ENDPOINT?.trim() ?? "",
      region: env.OBJECT_STORAGE_REGION?.trim() || "eu-central-1",
      bucket: env.OBJECT_STORAGE_BUCKET?.trim() ?? "",
      accessKeyId: env.OBJECT_STORAGE_ACCESS_KEY_ID?.trim() ?? "",
      secretAccessKey: env.OBJECT_STORAGE_SECRET_ACCESS_KEY?.trim() ?? "",
    };
  }

  isConfigured(): boolean {
    const cfg = this.getConfig();
    return Boolean(
      cfg.endpoint && cfg.bucket && cfg.accessKeyId && cfg.secretAccessKey,
    );
  }

  private getClient(): { client: S3Client; bucket: string } {
    const cfg = this.getConfig();
    if (!cfg.endpoint || !cfg.bucket || !cfg.accessKeyId || !cfg.secretAccessKey) {
      throw new ServiceUnavailableError(
        "Neon Object Storage is not configured. Add OBJECT_STORAGE_* credentials to .env.local.",
      );
    }

    if (!this.client) {
      this.client = new S3Client({
        endpoint: cfg.endpoint,
        region: cfg.region,
        forcePathStyle: true,
        requestChecksumCalculation: "WHEN_REQUIRED",
        credentials: {
          accessKeyId: cfg.accessKeyId,
          secretAccessKey: cfg.secretAccessKey,
        },
      });
    }

    return { client: this.client, bucket: cfg.bucket };
  }

  async uploadImage(params: {
    key: string;
    buffer: Buffer;
    contentType: string;
  }): Promise<{ key: string; url: string }> {
    const { client, bucket } = this.getClient();

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: params.key,
        Body: params.buffer,
        ContentType: params.contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );

    return {
      key: params.key,
      url: `${MEDIA_PREFIX}${params.key}`,
    };
  }

  async getObject(key: string): Promise<StorageObjectData | null> {
    if (!this.isConfigured()) {
      return null;
    }

    const { client, bucket } = this.getClient();
    try {
      const response = await client.send(
        new GetObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
      );

      if (!response.Body) {
        return null;
      }

      const bytes = await response.Body.transformToByteArray();
      return {
        bytes,
        contentType: response.ContentType || "image/webp",
        contentLength: response.ContentLength,
      };
    } catch (error) {
      const errName = error instanceof Error ? error.name : "";
      if (errName === "NoSuchKey" || errName === "NotFound") {
        return null;
      }
      throw error;
    }
  }

  async deleteObject(key: string): Promise<void> {
    if (!this.isConfigured()) {
      return;
    }
    const { client, bucket } = this.getClient();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );
  }
}

export const storageService: StorageService = new NeonObjectStorageService();
