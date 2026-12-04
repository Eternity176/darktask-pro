"use client";

import React, { useState } from "react";
import { Calendar, CheckSquare, MessageSquare, Trash2, Lock, Paperclip } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { TaskPriority, TaskStatus } from "@/types";
import { Avatar } from "@/components/Avatar";

const COLUMNS: { id: TaskStatus; title: string; dot: string }[] = [
  { id: "todo", title: "To Do", dot: "#1CBCFC" },
  { id: "in_progress", title: "In Progress", dot: "#F44C1C" },
  { id: "review", title: "Review", dot: "#A45CFC" },
  { id: "done", title: "Done", dot: "#0CCC84" },
];

export function TasksView() {
  const {
    tasks,
    members,
    permissions,
    currentUser,
    activeProjectId,
    moveTask,
    deleteTask,
    setSelectedTaskId,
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
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | "all")}
            className="bg-surface border border-stroke rounded-xl px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-[#A45CFC]"
          >
            <option value="all">Mọi mức ưu tiên</option>
            <option value="urgent">Khẩn cấp</option>
            <option value="high">Cao</option>
            <option value="medium">Trung bình</option>
            <option value="low">Thấp</option>
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="bg-surface border border-stroke rounded-xl px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-[#A45CFC]"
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
          const colTasks = filtered.filter((t) => t.status === col.id);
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
              className={`rounded-2xl p-3 transition border ${
                overCol === col.id ? "bg-elevated/80 border-[#A45CFC]" : "bg-transparent border-transparent"
              }`}
            >
              <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: col.dot }} />
                  <h3 className="text-sm font-semibold">{col.title}</h3>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-surface text-zinc-400 border border-stroke">
                    {colTasks.length}
                  </span>
                </div>
                {isLockedForRole && (
                  <span
                    title={
                      currentUser.role === "viewer"
                        ? "Viewer chỉ có quyền xem"
                        : "Cần Manager/Owner duyệt sang Done"
                    }
                    className="text-zinc-500"
                  >
                    <Lock className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>

              <div className="space-y-3.5 min-h-[260px]">
                {colTasks.map((task) => {
                  const assignees = task.assigneeIds
                    .map((id) => members.find((m) => m.id === id))
                    .filter(Boolean);

                  return (
                    <div
                      key={task.id}
                      draggable={currentUser.role !== "viewer"}
                      onClick={() => setSelectedTaskId(task.id)}
                      onDragStart={(e) => {
                        setDraggingId(task.id);
                        e.dataTransfer.setData("text/plain", task.id);
                      }}
                      className="group bg-surface border border-stroke rounded-2xl p-4 relative overflow-hidden transition hover:border-zinc-600 cursor-pointer"
                    >
                      <div
                        className="absolute left-0 top-4 bottom-4 w-1 rounded-r-full"
                        style={{ backgroundColor: task.accentColor }}
                      />

                      <div className="pl-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-elevated text-zinc-300">
                            {task.category}
                          </span>
                          {permissions.canDeleteTask && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteTask(task.id);
                              }}
                              className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-[#F44C1C] transition"
                              title="Xóa công việc"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <h4 className="text-sm font-semibold mt-2.5 leading-snug text-white">
                          {task.title}
                        </h4>

                        {task.coverImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={task.coverImageUrl}
                            alt={task.title}
                            className="mt-3 h-24 w-full rounded-xl object-cover"
                          />
                        ) : task.coverGradient ? (
                          <div
                            className="mt-3 h-20 rounded-xl opacity-90"
                            style={{ background: task.coverGradient }}
                          />
                        ) : null}

                        <div className="mt-4 flex items-center justify-between text-xs text-zinc-400">
                          <div className="flex items-center gap-2.5">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" /> {task.dueDate}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <CheckSquare className="w-3.5 h-3.5" /> {task.checklistDone}/{task.checklistTotal}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5" /> {task.commentsCount}
                            </span>
                            {(task.attachments ?? []).length > 0 && (
                              <span className="inline-flex items-center gap-1 text-[#1CBCFC]">
                                <Paperclip className="w-3 h-3" /> {(task.attachments ?? []).length}
                              </span>
                            )}
                          </div>

                          <div className="flex -space-x-1.5">
                            {assignees.map((m) =>
                              m ? (
                                <Avatar key={m.id} member={m} size="xs" className="border-2 border-surface" />
                              ) : null
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
