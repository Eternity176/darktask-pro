"use client";

import React from "react";
import { useApp } from "@/context/AppContext";

const DAYS = Array.from({ length: 16 }, (_, i) => i + 1);
const TODAY_COL = 7;

export function TimelineView() {
  const { tasks, members, currentUser, updateTaskProgress, searchQuery } = useApp();

  const filtered = tasks.filter((t) =>
    t.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="bg-surface border border-stroke rounded-2xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">Mobile App v2.4 — Lịch trình Gantt</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Tháng 12, 2026 · Kéo thanh trượt để cập nhật tiến độ (khóa với Viewer)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {members.map((m) => (
              <div
                key={m.id}
                title={`${m.name} (${m.role})`}
                className="w-8 h-8 rounded-full border-2 border-surface flex items-center justify-center text-[11px] font-bold text-white"
                style={{ backgroundColor: m.avatarColor }}
              >
                {m.initials}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Gantt Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[820px]">
          {/* Day Header */}
          <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1 pb-3 border-b border-stroke text-center text-xs text-zinc-500">
            {DAYS.map((day) => (
              <div key={day} className="flex justify-center">
                <span
                  className={`px-2 py-0.5 rounded-full font-medium ${
                    day === TODAY_COL
                      ? "bg-[#A45CFC] text-white"
                      : "text-zinc-400"
                  }`}
                >
                  {day}
                </span>
              </div>
            ))}
          </div>

          {/* Task Pill Rows */}
          <div className="relative mt-4 space-y-4">
            {/* Today Vertical Line */}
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
                    className="absolute h-10 rounded-full flex items-center justify-between px-2.5 gap-2 shadow-sm border border-white/10 transition-all"
                    style={{
                      left: `${leftPct}%`,
                      width: `${Math.max(widthPct, 22)}%`,
                      backgroundColor: `${task.accentColor}26`,
                      borderColor: `${task.accentColor}66`,
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-white"
                        style={{ backgroundColor: task.accentColor }}
                      >
                        {assignee.initials}
                      </span>
                      <span className="text-xs font-semibold text-white truncate">
                        {task.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {currentUser.role !== "viewer" && (
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={task.progress}
                          onChange={(e) => updateTaskProgress(task.id, Number(e.target.value))}
                          className="w-14 accent-[#A45CFC] cursor-pointer"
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
