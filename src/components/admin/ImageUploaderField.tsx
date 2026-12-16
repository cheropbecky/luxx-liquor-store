"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Upload, AlertCircle, CheckCircle2 } from "lucide-react";

interface ImageUploaderFieldProps {
  folder: "products" | "categories";
  value: string;
  onChange: (url: string) => void;
  storageConfigured: boolean;
  label?: string;
}

export function ImageUploaderField({
  folder,
  value,
  onChange,
  storageConfigured,
  label = "Image",
}: ImageUploaderFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadMeta, setUploadMeta] = useState<string | null>(null);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploadMeta(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder);

      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        success?: boolean;
        data?: { url: string; width: number; height: number; sizeBytes: number };
        error?: { message?: string };
      };

      if (!response.ok || !payload.success || !payload.data) {
        setError(payload.error?.message ?? "Image upload failed.");
        return;
      }

      onChange(payload.data.url);
      const kb = Math.max(1, Math.round(payload.data.sizeBytes / 1024));
      setUploadMeta(
        `Uploaded WebP (${payload.data.width}×${payload.data.height}, ${kb} KB)`,
      );
    } catch {
      setError("Network error while uploading image.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-medium text-cream">{label}</label>
        <span className="text-[11px] text-soft-grey">
          {storageConfigured
            ? "Neon Object Storage (WebP max 5 MB)"
            : "Local /assets/ path (Object Storage not configured)"}
        </span>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-lg border border-gold/25 bg-warm-black">
          {value ? (
            <Image
              src={value}
              alt="Selected preview"
              fill
              sizes="128px"
              className="object-cover"
              unoptimized={value.startsWith("/api/media/")}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[11px] text-soft-grey">
              No image
            </div>
          )}
        </div>

        <div className="flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFileSelect}
              className="sr-only"
              id={`upload-${folder}`}
            />
            <button
              type="button"
              disabled={uploading || !storageConfigured}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-charcoal px-4 py-2 text-xs font-medium text-cream transition-colors hover:border-gold hover:text-gold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{uploading ? "Converting & Uploading..." : "Upload New Photo"}</span>
            </button>
          </div>

          <input
            type="text"
            value={value}
            onChange={(e) => {
              setUploadMeta(null);
              onChange(e.target.value);
            }}
            placeholder="/assets/beverages/image1.jpeg or /api/media/..."
            className="w-full rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2 text-xs text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
          />

          {uploadMeta && (
            <p className="flex items-center gap-1.5 text-xs text-gold">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{uploadMeta}</span>
            </p>
          )}

          {error && (
            <p className="flex items-center gap-1.5 text-xs text-amber-300">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
