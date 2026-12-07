"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Plus, MessageSquare, Paperclip } from "lucide-react";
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
  // Shift Monday = 0 .. Sunday = 6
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

  // Default to December 2026 (matches current app date & seed tasks)
  const [year, setYear] = useState(2026);
  const [monthIndex, setMonthIndex] = useState(11); // 0-based: 11 = December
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
    const headers = ["Tiêu đề", "Dự án", "Độ khẩn cấp", "Trạng thái", "Ngày bắt đầu", "Ngày kết thúc", "Giờ", "Subtasks", "Tiến độ (%)"];
    const rows = filtered.map((t) => {
      const pName = projects.find((p) => p.id === t.projectId)?.name ?? "";
      return [
        t.title,
        pName,
        PRIORITY_META[t.priority].label,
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
    a.download = "darktask-calendar-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify("Đã xuất báo cáo lịch CSV (UTF-8).", "success");
  };

  return (
    <div className="bg-surface border border-stroke rounded-2xl p-5 space-y-4">
      {/* Calendar Header Toolbar matching image_82bfde.jpg */}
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

        {/* Unified Priority Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {PRIORITIES.map((p) => (
            <span key={p} className="inline-flex items-center gap-1.5 text-zinc-400">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: PRIORITY_META[p].color }}
              />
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

      {/* Multi-Week Calendar Grid with Spanning Task Cards */}
      <div className="overflow-x-auto">
        <div className="min-w-[920px] border border-stroke rounded-xl overflow-hidden">
          {/* Day Headers */}
          <div className="grid grid-cols-7 border-b border-stroke bg-elevated/60">
            {DAY_HEADERS.map((label) => (
              <div
                key={label}
                className="px-3 py-2.5 text-xs font-semibold text-zinc-400 border-r border-stroke last:border-r-0"
              >
                {label}
              </div>
            ))}
          </div>

          {/* 5 Week Rows */}
          {weeks.map((week, wIdx) => {
            const weekStartIso = toIso(week[0]);
            const weekEndIso = toIso(week[6]);

            // Tasks overlapping this week
            const weekTasks: { task: Task; startCol: number; span: number }[] = [];
            filtered.forEach((task) => {
              if (task.endDate < weekStartIso || task.startDate > weekEndIso) return;
              const clampedStart = task.startDate < weekStartIso ? weekStartIso : task.startDate;
              const clampedEnd = task.endDate > weekEndIso ? weekEndIso : task.endDate;
              const startCol = week.findIndex((d) => toIso(d) === clampedStart);
              const endCol = week.findIndex((d) => toIso(d) === clampedEnd);
              if (startCol >= 0 && endCol >= startCol) {
                weekTasks.push({ task, startCol: startCol + 1, span: endCol - startCol + 1 });
              }
            });

            // Sort urgent first
            weekTasks.sort(
              (a, b) => PRIORITY_META[b.task.priority].rank - PRIORITY_META[a.task.priority].rank
            );

            return (
              <div key={wIdx} className="relative border-b border-stroke last:border-b-0 min-h-[146px]">
                {/* Background 7-column day cells */}
                <div className="grid grid-cols-7 absolute inset-0 pointer-events-none">
                  {week.map((day) => {
                    const iso = toIso(day);
                    const isCurrentMonth = day.getMonth() === monthIndex;
                    const isToday = iso === todayIso;
                    return (
                      <div
                        key={iso}
                        className={`p-2.5 border-r border-stroke last:border-r-0 ${
                          !isCurrentMonth ? "bg-canvas/50 opacity-50" : ""
                        }`}
                      >
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold ${
                            isToday ? "bg-[#4F6BFF] text-white" : "text-zinc-400"
                          }`}
                        >
                          {day.getDate()}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Spanning Task Cards Layer */}
                <div className="relative z-10 pt-10 pb-3 px-1.5 space-y-2">
                  {weekTasks.map(({ task, startCol, span }) => {
                    const pColor = getPriorityColor(task.priority);
                    const assignees = task.assigneeIds
                      .map((id) => members.find((m) => m.id === id))
                      .filter(Boolean);

                    return (
                      <div key={task.id} className="grid grid-cols-7 gap-1.5">
                        <div
                          onClick={() => setSelectedTaskId(task.id)}
                          style={{
                            gridColumn: `${startCol} / span ${span}`,
                            borderColor: `${pColor}55`,
                          }}
                          className="bg-surface hover:bg-elevated border rounded-xl px-3.5 py-2.5 shadow-sm cursor-pointer transition flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            {/* Top Priority + Progress Bar (like image_82bfde.jpg) */}
                            <div className="flex items-center gap-2 mb-1.5">
                              <div className="w-16 h-1.5 rounded-full bg-elevated overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{ width: `${Math.max(12, task.progress)}%`, backgroundColor: pColor }}
                                />
                              </div>
                              <span
                                className="text-[10px] font-bold"
                                style={{ color: pColor }}
                              >
                                {PRIORITY_META[task.priority].label} · {task.checklistDone}/{task.checklistTotal} ({task.progress}%)
                              </span>
                            </div>

                            <p className="text-xs font-bold text-white truncate">{task.title}</p>

                            <div className="mt-1 flex items-center gap-3 text-[11px] text-zinc-400">
                              <span>{task.startTime}–{task.endTime}</span>
                              <span className="inline-flex items-center gap-1">
                                <MessageSquare className="w-3 h-3" /> {task.commentsCount}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Paperclip className="w-3 h-3" /> {(task.attachments ?? []).length}
                              </span>
                            </div>
                          </div>

                          <div className="flex -space-x-1.5 flex-shrink-0">
                            {assignees.map((m) =>
                              m ? <Avatar key={m.id} member={m} size="xs" className="border-2 border-surface" /> : null
                            )}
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
