"use client";

import React, { useEffect, useState } from "react";
import { X, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";

const COLORS = ["#F44C1C", "#A45CFC", "#1CBCFC", "#0CCC84"];

export function ProjectModal() {
  const {
    isProjectModalOpen,
    setProjectModalOpen,
    editingProjectId,
    setEditingProjectId,
    projects,
    createProject,
    updateProject,
    deleteProject,
  } = useApp();

  const editing = projects.find((p) => p.id === editingProjectId) ?? null;
  const [name, setName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [color, setColor] = useState("#F44C1C");

  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setSubtitle(editing.subtitle);
      setColor(editing.color);
    } else {
      setName("");
      setSubtitle("");
      setColor("#F44C1C");
    }
  }, [editing, isProjectModalOpen]);

  if (!isProjectModalOpen) return null;

  const close = () => {
    setProjectModalOpen(false);
    setEditingProjectId(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface border border-stroke rounded-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold">
            {editing ? "Chỉnh sửa dự án" : "Tạo dự án mới"}
          </h3>
          <button onClick={close} className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            if (editing) {
              updateProject(editing.id, { name: name.trim(), subtitle: subtitle.trim(), color });
            } else {
              createProject(name, subtitle, color);
            }
            close();
          }}
          className="space-y-4"
        >
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Tên dự án</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Marketing Q1 2027"
              className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#A45CFC]"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-400 block mb-1">Mô tả ngắn</label>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Mục tiêu hoặc phạm vi dự án..."
              className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#A45CFC]"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-400 block mb-1.5">Màu đại diện</label>
            <div className="flex items-center gap-2.5">
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-full border-2 transition ${
                    color === c ? "border-white scale-110" : "border-transparent"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            {editing ? (
              <button
                type="button"
                onClick={() => {
                  deleteProject(editing.id);
                  close();
                }}
                className="px-3 py-2 rounded-xl bg-[#2A1712] text-[#FF9B7D] hover:bg-[#F44C1C]/20 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Xóa dự án
              </button>
            ) : (
              <span />
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={close}
                className="px-4 py-2 rounded-xl bg-elevated text-sm text-zinc-300"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#A45CFC] hover:bg-[#9346f5] text-white text-sm font-semibold"
              >
                {editing ? "Lưu dự án" : "Tạo dự án"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
