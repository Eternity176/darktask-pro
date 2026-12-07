"use client";

import React, { useRef, useState } from "react";
import { X, ImagePlus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { TaskPriority, TaskStatus } from "@/types";
import { readFileAsDataUrl } from "@/lib/imageUtils";

const ACCENTS = ["#8B5CF6", "#F59E0B", "#22C55E", "#38BDF8", "#EF4444"];

export function TaskModal() {
  const {
    isTaskModalOpen,
    setTaskModalOpen,
    createTask,
    permissions,
    projects,
    members,
    activeProjectId,
    currentUser,
  } = useApp();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState(activeProjectId !== "all" ? activeProjectId : projects[0]?.id ?? "p1");
  const [category, setCategory] = useState("Feature");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [startDate, setStartDate] = useState("2026-12-08");
  const [endDate, setEndDate] = useState("2026-12-10");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("11:00");
  const [accentColor, setAccentColor] = useState("#4F6BFF");
  const [coverImageUrl, setCoverImageUrl] = useState<string | undefined>(undefined);
  const [assigneeIds, setAssigneeIds] = useState<string[]>([currentUser.id]);
  const coverRef = useRef<HTMLInputElement | null>(null);

  if (!isTaskModalOpen) return null;

  const toggleAssignee = (id: string) => {
    setAssigneeIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface border border-stroke rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold">Tạo công việc mới</h3>
          <button onClick={() => setTaskModalOpen(false)} className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            createTask({
              title,
              description,
              category,
              status,
              priority,
              startDate,
              endDate,
              startTime,
              endTime,
              accentColor,
              projectId,
              coverImageUrl,
              assigneeIds,
            });
            setTitle("");
            setDescription("");
            setCoverImageUrl(undefined);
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
              className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#4F6BFF]"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-400 block mb-1">Mô tả ngắn</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú yêu cầu hoặc tiêu chí hoàn thành..."
              className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#4F6BFF]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Dự án</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-xl px-3 py-2 text-sm"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Phân loại</label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Full Date & Time Scheduling */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Ngày bắt đầu</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Ngày kết thúc (Hạn chót)</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Giờ bắt đầu</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Giờ kết thúc</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Cột trạng thái</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full bg-elevated border border-stroke rounded-xl px-2.5 py-2 text-xs"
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
                className="w-full bg-elevated border border-stroke rounded-xl px-2.5 py-2 text-xs"
              >
                <option value="low">Thấp</option>
                <option value="medium">Trung bình</option>
                <option value="high">Cao</option>
                <option value="urgent">Khẩn cấp</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-zinc-400 block mb-1.5">Ảnh bìa thẻ Kanban (tùy chọn)</label>
            <input
              ref={coverRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const dataUrl = await readFileAsDataUrl(file, 720);
                setCoverImageUrl(dataUrl);
                e.target.value = "";
              }}
            />
            {coverImageUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-stroke">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverImageUrl} alt="Cover" className="w-full h-28 object-cover" />
                <button
                  type="button"
                  onClick={() => setCoverImageUrl(undefined)}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 text-white hover:text-[#EF4444]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => coverRef.current?.click()}
                className="w-full py-2.5 rounded-xl border border-dashed border-stroke hover:border-[#4F6BFF] text-xs text-zinc-400 hover:text-white inline-flex items-center justify-center gap-2 transition"
              >
                <ImagePlus className="w-4 h-4 text-[#4F6BFF]" /> Tải ảnh bìa từ máy tính
              </button>
            )}
          </div>

          <div>
            <label className="text-xs text-zinc-400 block mb-1.5">Người phụ trách</label>
            <div className="flex flex-wrap gap-2">
              {members.map((m) => {
                const selected = assigneeIds.includes(m.id);
                return (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => toggleAssignee(m.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs border transition ${
                      selected
                        ? "bg-[#4F6BFF]/20 border-[#4F6BFF] text-white"
                        : "bg-elevated border-stroke text-zinc-400"
                    }`}
                  >
                    {m.name}
                  </button>
                );
              })}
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
              className="px-4 py-2 rounded-xl bg-[#4F6BFF] hover:bg-[#3f5bef] text-white text-sm font-semibold"
            >
              Tạo Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
