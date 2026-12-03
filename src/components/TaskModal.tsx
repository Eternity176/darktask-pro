"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { TaskPriority, TaskStatus } from "@/types";

const ACCENTS = ["#A45CFC", "#F44C1C", "#0CCC84", "#1CBCFC"];

export function TaskModal() {
  const { isTaskModalOpen, setTaskModalOpen, createTask, permissions } = useApp();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Feature");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("24 Th12");
  const [accentColor, setAccentColor] = useState("#A45CFC");

  if (!isTaskModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface border border-stroke rounded-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold">Tạo công việc mới</h3>
          <button
            onClick={() => setTaskModalOpen(false)}
            className="text-zinc-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            createTask({ title, description, category, status, priority, dueDate, accentColor });
            setTitle("");
            setDescription("");
            setTaskModalOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Tiêu đề công việc</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Thiết kế màn hình báo cáo tuần"
              className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#A45CFC]"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-400 block mb-1">Mô tả ngắn</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú yêu cầu hoặc tiêu chí hoàn thành..."
              className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#A45CFC]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Phân loại</label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#A45CFC]"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Hạn chót</label>
              <input
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#A45CFC]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Cột trạng thái</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full bg-elevated border border-stroke rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#A45CFC]"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                {permissions.canApproveDone && <option value="done">Done</option>}
              </select>
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Mức ưu tiên</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full bg-elevated border border-stroke rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#A45CFC]"
              >
                <option value="low">Thấp</option>
                <option value="medium">Trung bình</option>
                <option value="high">Cao</option>
                <option value="urgent">Khẩn cấp</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-zinc-400 block mb-1.5">Màu nhấn thẻ</label>
            <div className="flex items-center gap-2.5">
              {ACCENTS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setAccentColor(c)}
                  className={`w-7 h-7 rounded-full border-2 transition ${
                    accentColor === c ? "border-white scale-110" : "border-transparent"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTaskModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-elevated text-sm text-zinc-300"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#F44C1C] hover:bg-[#e24215] text-white text-sm font-semibold"
            >
              Tạo Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
