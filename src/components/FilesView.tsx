"use client";

import React, { useRef, useState } from "react";
import { Folder, FolderPlus, Upload, FileText, Trash2, Download, Pencil, Eye } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { formatBytesToLabel, readFileAsDataUrl } from "@/lib/imageUtils";

export function FilesView() {
  const {
    folders,
    files,
    permissions,
    createFolder,
    renameFolder,
    deleteFolder,
    addFile,
    renameFile,
    deleteFile,
    setLightbox,
    notify,
    searchQuery,
  } = useApp();

  const [selectedFolder, setSelectedFolder] = useState<string>("all");
  const [newFolderName, setNewFolderName] = useState("");
  const [showFolderInput, setShowFolderInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const visibleFiles = files.filter((f) => {
    const matchFolder = selectedFolder === "all" || f.folderId === selectedFolder;
    const matchQuery = f.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchFolder && matchQuery;
  });

  const totalUsedMb = Number(folders.reduce((acc, f) => acc + f.sizeMb, 0).toFixed(1));
  const quotaMb = 1024;
  const usedPct = Math.min(100, Math.round((totalUsedMb / quotaMb) * 100));

  const handleRealFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list || list.length === 0) return;
    const targetFolder = selectedFolder === "all" ? folders[0]?.id ?? "f1" : selectedFolder;
    for (const f of Array.from(list)) {
      const { sizeMb, label } = formatBytesToLabel(f.size);
      const dataUrl = await readFileAsDataUrl(f, 960);
      addFile(f.name, targetFolder, sizeMb, label, dataUrl);
    }
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      <input ref={fileInputRef} type="file" multiple onChange={handleRealFileSelect} className="hidden" />

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => {
            if (!permissions.canCreateFolder) {
              notify("Chỉ Owner hoặc Manager mới được tạo thư mục mới.", "warning");
              return;
            }
            setShowFolderInput((v) => !v);
          }}
          className="px-4 py-2.5 rounded-xl bg-[#A45CFC] hover:bg-[#9346f5] text-white text-sm font-semibold inline-flex items-center gap-2 transition"
        >
          <FolderPlus className="w-4 h-4" /> Tạo thư mục mới
        </button>

        <button
          onClick={() => {
            if (!permissions.canUploadFile) {
              notify("Cấp độ Viewer không có quyền tải tệp lên.", "warning");
              return;
            }
            fileInputRef.current?.click();
          }}
          className="px-4 py-2.5 rounded-xl bg-surface hover:bg-elevated border border-stroke text-sm font-medium inline-flex items-center gap-2 transition"
        >
          <Upload className="w-4 h-4 text-[#1CBCFC]" /> Tải ảnh / tệp từ máy
        </button>

        {showFolderInput && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newFolderName.trim()) return;
              const palette = ["#1CBCFC", "#A45CFC", "#0CCC84", "#F44C1C"];
              createFolder(newFolderName, palette[folders.length % palette.length]);
              setNewFolderName("");
              setShowFolderInput(false);
            }}
            className="flex items-center gap-2"
          >
            <input
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Tên thư mục..."
              className="px-3 py-2 rounded-xl bg-surface border border-stroke text-sm focus:outline-none focus:border-[#A45CFC]"
            />
            <button type="submit" className="px-3 py-2 rounded-xl bg-[#0CCC84] text-canvas text-xs font-bold">
              Lưu
            </button>
          </form>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Truy cập nhanh</h3>
            {selectedFolder !== "all" && (
              <button onClick={() => setSelectedFolder("all")} className="text-xs text-[#A45CFC] hover:underline">
                Hiện tất cả
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            {folders.map((folder) => {
              const active = selectedFolder === folder.id;
              return (
                <div
                  key={folder.id}
                  onClick={() => setSelectedFolder(active ? "all" : folder.id)}
                  className={`group cursor-pointer bg-surface border rounded-2xl p-4 transition ${
                    active ? "border-[#A45CFC]" : "border-stroke hover:border-zinc-600"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                      style={{ backgroundColor: `${folder.color}20`, color: folder.color }}
                    >
                      <Folder className="w-5 h-5 fill-current" />
                    </div>
                    {permissions.canCreateFolder && (
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => {
                            const next = window.prompt("Đổi tên thư mục:", folder.name);
                            if (next) renameFolder(folder.id, next);
                          }}
                          className="p-1 rounded hover:bg-elevated text-zinc-400 hover:text-white"
                          title="Đổi tên"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => {
                            if (selectedFolder === folder.id) setSelectedFolder("all");
                            deleteFolder(folder.id);
                          }}
                          className="p-1 rounded hover:bg-elevated text-zinc-400 hover:text-[#F44C1C]"
                          title="Xóa thư mục"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-sm font-semibold truncate">{folder.name}</p>
                  <p className="text-xs text-zinc-400 mt-1">
                    {folder.filesCount} tệp · {folder.sizeMb} MB
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-surface border border-stroke rounded-2xl p-5">
          <h3 className="text-sm font-semibold mb-4">Tệp gần đây ({visibleFiles.length})</h3>
          <div className="space-y-3">
            {visibleFiles.map((file) => {
              const isPreviewableImage = Boolean(file.dataUrl && file.type === "img");
              return (
                <div
                  key={file.id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-elevated transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isPreviewableImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={file.dataUrl}
                        alt={file.name}
                        onClick={() => setLightbox({ src: file.dataUrl!, title: file.name })}
                        className="w-10 h-10 rounded-lg object-cover border border-stroke cursor-zoom-in flex-shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-elevated border border-stroke flex items-center justify-center text-[#1CBCFC] flex-shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{file.name}</p>
                      <p className="text-xs text-zinc-400">
                        {file.uploadedBy} · {file.updatedAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span className="text-xs text-zinc-400 mr-1">{file.sizeLabel}</span>
                    {isPreviewableImage && (
                      <button
                        onClick={() => setLightbox({ src: file.dataUrl!, title: file.name })}
                        className="p-1.5 rounded-lg hover:bg-canvas text-zinc-400 hover:text-white"
                        title="Xem ảnh"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => {
                        const next = window.prompt("Đổi tên tệp:", file.name);
                        if (next) renameFile(file.id, next);
                      }}
                      className="p-1.5 rounded-lg hover:bg-canvas text-zinc-400 hover:text-white"
                      title="Đổi tên tệp"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {file.dataUrl ? (
                      <a
                        href={file.dataUrl}
                        download={file.name}
                        className="p-1.5 rounded-lg hover:bg-canvas text-zinc-400 hover:text-white"
                        title="Tải xuống"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <button
                        onClick={() => notify(`File mẫu "${file.name}" — kết nối Supabase Storage để tải thật.`, "info")}
                        className="p-1.5 rounded-lg hover:bg-canvas text-zinc-400 hover:text-white"
                        title="Tải xuống"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => deleteFile(file.id)}
                      className="p-1.5 rounded-lg hover:bg-canvas text-zinc-400 hover:text-[#F44C1C]"
                      title="Xóa tệp"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-3 space-y-4">
          <div className="bg-surface border border-stroke rounded-2xl p-5">
            <h3 className="text-sm font-semibold mb-4">Phân bổ dung lượng</h3>
            <div className="h-32 flex items-end justify-around gap-3 pt-4">
              {folders.slice(0, 3).map((f) => {
                const heightPct = Math.max(18, Math.min(100, Math.round((f.sizeMb / 30) * 100)));
                return (
                  <div key={f.id} className="flex flex-col items-center gap-2 flex-1">
                    <div className="w-4 h-24 bg-elevated rounded-full flex items-end overflow-hidden">
                      <div className="w-full rounded-full" style={{ height: `${heightPct}%`, backgroundColor: f.color }} />
                    </div>
                    <span className="text-[10px] text-zinc-400 truncate max-w-[60px]">{f.name.split(" ")[0]}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-surface border border-stroke rounded-2xl p-5 flex items-center gap-4">
            <svg viewBox="0 0 64 64" className="w-16 h-16 flex-shrink-0">
              <circle cx="32" cy="32" r="26" fill="none" stroke="#242424" strokeWidth="6" />
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke="#A45CFC"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${(usedPct / 100) * 163.36} 163.36`}
                transform="rotate(-90 32 32)"
              />
              <text x="32" y="36" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">
                {usedPct}%
              </text>
            </svg>
            <div>
              <p className="text-xs text-zinc-400">Đã sử dụng</p>
              <p className="text-base font-bold mt-0.5">{totalUsedMb} MB / 1 GB</p>
              <p className="text-[11px] text-zinc-500">Supabase Free Bucket</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
