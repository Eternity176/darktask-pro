"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, FolderKanban, Users, ArrowUpRight } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { MONTHLY_TASK_DONE } from "@/data/seed";

export function OverviewView() {
  const { tasks, projects, members, setActiveSection } = useApp();
  const [range, setRange] = useState<"month" | "week">("month");

  const doneCount = tasks.filter((t) => t.status === "done").length;
  const inProgressCount = tasks.filter((t) => t.status === "in_progress" || t.status === "review").length;
  const currentProject = projects[0];

  const chartData =
    range === "month"
      ? MONTHLY_TASK_DONE
      : [
          { label: "T2", value: 6 },
          { label: "T3", value: 9 },
          { label: "T4", value: 14 },
          { label: "T5", value: 11 },
          { label: "T6", value: 16 },
          { label: "T7", value: 12 },
          { label: "CN", value: 8 },
        ];

  const maxVal = Math.max(...chartData.map((d) => d.value), 1);
  const w = 620;
  const h = 210;
  const padX = 28;
  const padY = 24;
  const stepX = (w - padX * 2) / (chartData.length - 1);

  const pts = chartData.map((d, i) => ({
    x: padX + i * stepX,
    y: h - padY - (d.value / maxVal) * (h - padY * 2.2),
    ...d,
  }));

  const buildSmoothPath = (points: typeof pts) => {
    if (points.length === 0) return "";
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const linePath = buildSmoothPath(pts);
  const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${h - padY} L ${pts[0].x} ${h - padY} Z`;
  const peak = pts.reduce((a, b) => (b.value > a.value ? b : a), pts[0]);

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-surface border border-stroke rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400">Task hoàn thành</p>
            <p className="text-2xl font-bold mt-1">{doneCount + 708}</p>
            <p className="text-xs text-[#0CCC84] mt-1">+12% so với tuần trước</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#1CBCFC]/15 text-[#1CBCFC] flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface border border-stroke rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400">Đang thực hiện</p>
            <p className="text-2xl font-bold mt-1">{inProgressCount}</p>
            <p className="text-xs text-[#F44C1C] mt-1">2 việc chờ duyệt Review</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#F44C1C]/15 text-[#F44C1C] flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface border border-stroke rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400">Dự án đang chạy</p>
            <p className="text-2xl font-bold mt-1">{projects.length}</p>
            <p className="text-xs text-[#A45CFC] mt-1">Tiến độ trung bình 79%</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#A45CFC]/15 text-[#A45CFC] flex items-center justify-center">
            <FolderKanban className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface border border-stroke rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400">Thành viên 4 cấp độ</p>
            <p className="text-2xl font-bold mt-1">{members.length}</p>
            <p className="text-xs text-zinc-400 mt-1">Owner · Manager · Member · Viewer</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#0CCC84]/15 text-[#0CCC84] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Chart + Current Project Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-surface border border-stroke rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold">Task Done</h2>
              <p className="text-xs text-zinc-400">Tốc độ hoàn thành công việc theo chu kỳ</p>
            </div>
            <div className="flex items-center gap-1 bg-elevated p-1 rounded-lg border border-stroke text-xs">
              <button
                onClick={() => setRange("week")}
                className={`px-3 py-1 rounded-md transition ${
                  range === "week" ? "bg-[#A45CFC] text-white font-medium" : "text-zinc-400 hover:text-white"
                }`}
              >
                Tuần
              </button>
              <button
                onClick={() => setRange("month")}
                className={`px-3 py-1 rounded-md transition ${
                  range === "month" ? "bg-[#A45CFC] text-white font-medium" : "text-zinc-400 hover:text-white"
                }`}
              >
                Tháng
              </button>
            </div>
          </div>

          <svg viewBox={`0 0 ${w} ${h + 20}`} className="w-full h-auto">
            <defs>
              <linearGradient id="purpleArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#A45CFC" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#A45CFC" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {[0.25, 0.5, 0.75, 1].map((ratio, idx) => {
              const y = h - padY - ratio * (h - padY * 2.2);
              return (
                <line
                  key={idx}
                  x1={padX}
                  x2={w - padX}
                  y1={y}
                  y2={y}
                  stroke="#262626"
                  strokeDasharray="4 4"
                />
              );
            })}

            <path d={areaPath} fill="url(#purpleArea)" />
            <path d={linePath} fill="none" stroke="#A45CFC" strokeWidth="3" strokeLinecap="round" />

            {/* Highlight peak tooltip */}
            <circle cx={peak.x} cy={peak.y} r="5" fill="#A45CFC" stroke="#141414" strokeWidth="2.5" />
            <rect x={peak.x - 24} y={peak.y - 30} width="48" height="22" rx="6" fill="#A45CFC" />
            <text
              x={peak.x}
              y={peak.y - 15}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11"
              fontWeight="700"
            >
              {peak.value}
            </text>

            {pts.map((p) => (
              <text
                key={p.label}
                x={p.x}
                y={h + 6}
                textAnchor="middle"
                fill="#71717A"
                fontSize="11"
              >
                {p.label}
              </text>
            ))}
          </svg>
        </div>

        {/* Current Project Card */}
        <div className="lg:col-span-4 bg-surface border border-stroke rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">Dự án trọng tâm</span>
              <button
                onClick={() => setActiveSection("tasks")}
                className="text-xs text-[#A45CFC] hover:underline inline-flex items-center gap-1"
              >
                Mở Kanban <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <h3 className="text-xl font-bold mt-3">{currentProject.name}</h3>
            <p className="text-sm text-zinc-400 mt-1">{currentProject.subtitle}</p>

            <div className="mt-6">
              <div className="flex justify-between text-xs mb-2">
                <span className="text-zinc-400">Tiến độ tổng thể</span>
                <span className="font-semibold text-white">{currentProject.progress}%</span>
              </div>
              <div className="h-2.5 bg-elevated rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#F44C1C]"
                  style={{ width: `${currentProject.progress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-stroke flex items-center justify-between">
            <div className="flex -space-x-2">
              {members.slice(0, 4).map((m) => (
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
            <button
              onClick={() => setActiveSection("timeline")}
              className="px-3.5 py-1.5 rounded-lg bg-elevated hover:bg-zinc-800 border border-stroke text-xs font-medium transition"
            >
              Xem Timeline
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
