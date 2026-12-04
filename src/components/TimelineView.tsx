"use client";

import React from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Avatar } from "@/components/Avatar";

const DAYS = Array.from({ length: 16 }, (_, i) => i + 1);
const TODAY_COL = 7;

export function TimelineView() {
  const {
    tasks,
    members,
    projects,
    activeProjectId,
    currentUser,
    permissions,
    updateTaskProgress,
    rescheduleTask,
    setSelectedTaskId,
    searchQuery,
    notify,
  } = useApp();

  const filtered = tasks.filter((t) => {
    const matchProject = activeProjectId === "all" || t.projectId === activeProjectId;
    const matchSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchProject && matchSearch;
  });

  const exportCsv = () => {
    const headers = ["Tiêu đề", "Dự án", "Trạng thái", "Ưu tiên", "Ngày bắt đầu", "Thời lượng (ngày)", "Tiến độ (%)", "Hạn chót"];
    const rows = filtered.map((t) => {
      const pName = projects.find((p) => p.id === t.projectId)?.name ?? "";
      return [t.title, pName, t.status, t.priority, `Ngày ${t.startDay}`, String(t.durationDays), String(t.progress), t.dueDate]
        .map((v) => `"${v.replace(/"/g, '""')}"`)
        .join(",");
    });
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "darktask-timeline-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify("Đã xuất báo cáo tiến độ CSV (UTF-8).", "success");
  };

  return (
    <div className="bg-surface border border-stroke rounded-2xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">Lịch trình Gantt</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Nhấn vào thanh công việc để mở sửa chi tiết · Dùng nút ‹ › để dịch ngày (Owner/Manager)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={exportCsv}
            className="px-3 py-1.5 rounded-xl bg-elevated hover:bg-zinc-800 border border-stroke text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#0CCC84]" /> Xuất CSV
          </button>
          <div className="flex -space-x-2">
            {members.map((m) => (
              <Avatar key={m.id} member={m} size="sm" className="border-2 border-surface" />
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="min-w-[860px]">
          <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1 pb-3 border-b border-stroke text-center text-xs text-zinc-500">
            {DAYS.map((day) => (
              <div key={day} className="flex justify-center">
                <span
                  className={`px-2 py-0.5 rounded-full font-medium ${
                    day === TODAY_COL ? "bg-[#A45CFC] text-white" : "text-zinc-400"
                  }`}
                >
                  {day}
                </span>
              </div>
            ))}
          </div>

          <div className="relative mt-4 space-y-4">
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#A45CFC]/60 z-10"
              style={{ left: `${((TODAY_COL - 0.5) / 16) * 100}%` }}
            />

            {filtered.map((task) => {
              const leftPct = ((task.startDay - 1) / 16) * 100;
              const widthPct = Math.min((task.durationDays / 16) * 100, 100 - leftPct);
              const assignee = members.find((m) => m.id === task.assigneeIds[0]) ?? members[0];

              return (
                <div key={task.id} className="relative h-12 flex items-center">
                  <div
                    onClick={() => setSelectedTaskId(task.id)}
                    className="absolute h-10 rounded-full flex items-center justify-between px-2.5 gap-2 shadow-sm border cursor-pointer hover:brightness-110 transition-all"
                    style={{
                      left: `${leftPct}%`,
                      width: `${Math.max(widthPct, 26)}%`,
                      backgroundColor: `${task.accentColor}26`,
                      borderColor: `${task.accentColor}66`,
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar member={assignee} size="xs" />
                      <span className="text-xs font-semibold text-white truncate">{task.title}</span>
                    </div>

                    <div
                      className="flex items-center gap-1.5 flex-shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {permissions.canEditTimeline && (
                        <>
                          <button
                            onClick={() => rescheduleTask(task.id, task.startDay - 1, task.durationDays)}
                            className="p-0.5 rounded bg-canvas/70 hover:bg-canvas text-zinc-300"
                            title="Lùi 1 ngày"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => rescheduleTask(task.id, task.startDay + 1, task.durationDays)}
                            className="p-0.5 rounded bg-canvas/70 hover:bg-canvas text-zinc-300"
                            title="Tiến 1 ngày"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      {currentUser.role !== "viewer" && (
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={task.progress}
                          onChange={(e) => updateTaskProgress(task.id, Number(e.target.value))}
                          className="w-12 accent-[#A45CFC] cursor-pointer"
                          aria-label={`Tiến độ ${task.title}`}
                        />
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-canvas/80 text-[11px] font-semibold text-white">
                        {task.progress}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
