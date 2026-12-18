"use client";

import { useRef, useState } from "react";
import { Upload, Trash2, FileText, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ProductAttachmentItem } from "@/types/product";

/** Infers an attachment category from the file extension (no manual selection needed). */
function inferAttachmentType(fileName: string): string {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (["png", "jpg", "jpeg", "webp", "gif", "bmp"].includes(ext)) return "product_image";
  if (["ai", "eps", "svg", "psd", "cdr"].includes(ext)) return "artwork";
  if (["dwg", "dxf"].includes(ext)) return "drawing";
  if (["pdf", "doc", "docx", "xls", "xlsx"].includes(ext)) return "datasheet";
  return "other";
}

interface PendingAttachment {
  file: File;
  type: string;
}

interface Props {
  existingAttachments: ProductAttachmentItem[];
  pendingAttachments: PendingAttachment[];
  onAdd: (file: File, type: string) => void;
  onRemovePending: (index: number) => void;
  onRemoveExisting: (id: string) => void;
  isRemovingExisting: boolean;
}

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export function Step6Attachments({
  existingAttachments,
  pendingAttachments,
  onAdd,
  onRemovePending,
  onRemoveExisting,
  isRemovingExisting,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFilesSelected = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => onAdd(file, inferAttachmentType(file.name)));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const total = existingAttachments.length + pendingAttachments.length;

  return (
    <Card className="p-6">
      <h2 className="text-[15px] font-semibold text-slate-900">Attachments</h2>
      <p className="mt-0.5 text-[13px] text-slate-500">
        Upload documents, drawings, certificates, and other files.
      </p>

      <div className="mt-5 flex flex-col gap-4">
        {/* Drag-and-drop upload area */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFilesSelected(e.dataTransfer.files);
          }}
          className={cn(
            "flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center outline-none transition-colors",
            isDragging ? "border-brand-600 bg-brand-50" : "border-slate-200 bg-[#F8FAFC]",
          )}
        >
          <Upload className="h-8 w-8 text-slate-400" />
          <p className="mt-2 text-[14px] font-medium text-slate-900">Drag &amp; drop files here</p>
          <p className="mt-0.5 text-[13px] text-slate-500">
            or <span className="text-brand-600">browse</span> to upload
          </p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => handleFilesSelected(e.target.files)}
          />
        </div>

        {/* File list */}
        {total === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 py-10 text-center">
            <FileText className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            <p className="text-[13px] text-slate-500">No attachments yet</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {existingAttachments.map((att) => (
              <div
                key={att.id}
                className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3"
              >
                <FileText className="h-5 w-5 shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-slate-800">{att.fileName}</p>
                  <p className="text-[12px] text-slate-500">
                    {att.type} · {formatSize(att.fileSize)}
                  </p>
                </div>
                <a
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-400 hover:text-brand-600 transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  disabled={isRemovingExisting}
                  onClick={() => onRemoveExisting(att.id)}
                  className={cn(
                    "text-slate-400 hover:text-red-500 transition-colors",
                    isRemovingExisting && "opacity-50 cursor-not-allowed",
                  )}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}

            {pendingAttachments.map((att, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3"
              >
                <FileText className="h-5 w-5 shrink-0 text-brand-400" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-slate-800">{att.file.name}</p>
                  <p className="text-[12px] text-slate-500">
                    {att.type} · {formatSize(att.file.size)} ·{" "}
                    <span className="text-brand-600">Pending upload</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemovePending(i)}
                  className="text-slate-400 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
