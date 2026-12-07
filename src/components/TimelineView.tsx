"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Download, Calendar, GanttChartSquare, Globe } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Avatar } from "@/components/Avatar";

const WEEK_DAYS = [
  { iso: "2026-12-07", label: "T2 · 7" },
  { iso: "2026-12-08", label: "T3 · 8" },
  { iso: "2026-12-09", label: "T4 · 9" },
  { iso: "2026-12-10", label: "T5 · 10" },
  { iso: "2026-12-11", label: "T6 · 11" },
  { iso: "2026-12-12", label: "T7 · 12" },
  { iso: "2026-12-13", label: "CN · 13" },
];

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
const GANTT_DAYS = Array.from({ length: 16 }, (_, i) => i + 7); // Dec 7..22
const TODAY_COL = 1; // Dec 7

function parseHour(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 9) + (m || 0) / 60;
}

export function TimelineView() {
  const {
    tasks,
    members,
    projects,
    activeProjectId,
    permissions,
    rescheduleTask,
    setSelectedTaskId,
    searchQuery,
    notify,
  } = useApp();

  const [mode, setMode] = useState<"schedule" | "gantt">("schedule");

  const filtered = tasks.filter((t) => {
    const matchProject = activeProjectId === "all" || t.projectId === activeProjectId;
    const matchSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchProject && matchSearch;
  });

  const exportCsv = () => {
    const headers = [
      "Tiêu đề",
      "Dự án",
      "Trạng thái",
      "Ngày bắt đầu",
      "Ngày kết thúc",
      "Khung giờ",
      "Subtasks",
      "Tiến độ (%)",
    ];
    const rows = filtered.map((t) => {
      const pName = projects.find((p) => p.id === t.projectId)?.name ?? "";
      return [
        t.title,
        pName,
        t.status,
        t.startDate,
        t.endDate,
        `${t.startTime}-${t.endTime}`,
        `${t.checklistDone}/${t.checklistTotal}`,
        `${t.progress}%`,
      ]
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
    notify("Đã xuất báo cáo Timeline CSV (UTF-8).", "success");
  };

  return (
    <div className="bg-surface border border-stroke rounded-2xl p-5 space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 bg-elevated p-1 rounded-xl border border-stroke text-xs">
            <button
              onClick={() => setMode("schedule")}
              className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition ${
                mode === "schedule" ? "bg-[#4F6BFF] text-white font-semibold" : "text-zinc-400 hover:text-white"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> Lịch tuần theo giờ
            </button>
            <button
              onClick={() => setMode("gantt")}
              className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition ${
                mode === "gantt" ? "bg-[#4F6BFF] text-white font-semibold" : "text-zinc-400 hover:text-white"
              }`}
            >
              <GanttChartSquare className="w-3.5 h-3.5" /> Biểu đồ Gantt
            </button>
          </div>

          <span className="px-3 py-1.5 rounded-xl bg-elevated border border-stroke text-xs text-zinc-300">
            07 Th12 – 13 Th12, 2026
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-elevated border border-stroke text-xs text-zinc-400">
            <Globe className="w-3.5 h-3.5 text-[#38BDF8]" /> Ho Chi Minh (UTC +7)
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[11px] text-zinc-400 hidden xl:inline">
            % tiến độ tự động đồng bộ từ checklist việc con
          </span>
          <button
            onClick={exportCsv}
            className="px-3 py-1.5 rounded-xl bg-elevated hover:bg-zinc-800 border border-stroke text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#22C55E]" /> Xuất CSV
          </button>
        </div>
      </div>

      {/* MODE 1: Weekly Hourly Calendar Grid (Inspired by image_81d69e.jpg in Charcoal Dark) */}
      {mode === "schedule" && (
        <div className="overflow-x-auto">
          <div className="min-w-[920px]">
            <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-stroke pb-3 text-center text-xs font-semibold text-zinc-300">
              <div className="text-zinc-500">Giờ</div>
              {WEEK_DAYS.map((d, idx) => (
                <div key={d.iso} className="flex justify-center">
                  <span
                    className={`px-2.5 py-1 rounded-lg ${
                      idx === 0 ? "bg-[#4F6BFF]/20 text-[#93A8FF] border border-[#4F6BFF]/40" : ""
                    }`}
                  >
                    {d.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] relative">
              {/* Hour labels column */}
              <div className="border-r border-stroke">
                {HOURS.map((hr) => (
                  <div
                    key={hr}
                    className="h-20 pr-2.5 pt-2 text-right text-[11px] font-mono text-zinc-500 border-b border-stroke/60"
                  >
                    {String(hr).padStart(2, "0")}:00
                  </div>
                ))}
              </div>

              {/* 7 Day Columns */}
              {WEEK_DAYS.map((day) => {
                const dayTasks = filtered.filter((t) => t.startDate === day.iso);
                return (
                  <div key={day.iso} className="relative border-r border-stroke/60 last:border-r-0">
                    {HOURS.map((hr) => (
                      <div key={hr} className="h-20 border-b border-stroke/50" />
                    ))}

                    {dayTasks.map((task) => {
                      const startH = Math.max(8, Math.min(17, parseHour(task.startTime)));
                      const endH = Math.max(startH + 1, Math.min(18, parseHour(task.endTime)));
                      const topPx = (startH - 8) * 80 + 4;
                      const heightPx = Math.max(68, (endH - startH) * 80 - 8);
                      const owner = members.find((m) => m.id === task.assigneeIds[0]) ?? members[0];

                      return (
                        <div
                          key={task.id}
                          onClick={() => setSelectedTaskId(task.id)}
                          style={{
                            top: `${topPx}px`,
                            height: `${heightPx}px`,
                            backgroundColor: `${task.accentColor}1A`,
                            borderColor: `${task.accentColor}4D`,
                          }}
                          className="absolute left-1.5 right-1.5 rounded-xl border p-2.5 cursor-pointer hover:brightness-110 transition overflow-hidden flex flex-col justify-between"
                        >
                          <div
                            className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full"
                            style={{ backgroundColor: task.accentColor }}
                          />
                          <div className="pl-2 min-w-0">
                            <p className="text-xs font-bold text-white leading-tight line-clamp-2">
                              {task.title}
                            </p>
                            <p className="text-[10px] text-zinc-300 mt-0.5 font-mono">
                              {task.startTime} – {task.endTime}
                            </p>
                          </div>

                          <div className="pl-2 space-y-1">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-zinc-300">
                                {task.checklistDone}/{task.checklistTotal} việc con · <strong>{task.progress}%</strong>
                              </span>
                              <Avatar member={owner} size="xs" />
                            </div>
                            <div className="h-1 bg-canvas/70 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${task.progress}%`, backgroundColor: task.accentColor }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: Multi-Day Gantt Chart (100% Synced % with Subtasks) */}
      {mode === "gantt" && (
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[880px]">
            <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1 pb-3 border-b border-stroke text-center text-xs text-zinc-500">
              {GANTT_DAYS.map((dom, idx) => (
                <div key={dom} className="flex justify-center">
                  <span
                    className={`px-2 py-0.5 rounded-full font-medium ${
                      idx + 1 === TODAY_COL ? "bg-[#4F6BFF] text-white" : "text-zinc-400"
                    }`}
                  >
                    {dom}/12
                  </span>
                </div>
              ))}
            </div>

            <div className="relative mt-4 space-y-3.5">
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#4F6BFF]/70 z-10"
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
                      className="absolute h-10 rounded-full flex items-center justify-between px-2.5 gap-2 border cursor-pointer hover:brightness-110 transition-all overflow-hidden"
                      style={{
                        left: `${leftPct}%`,
                        width: `${Math.max(widthPct, 28)}%`,
                        backgroundColor: `${task.accentColor}22`,
                        borderColor: `${task.accentColor}66`,
                      }}
                    >
                      {/* Live progress fill behind pill */}
                      <div
                        className="absolute inset-y-0 left-0 opacity-25 pointer-events-none transition-all"
                        style={{ width: `${task.progress}%`, backgroundColor: task.accentColor }}
                      />

                      <div className="relative z-10 flex items-center gap-2 min-w-0">
                        <Avatar member={assignee} size="xs" />
                        <span className="text-xs font-semibold text-white truncate">{task.title}</span>
                      </div>

                      <div
                        className="relative z-10 flex items-center gap-1.5 flex-shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {permissions.canEditTimeline && (
                          <>
                            <button
                              onClick={() => rescheduleTask(task.id, task.startDay - 1, task.durationDays)}
                              className="p-0.5 rounded bg-canvas/75 hover:bg-canvas text-zinc-300"
                              title="Lùi 1 ngày"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => rescheduleTask(task.id, task.startDay + 1, task.durationDays)}
                              className="p-0.5 rounded bg-canvas/75 hover:bg-canvas text-zinc-300"
                              title="Tiến 1 ngày"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <span
                          title="Đồng bộ tự động theo số việc con hoàn thành"
                          className="px-2 py-0.5 rounded-full bg-canvas/85 text-[11px] font-semibold text-white whitespace-nowrap"
                        >
                          {task.checklistDone}/{task.checklistTotal} · {task.progress}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
