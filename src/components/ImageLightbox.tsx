"use client";

import React from "react";
import { X, Download } from "lucide-react";

export function ImageLightbox({
  src,
  title,
  onClose,
}: {
  src: string | null;
  title?: string;
  onClose: () => void;
}) {
  if (!src) return null;
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-4xl w-full bg-surface border border-stroke rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-stroke">
          <p className="text-sm font-semibold truncate">{title || "Xem trước hình ảnh"}</p>
          <div className="flex items-center gap-2">
            <a
              href={src}
              download={title || "image.jpg"}
              className="p-1.5 rounded-lg hover:bg-elevated text-zinc-300 hover:text-white"
              title="Tải ảnh xuống"
            >
              <Download className="w-4 h-4" />
            </a>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-elevated text-zinc-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="p-4 flex items-center justify-center bg-canvas max-h-[78vh] overflow-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={title || "Preview"}
            className="max-h-[70vh] max-w-full rounded-xl object-contain"
          />
        </div>
      </div>
    </div>
  );
}
