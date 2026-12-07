"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  X,
  CheckSquare,
  Square,
  Plus,
  Send,
  Trash2,
  ImagePlus,
  Paperclip,
  FileText,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { TaskPriority, TaskStatus } from "@/types";
import { formatBytesToLabel, readFileAsDataUrl } from "@/lib/imageUtils";

export function TaskDetailDrawer() {
  const {
    tasks,
    members,
    selectedTaskId,
    setSelectedTaskId,
    currentUser,
    permissions,
    updateTask,
    toggleSubtask,
    addSubtask,
    deleteSubtask,
    addTaskComment,
    deleteTaskComment,
    addTaskAttachment,
    deleteTaskAttachment,
    deleteTask,
    setLightbox,
  } = useApp();

  const task = tasks.find((t) => t.id === selectedTaskId);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [startDate, setStartDate] = useState("2026-12-07");
  const [endDate, setEndDate] = useState("2026-12-10");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("11:00");
  const [newSubtask, setNewSubtask] = useState("");
  const [newComment, setNewComment] = useState("");
  const coverRef = useRef<HTMLInputElement | null>(null);
  const attachRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setStatus(task.status);
      setPriority(task.priority);
      setStartDate(task.startDate);
      setEndDate(task.endDate);
      setStartTime(task.startTime);
      setEndTime(task.endTime);
    }
  }, [task]);

  if (!task) return null;
  const readOnly = currentUser.role === "viewer";

  const toggleAssignee = (memberId: string) => {
    if (readOnly) return;
    const exists = task.assigneeIds.includes(memberId);
    const next = exists
      ? task.assigneeIds.filter((id) => id !== memberId)
      : [...task.assigneeIds, memberId];
    updateTask(task.id, { assigneeIds: next });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-xl bg-surface border-l border-stroke h-full overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-stroke pb-4">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: task.accentColor }} />
            <span className="text-xs font-semibold text-zinc-400">{task.category}</span>
          </div>
          <div className="flex items-center gap-2">
            {permissions.canDeleteTask && (
              <button
                onClick={() => deleteTask(task.id)}
                className="p-1.5 rounded-lg hover:bg-elevated text-zinc-400 hover:text-[#EF4444]"
                title="Xóa công việc"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setSelectedTaskId(null)}
              className="p-1.5 rounded-lg hover:bg-elevated text-zinc-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Cover Image */}
        <div>
          <input
            ref={coverRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const dataUrl = await readFileAsDataUrl(file, 720);
              updateTask(task.id, { coverImageUrl: dataUrl });
              e.target.value = "";
            }}
          />
          {task.coverImageUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-stroke">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={task.coverImageUrl}
                alt={task.title}
                onClick={() => setLightbox({ src: task.coverImageUrl!, title: task.title })}
                className="w-full h-36 object-cover cursor-zoom-in"
              />
              {!readOnly && (
                <div className="absolute top-2 right-2 flex gap-1.5">
                  <button onClick={() => coverRef.current?.click()} className="px-2.5 py-1 rounded-lg bg-black/75 text-xs text-white">
                    Đổi ảnh
                  </button>
                  <button
                    onClick={() => updateTask(task.id, { coverImageUrl: undefined })}
                    className="p-1.5 rounded-lg bg-black/75 text-white hover:text-[#EF4444]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            !readOnly && (
              <button
                onClick={() => coverRef.current?.click()}
                className="w-full py-2 rounded-xl border border-dashed border-stroke hover:border-[#4F6BFF] text-xs text-zinc-400 hover:text-white inline-flex items-center justify-center gap-2 transition"
              >
                <ImagePlus className="w-4 h-4 text-[#4F6BFF]" /> Thêm ảnh bìa cho thẻ Task
              </button>
            )
          )}
        </div>

        {/* Core Fields + Full Time Schedule */}
        <div className="space-y-3">
          <input
            disabled={readOnly}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2.5 text-base font-bold text-white focus:outline-none focus:border-[#4F6BFF] disabled:opacity-70"
          />
          <textarea
            disabled={readOnly}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2 text-sm text-zinc-200 focus:outline-none focus:border-[#4F6BFF] disabled:opacity-70"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Trạng thái</label>
              <select
                disabled={readOnly}
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full bg-elevated border border-stroke rounded-lg px-2.5 py-2 text-xs text-white"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                {(permissions.canApproveDone || task.status === "done") && <option value="done">Done</option>}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Ưu tiên</label>
              <select
                disabled={readOnly}
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full bg-elevated border border-stroke rounded-lg px-2.5 py-2 text-xs text-white"
              >
                <option value="low">Thấp</option>
                <option value="medium">Trung bình</option>
                <option value="high">Cao</option>
                <option value="urgent">Khẩn cấp</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Ngày bắt đầu</label>
              <input
                type="date"
                disabled={readOnly}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-lg px-2.5 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Ngày kết thúc</label>
              <input
                type="date"
                disabled={readOnly}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-lg px-2.5 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Giờ bắt đầu</label>
              <input
                type="time"
                disabled={readOnly}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-lg px-2.5 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Giờ kết thúc</label>
              <input
                type="time"
                disabled={readOnly}
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-lg px-2.5 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] text-zinc-400 block mb-1.5">Người phụ trách</label>
            <div className="flex flex-wrap gap-1.5">
              {members.map((m) => {
                const active = task.assigneeIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={readOnly}
                    onClick={() => toggleAssignee(m.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                      active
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

          {!readOnly && (
            <button
              onClick={() =>
                updateTask(task.id, { title, description, status, priority, startDate, endDate, startTime, endTime })
              }
              className="px-4 py-2 rounded-xl bg-[#4F6BFF] hover:bg-[#3f5bef] text-xs font-semibold text-white transition"
            >
              Lưu thay đổi
            </button>
          )}
        </div>

        {/* Subtasks — Live Sync Indicator */}
        <div className="pt-4 border-t border-stroke space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Checklist việc con ({task.checklistDone}/{task.checklistTotal})
            </h4>
            <span className="text-xs font-bold text-[#22C55E]">Đồng bộ Timeline: {task.progress}%</span>
          </div>
          <div className="h-1.5 bg-elevated rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-[#22C55E] transition-all"
              style={{ width: `${task.progress}%` }}
            />
          </div>

          <div className="space-y-2 pt-1">
            {(task.subtasks ?? []).map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-elevated/70 hover:bg-elevated text-sm"
              >
                <button
                  onClick={() => toggleSubtask(task.id, st.id)}
                  className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                >
                  {st.done ? (
                    <CheckSquare className="w-4 h-4 text-[#22C55E] flex-shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-zinc-500 flex-shrink-0" />
                  )}
                  <span className={`truncate ${st.done ? "line-through text-zinc-500" : "text-zinc-200"}`}>
                    {st.title}
                  </span>
                </button>
                {!readOnly && (
                  <button
                    onClick={() => deleteSubtask(task.id, st.id)}
                    className="text-zinc-500 hover:text-[#EF4444]"
                    title="Xóa việc con"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
          {!readOnly && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addSubtask(task.id, newSubtask);
                setNewSubtask("");
              }}
              className="flex gap-2"
            >
              <input
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder="Thêm đầu việc con (tự cập nhật % tiến độ)..."
                className="flex-1 bg-elevated border border-stroke rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#4F6BFF]"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-elevated hover:bg-zinc-800 border border-stroke text-xs inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm
              </button>
            </form>
          )}
        </div>

        {/* Attachments */}
        <div className="pt-4 border-t border-stroke space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Tệp &amp; Ảnh đính kèm ({(task.attachments ?? []).length})
            </h4>
            {permissions.canUploadFile && (
              <>
                <input
                  ref={attachRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const list = e.target.files;
                    if (!list) return;
                    for (const file of Array.from(list)) {
                      const dataUrl = await readFileAsDataUrl(file, 960);
                      const { label } = formatBytesToLabel(file.size);
                      addTaskAttachment(task.id, {
                        name: file.name,
                        sizeLabel: label,
                        isImage: file.type.startsWith("image/"),
                        dataUrl,
                      });
                    }
                    e.target.value = "";
                  }}
                />
                <button
                  onClick={() => attachRef.current?.click()}
                  className="text-xs text-[#38BDF8] hover:underline inline-flex items-center gap-1"
                >
                  <Paperclip className="w-3.5 h-3.5" /> Đính kèm tệp/ảnh
                </button>
              </>
            )}
          </div>

          {(task.attachments ?? []).length > 0 && (
            <div className="grid grid-cols-2 gap-2.5">
              {(task.attachments ?? []).map((att) => (
                <div key={att.id} className="bg-elevated border border-stroke rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {att.isImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={att.dataUrl}
                        alt={att.name}
                        onClick={() => setLightbox({ src: att.dataUrl, title: att.name })}
                        className="w-10 h-10 rounded-lg object-cover cursor-zoom-in flex-shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-surface flex items-center justify-center text-[#38BDF8] flex-shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{att.name}</p>
                      <p className="text-[10px] text-zinc-500">{att.sizeLabel}</p>
                    </div>
                  </div>
                  {!readOnly && (
                    <button onClick={() => deleteTaskAttachment(task.id, att.id)} className="text-zinc-500 hover:text-[#EF4444]">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Comments */}
        <div className="pt-4 border-t border-stroke space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Bình luận ({(task.comments ?? []).length})
          </h4>
          <div className="space-y-2.5">
            {(task.comments ?? []).map((c) => {
              const author = members.find((m) => m.id === c.authorId) ?? members[0];
              const canDel = permissions.canDeleteTask || c.authorId === currentUser.id;
              return (
                <div key={c.id} className="bg-elevated rounded-xl p-3 text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-white">{author.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-500">{c.createdAt}</span>
                      {canDel && (
                        <button onClick={() => deleteTaskComment(task.id, c.id)} className="text-zinc-500 hover:text-[#EF4444]">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-zinc-300">{c.body}</p>
                </div>
              );
            })}
          </div>
          {permissions.canSendMessage && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addTaskComment(task.id, newComment);
                setNewComment("");
              }}
              className="flex gap-2"
            >
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Viết bình luận cho task này..."
                className="flex-1 bg-elevated border border-stroke rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#4F6BFF]"
              />
              <button type="submit" className="px-3 py-2 rounded-xl bg-[#4F6BFF] text-white text-xs inline-flex items-center gap-1">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
