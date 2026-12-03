"use client";

import React, { useState } from "react";
import { Folder, FolderPlus, Upload, FileText, Trash2, Download } from "lucide-react";
import { useApp } from "@/context/AppContext";

export function FilesView() {
  const { folders, files, permissions, createFolder, addFile, deleteFile, notify, searchQuery } = useApp();
  const [selectedFolder, setSelectedFolder] = useState<string>("all");
  const [newFolderName, setNewFolderName] = useState("");
  const [showFolderInput, setShowFolderInput] = useState(false);

  const visibleFiles = files.filter((f) => {
    const matchFolder = selectedFolder === "all" || f.folderId === selectedFolder;
    const matchQuery = f.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchFolder && matchQuery;
  });

  const totalUsedMb = folders.reduce((acc, f) => acc + f.sizeMb, 0);
  const quotaMb = 1024; // 1 GB Supabase Free
  const usedPct = Math.min(100, Math.round((totalUsedMb / quotaMb) * 100));

  const handleSimulatedUpload = () => {
    const targetFolder = selectedFolder === "all" ? folders[0]?.id ?? "f1" : selectedFolder;
    const sampleName = `Tai_lieu_du_an_${Math.floor(100 + Math.random() * 900)}.pdf`;
    addFile(sampleName, targetFolder, Number((1.2 + Math.random() * 4).toFixed(1)));
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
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
          onClick={handleSimulatedUpload}
          className="px-4 py-2.5 rounded-xl bg-surface hover:bg-elevated border border-stroke text-sm font-medium inline-flex items-center gap-2 transition"
        >
          <Upload className="w-4 h-4 text-[#1CBCFC]" /> Tải tệp lên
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
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-[#0CCC84] text-canvas text-xs font-bold"
            >
              Lưu
            </button>
          </form>
        )}
      </div>

      {/* Main 3-Column Files Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Quick Access Folders */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Truy cập nhanh</h3>
            {selectedFolder !== "all" && (
              <button
                onClick={() => setSelectedFolder("all")}
                className="text-xs text-[#A45CFC] hover:underline"
              >
                Hiện tất cả
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            {folders.map((folder) => {
              const active = selectedFolder === folder.id;
              return (
                <button
                  key={folder.id}
                  onClick={() => setSelectedFolder(active ? "all" : folder.id)}
                  className={`text-left bg-surface border rounded-2xl p-4 transition ${
                    active ? "border-[#A45CFC]" : "border-stroke hover:border-zinc-600"
                  }`}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                    style={{ backgroundColor: `${folder.color}20`, color: folder.color }}
                  >
                    <Folder className="w-5 h-5 fill-current" />
                  </div>
                  <p className="text-sm font-semibold truncate">{folder.name}</p>
                  <p className="text-xs text-zinc-400 mt-1">
                    {folder.filesCount} tệp · {folder.sizeMb} MB
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recent Files List */}
        <div className="lg:col-span-5 bg-surface border border-stroke rounded-2xl p-5">
          <h3 className="text-sm font-semibold mb-4">Tệp gần đây</h3>
          <div className="space-y-3">
            {visibleFiles.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-elevated transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-elevated border border-stroke flex items-center justify-center text-[#1CBCFC] flex-shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{file.name}</p>
                    <p className="text-xs text-zinc-400">
                      {file.uploadedBy} · {file.updatedAt}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs text-zinc-400">{file.sizeLabel}</span>
                  <button
                    onClick={() => notify(`Đã tạo Signed URL tải xuống "${file.name}".`, "info")}
                    className="p-1.5 rounded-lg hover:bg-canvas text-zinc-400 hover:text-white"
                    title="Tải xuống"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteFile(file.id)}
                    className="p-1.5 rounded-lg hover:bg-canvas text-zinc-400 hover:text-[#F44C1C]"
                    title="Xóa tệp"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Storage Analytics */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-surface border border-stroke rounded-2xl p-5">
            <h3 className="text-sm font-semibold mb-4">Phân bổ dung lượng</h3>
            <div className="h-32 flex items-end justify-around gap-3 pt-4">
              {folders.slice(0, 3).map((f) => {
                const heightPct = Math.max(18, Math.min(100, Math.round((f.sizeMb / 400) * 100)));
                return (
                  <div key={f.id} className="flex flex-col items-center gap-2 flex-1">
                    <div className="w-4 h-24 bg-elevated rounded-full flex items-end overflow-hidden">
                      <div
                        className="w-full rounded-full"
                        style={{ height: `${heightPct}%`, backgroundColor: f.color }}
                      />
                    </div>
                    <span className="text-[10px] text-zinc-400 truncate max-w-[60px]">
                      {f.name.split(" ")[0]}
                    </span>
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
