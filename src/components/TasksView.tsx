"use client";

import React, { useState } from "react";
import { Calendar, MessageSquare, Trash2, Lock, Paperclip, ListChecks, Plus } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { TaskPriority, TaskStatus } from "@/types";
import { Avatar } from "@/components/Avatar";
import { PRIORITY_META, getPriorityColor } from "@/lib/priority";

const COLUMNS: { id: TaskStatus; title: string; dot: string }[] = [
  { id: "todo", title: "To do", dot: "#38BDF8" },
  { id: "in_progress", title: "In progress", dot: "#F97316" },
  { id: "review", title: "Review", dot: "#8B5CF6" },
  { id: "done", title: "Done", dot: "#22C55E" },
];

export function TasksView() {
  const {
    tasks,
    members,
    projects,
    permissions,
    currentUser,
    activeProjectId,
    moveTask,
    deleteTask,
    setSelectedTaskId,
    setTaskModalOpen,
    searchQuery,
  } = useApp();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<TaskStatus | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "all">("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");

  const filtered = tasks.filter((t) => {
    const matchProject = activeProjectId === "all" || t.projectId === activeProjectId;
    const matchPriority = priorityFilter === "all" || t.priority === priorityFilter;
    const matchAssignee = assigneeFilter === "all" || t.assigneeIds.includes(assigneeFilter);
    const matchSearch =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchProject && matchPriority && matchAssignee && matchSearch;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | "all")}
            className="bg-surface border border-stroke rounded-xl px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-[#4F6BFF]"
          >
            <option value="all">Mọi độ khẩn cấp</option>
            <option value="urgent">Khẩn cấp (Đỏ)</option>
            <option value="high">Cao (Cam)</option>
            <option value="medium">Trung bình (Vàng)</option>
            <option value="low">Thấp (Xanh lá)</option>
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="bg-surface border border-stroke rounded-xl px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-[#4F6BFF]"
          >
            <option value="all">Mọi người phụ trách</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>
        <span className="text-xs text-zinc-400">Hiển thị {filtered.length} công việc</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {COLUMNS.map((col) => {
          const colTasks = filtered
            .filter((t) => t.status === col.id)
            .sort((a, b) => PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank);
          const isLockedForRole =
            currentUser.role === "viewer" || (currentUser.role === "member" && col.id === "done");

          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                setOverCol(col.id);
              }}
              onDragLeave={() => setOverCol(null)}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain") || draggingId;
                if (id) moveTask(id, col.id);
                setDraggingId(null);
                setOverCol(null);
              }}
              className={`rounded-2xl p-3.5 bg-sidebar/70 border transition ${
                overCol === col.id ? "border-[#4F6BFF] bg-elevated/60" : "border-stroke/70"
              }`}
            >
              <div className="flex items-center justify-between mb-4 px-0.5">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: col.dot }} />
                  <h3 className="text-sm font-semibold text-zinc-200">
                    {col.title} <span className="text-zinc-500 font-normal">({colTasks.length})</span>
                  </h3>
                </div>
                {isLockedForRole ? (
                  <Lock className="w-3.5 h-3.5 text-zinc-500" />
                ) : (
                  permissions.canCreateTask && (
                    <button
                      onClick={() => setTaskModalOpen(true)}
                      className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Thêm
                    </button>
                  )
                )}
              </div>

              <div className="space-y-3.5">
                {colTasks.map((task) => {
                  const pColor = getPriorityColor(task.priority);
                  const assignees = task.assigneeIds
                    .map((id) => members.find((m) => m.id === id))
                    .filter(Boolean);
                  const proj = projects.find((p) => p.id === task.projectId);

                  return (
                    <div
                      key={task.id}
                      draggable={currentUser.role !== "viewer"}
                      onClick={() => setSelectedTaskId(task.id)}
                      onDragStart={(e) => {
                        setDraggingId(task.id);
                        e.dataTransfer.setData("text/plain", task.id);
                      }}
                      className="group bg-surface border border-stroke rounded-2xl p-4 transition hover:border-zinc-500 cursor-pointer shadow-sm relative overflow-hidden"
                    >
                      {/* Unified Left Priority Accent matching Timeline */}
                      <div
                        className="absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full"
                        style={{ backgroundColor: pColor }}
                      />

                      <div className="pl-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span
                                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                                style={{
                                  backgroundColor: PRIORITY_META[task.priority].softBg,
                                  color: pColor,
                                }}
                              >
                                {PRIORITY_META[task.priority].label}
                              </span>
                              <span className="text-[11px] text-zinc-400 truncate">{task.category}</span>
                            </div>
                            <h4 className="text-sm font-bold leading-snug text-white">{task.title}</h4>
                            <p className="text-xs text-zinc-400 mt-0.5 truncate">{proj?.name}</p>
                          </div>
                          {permissions.canDeleteTask && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteTask(task.id);
                              }}
                              className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-[#EF4444] transition"
                              title="Xóa công việc"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {task.coverImageUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={task.coverImageUrl}
                            alt={task.title}
                            className="mt-3 h-24 w-full rounded-xl object-cover"
                          />
                        )}

                        {/* Progress bar colored identically by Priority (synced with Timeline!) */}
                        <div className="mt-4">
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="inline-flex items-center gap-1.5 text-zinc-400">
                              <ListChecks className="w-3.5 h-3.5" /> Progress
                            </span>
                            <span className="font-semibold text-zinc-200">
                              {task.checklistTotal > 0
                                ? `${task.checklistDone}/${task.checklistTotal} (${task.progress}%)`
                                : `${task.progress}%`}
                            </span>
                          </div>
                          <div className="h-1.5 bg-elevated rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${task.progress}%`, backgroundColor: pColor }}
                            />
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between text-xs text-zinc-400">
                          <span className="px-2.5 py-1 rounded-full bg-elevated text-zinc-300 text-[11px] font-medium inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> {task.dueDate}
                          </span>

                          <div className="flex items-center gap-2.5">
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5" /> {task.commentsCount}
                            </span>
                            {(task.attachments ?? []).length > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <Paperclip className="w-3.5 h-3.5" /> {(task.attachments ?? []).length}
                              </span>
                            )}
                            <div className="flex -space-x-1.5">
                              {assignees.map((m) =>
                                m ? <Avatar key={m.id} member={m} size="xs" className="border-2 border-surface" /> : null
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="h-16 rounded-2xl border border-dashed border-stroke flex items-center justify-center text-xs text-zinc-500">
                  Kéo thả công việc vào đây...
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
