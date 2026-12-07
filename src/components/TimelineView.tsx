"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Plus, MessageSquare, Paperclip, MoreHorizontal } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Avatar } from "@/components/Avatar";
import { PRIORITY_META, getPriorityColor } from "@/lib/priority";
import { Task, TaskPriority } from "@/types";

const DAY_HEADERS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "CN"];
const PRIORITIES: TaskPriority[] = ["urgent", "high", "medium", "low"];

function toIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function buildMonthWeeks(year: number, monthIndex: number): Date[][] {
  const first = new Date(year, monthIndex, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const cursor = new Date(year, monthIndex, 1 - startOffset);
  const weeks: Date[][] = [];
  for (let w = 0; w < 5; w++) {
    const row: Date[] = [];
    for (let d = 0; d < 7; d++) {
      row.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(row);
  }
  return weeks;
}

export function TimelineView() {
  const {
    tasks,
    members,
    projects,
    activeProjectId,
    permissions,
    setSelectedTaskId,
    setTaskModalOpen,
    searchQuery,
    notify,
  } = useApp();

  const [year, setYear] = useState(2026);
  const [monthIndex, setMonthIndex] = useState(11);
  const todayIso = "2026-12-07";

  const weeks = useMemo(() => buildMonthWeeks(year, monthIndex), [year, monthIndex]);

  const filtered = useMemo(
    () =>
      tasks.filter((t) => {
        const matchProject = activeProjectId === "all" || t.projectId === activeProjectId;
        const matchSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
        return matchProject && matchSearch;
      }),
    [tasks, activeProjectId, searchQuery]
  );

  const shiftMonth = (delta: number) => {
    const d = new Date(year, monthIndex + delta, 1);
    setYear(d.getFullYear());
    setMonthIndex(d.getMonth());
  };

  const exportCsv = () => {
    const headers = [
      "Tiêu đề",
      "Dự án",
      "Độ khẩn cấp",
      "Trạng thái",
      "Ngày bắt đầu",
      "Ngày kết thúc",
      "Giờ",
      "Subtasks",
      "Tiến độ (%)",
    ];
    const rows = filtered.map((t) => {
      const pName = projects.find((p) => p.id === t.projectId)?.name ?? "";
      return [
        t.title,
        pName,
        PRIORITY_META[t.priority].label,
        t.status,
        t.startDate || "2026-12-07",
        t.endDate || "2026-12-09",
        `${t.startTime || "09:00"}-${t.endTime || "11:00"}`,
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
    a.download = "darktask-calendar-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify("Đã xuất báo cáo lịch CSV (UTF-8).", "success");
  };

  return (
    <div className="bg-surface border border-stroke rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {permissions.canCreateTask && (
            <button
              onClick={() => setTaskModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-elevated hover:bg-zinc-800 border border-stroke text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm Task
            </button>
          )}

          <div className="flex items-center gap-1 bg-elevated border border-stroke rounded-xl px-2 py-1 text-xs">
            <button
              onClick={() => shiftMonth(-1)}
              className="p-1 rounded-lg hover:bg-surface text-zinc-400 hover:text-white"
              title="Tháng trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setYear(2026);
                setMonthIndex(11);
              }}
              className="px-2.5 py-1 font-semibold text-white hover:text-[#4F6BFF]"
            >
              Tháng {monthIndex + 1}, {year}
            </button>
            <button
              onClick={() => shiftMonth(1)}
              className="p-1 rounded-lg hover:bg-surface text-zinc-400 hover:text-white"
              title="Tháng sau"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {PRIORITIES.map((p) => (
            <span key={p} className="inline-flex items-center gap-1.5 text-zinc-400">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PRIORITY_META[p].color }} />
              {PRIORITY_META[p].label}
            </span>
          ))}
          <button
            onClick={exportCsv}
            className="ml-1 px-3 py-1.5 rounded-xl bg-elevated hover:bg-zinc-800 border border-stroke text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#22C55E]" /> CSV
          </button>
        </div>
      </div>

      {/* Recessed Calendar Grid with Elevated Floating Task Cards */}
      <div className="overflow-x-auto">
        <div className="min-w-[940px] calendar-grid-bg border border-stroke rounded-2xl overflow-hidden">
          <div className="grid grid-cols-7 border-b border-stroke bg-sidebar/90">
            {DAY_HEADERS.map((label) => (
              <div
                key={label}
                className="px-3.5 py-3 text-xs font-semibold text-zinc-400 border-r border-stroke/70 last:border-r-0"
              >
                {label}
              </div>
            ))}
          </div>

          {weeks.map((week, wIdx) => {
            const weekStartIso = toIso(week[0]);
            const weekEndIso = toIso(week[6]);

            const weekTasks: { task: Task; startCol: number; span: number }[] = [];
            filtered.forEach((task) => {
              const sDate = task.startDate || "2026-12-07";
              const eDate = task.endDate || sDate;
              if (eDate < weekStartIso || sDate > weekEndIso) return;
              const clampedStart = sDate < weekStartIso ? weekStartIso : sDate;
              const clampedEnd = eDate > weekEndIso ? weekEndIso : eDate;
              const startCol = week.findIndex((d) => toIso(d) === clampedStart);
              const endCol = week.findIndex((d) => toIso(d) === clampedEnd);
              if (startCol >= 0 && endCol >= startCol) {
                weekTasks.push({ task, startCol: startCol + 1, span: endCol - startCol + 1 });
              }
            });

            weekTasks.sort(
              (a, b) => PRIORITY_META[b.task.priority].rank - PRIORITY_META[a.task.priority].rank
            );

            return (
              <div key={wIdx} className="relative border-b border-stroke/80 last:border-b-0 min-h-[168px]">
                {/* Recessed 7-column Day Grid */}
                <div className="grid grid-cols-7 absolute inset-0 pointer-events-none">
                  {week.map((day) => {
                    const iso = toIso(day);
                    const isCurrentMonth = day.getMonth() === monthIndex;
                    const isToday = iso === todayIso;
                    return (
                      <div
                        key={iso}
                        className={`p-3 border-r border-stroke/60 last:border-r-0 ${
                          !isCurrentMonth ? "opacity-35" : ""
                        }`}
                      >
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold ${
                            isToday ? "bg-[#4F6BFF] text-white" : "text-zinc-500"
                          }`}
                        >
                          {day.getDate()}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Elevated Floating Spanning Cards Layer */}
                <div className="relative z-10 pt-11 pb-4 px-2 space-y-2.5">
                  {weekTasks.map(({ task, startCol, span }) => {
                    const pColor = getPriorityColor(task.priority);
                    const assignees = task.assigneeIds
                      .map((id) => members.find((m) => m.id === id))
                      .filter(Boolean);

                    return (
                      <div key={task.id} className="grid grid-cols-7 gap-2">
                        <div
                          onClick={() => setSelectedTaskId(task.id)}
                          style={{
                            gridColumn: `${startCol} / span ${span}`,
                            borderLeftWidth: "4px",
                            borderLeftColor: pColor,
                          }}
                          className="calendar-float-card rounded-xl px-4 py-3 cursor-pointer transform hover:-translate-y-0.5 transition-all flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-1.5">
                              <div className="w-16 h-1.5 rounded-full bg-canvas/80 overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{ width: `${Math.max(14, task.progress)}%`, backgroundColor: pColor }}
                                />
                              </div>
                              <span
                                className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                                style={{
                                  backgroundColor: PRIORITY_META[task.priority].softBg,
                                  color: pColor,
                                }}
                              >
                                {PRIORITY_META[task.priority].label} · {task.checklistDone}/{task.checklistTotal} ({task.progress}%)
                              </span>
                            </div>

                            <p className="text-sm font-bold text-white truncate">{task.title}</p>

                            <div className="mt-1.5 flex items-center gap-3.5 text-[11px] text-zinc-400">
                              <span className="font-mono">{task.startTime}–{task.endTime}</span>
                              <span className="inline-flex items-center gap-1">
                                <MessageSquare className="w-3.5 h-3.5" /> {task.commentsCount}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Paperclip className="w-3.5 h-3.5" /> {(task.attachments ?? []).length}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            <div className="flex -space-x-2">
                              {assignees.map((m) =>
                                m ? <Avatar key={m.id} member={m} size="sm" className="border-2 border-surface" /> : null
                              )}
                            </div>
                            <MoreHorizontal className="w-4 h-4 text-zinc-400" />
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
    </div>
  );
}
