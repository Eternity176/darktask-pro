"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  ListChecks,
  ArrowUpRight,
  Pencil,
  Plus,
  CalendarClock,
  Users,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { MONTHLY_TASK_DONE } from "@/data/seed";
import { Avatar } from "@/components/Avatar";
import { ROLE_META } from "@/lib/rbac";

export function OverviewView() {
  const {
    tasks,
    projects,
    members,
    activeProjectId,
    permissions,
    setActiveSection,
    setProjectModalOpen,
    setEditingProjectId,
    setSelectedTaskId,
  } = useApp();
  const [range, setRange] = useState<"month" | "week">("month");

  const scopedTasks =
    activeProjectId === "all" ? tasks : tasks.filter((t) => t.projectId === activeProjectId);

  const todoCount = scopedTasks.filter((t) => t.status === "todo").length;
  const inProgressCount = scopedTasks.filter((t) => t.status === "in_progress").length;
  const reviewCount = scopedTasks.filter((t) => t.status === "review").length;
  const doneCount = scopedTasks.filter((t) => t.status === "done").length;

  const totalSubtasks = scopedTasks.reduce((s, t) => s + t.checklistTotal, 0);
  const doneSubtasks = scopedTasks.reduce((s, t) => s + t.checklistDone, 0);
  const subtaskRate = totalSubtasks > 0 ? Math.round((doneSubtasks / totalSubtasks) * 100) : 0;

  const urgentOpen = scopedTasks.filter(
    (t) => t.status !== "done" && (t.priority === "urgent" || t.priority === "high")
  ).length;

  // Upcoming non-done tasks sorted by endDate & startTime
  const upcomingTasks = [...scopedTasks]
    .filter((t) => t.status !== "done")
    .sort((a, b) => `${a.endDate} ${a.startTime}`.localeCompare(`${b.endDate} ${b.startTime}`))
    .slice(0, 5);

  // Per-member workload & performance stats
  const memberStats = members.map((m) => {
    const assigned = scopedTasks.filter((t) => t.assigneeIds.includes(m.id));
    const completed = assigned.filter((t) => t.status === "done").length;
    const active = assigned.filter((t) => t.status === "in_progress" || t.status === "review").length;
    const avgPct =
      assigned.length > 0
        ? Math.round(assigned.reduce((s, t) => s + t.progress, 0) / assigned.length)
        : 0;
    return { member: m, total: assigned.length, completed, active, avgPct };
  });

  const chartData =
    range === "month"
      ? MONTHLY_TASK_DONE.map((item, idx) =>
          idx === MONTHLY_TASK_DONE.length - 1 ? { ...item, value: doneCount } : item
        )
      : [
          { label: "T2", value: 2 },
          { label: "T3", value: 4 },
          { label: "T4", value: 5 },
          { label: "T5", value: 3 },
          { label: "T6", value: 6 },
          { label: "T7", value: 4 },
          { label: "CN", value: doneCount },
        ];

  const maxVal = Math.max(...chartData.map((d) => d.value), 1);
  const w = 620;
  const h = 200;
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

  const statusRows = [
    { label: "To Do", count: todoCount, color: "#38BDF8" },
    { label: "In Progress", count: inProgressCount, color: "#F59E0B" },
    { label: "Review", count: reviewCount, color: "#8B5CF6" },
    { label: "Done", count: doneCount, color: "#22C55E" },
  ];

  return (
    <div className="space-y-6">
      {/* Row 1: 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-surface border border-stroke rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400">Task hoàn thành</p>
            <p className="text-2xl font-bold mt-1">
              {doneCount}{" "}
              <span className="text-sm font-normal text-zinc-500">/ {scopedTasks.length}</span>
            </p>
            <p className="text-xs text-[#22C55E] mt-1">
              {scopedTasks.length > 0 ? Math.round((doneCount / scopedTasks.length) * 100) : 0}% tổng công việc
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface border border-stroke rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400">Đang làm &amp; Chờ duyệt</p>
            <p className="text-2xl font-bold mt-1">{inProgressCount + reviewCount}</p>
            <p className="text-xs text-[#F59E0B] mt-1">{reviewCount} việc chờ duyệt Review</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface border border-stroke rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400">Tiến độ Subtasks đồng bộ</p>
            <p className="text-2xl font-bold mt-1">{subtaskRate}%</p>
            <p className="text-xs text-[#38BDF8] mt-1">
              {doneSubtasks}/{totalSubtasks} việc con hoàn tất
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center">
            <ListChecks className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface border border-stroke rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400">Ưu tiên Cao / Khẩn cấp</p>
            <p className="text-2xl font-bold mt-1">{urgentOpen}</p>
            <p className="text-xs text-[#EF4444] mt-1">Cần bám sát hạn chót</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#EF4444]/15 text-[#EF4444] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Row 2: Task Done Curve + Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-surface border border-stroke rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold">Biểu đồ hoàn thành công việc</h2>
              <p className="text-xs text-zinc-400">Nhịp độ hoàn thành theo chu kỳ</p>
            </div>
            <div className="flex items-center gap-1 bg-elevated p-1 rounded-lg border border-stroke text-xs">
              <button
                onClick={() => setRange("week")}
                className={`px-3 py-1 rounded-md transition ${
                  range === "week" ? "bg-[#4F6BFF] text-white font-medium" : "text-zinc-400 hover:text-white"
                }`}
              >
                Tuần
              </button>
              <button
                onClick={() => setRange("month")}
                className={`px-3 py-1 rounded-md transition ${
                  range === "month" ? "bg-[#4F6BFF] text-white font-medium" : "text-zinc-400 hover:text-white"
                }`}
              >
                Tháng
              </button>
            </div>
          </div>

          <svg viewBox={`0 0 ${w} ${h + 20}`} className="w-full h-auto">
            <defs>
              <linearGradient id="indigoArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4F6BFF" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#4F6BFF" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {[0.25, 0.5, 0.75, 1].map((ratio, idx) => {
              const y = h - padY - ratio * (h - padY * 2.2);
              return (
                <line key={idx} x1={padX} x2={w - padX} y1={y} y2={y} stroke="#2A2D34" strokeDasharray="4 4" />
              );
            })}

            <path d={areaPath} fill="url(#indigoArea)" />
            <path d={linePath} fill="none" stroke="#4F6BFF" strokeWidth="3" strokeLinecap="round" />

            <circle cx={peak.x} cy={peak.y} r="5" fill="#4F6BFF" stroke="#16171A" strokeWidth="2.5" />
            <rect x={peak.x - 24} y={peak.y - 30} width="48" height="22" rx="6" fill="#4F6BFF" />
            <text x={peak.x} y={peak.y - 15} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
              {peak.value}
            </text>

            {pts.map((p) => (
              <text key={p.label} x={p.x} y={h + 6} textAnchor="middle" fill="#8B92A0" fontSize="11">
                {p.label}
              </text>
            ))}
          </svg>
        </div>

        {/* Status Distribution */}
        <div className="lg:col-span-4 bg-surface border border-stroke rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold">Phân bổ trạng thái</h2>
            <p className="text-xs text-zinc-400 mt-0.5">Tỷ trọng công việc trên bảng Kanban</p>

            <div className="mt-5 space-y-4">
              {statusRows.map((row) => {
                const pct = scopedTasks.length > 0 ? Math.round((row.count / scopedTasks.length) * 100) : 0;
                return (
                  <div key={row.label}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="flex items-center gap-2 text-zinc-200 font-medium">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: row.color }} />
                        {row.label}
                      </span>
                      <span className="text-zinc-400">
                        <strong className="text-white">{row.count}</strong> ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-elevated rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: row.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            onClick={() => setActiveSection("tasks")}
            className="mt-6 w-full py-2 rounded-xl bg-elevated hover:bg-zinc-800 border border-stroke text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
          >
            Mở bảng Kanban <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Row 3: Upcoming Tasks + Per-Member Performance Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upcoming Deadlines */}
        <div className="lg:col-span-6 bg-surface border border-stroke rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#F59E0B]" />
              <h2 className="text-base font-semibold">Các việc sắp tới hạn</h2>
            </div>
            <button
              onClick={() => setActiveSection("timeline")}
              className="text-xs text-[#38BDF8] hover:underline"
            >
              Xem lịch Timeline
            </button>
          </div>

          <div className="space-y-3">
            {upcomingTasks.length === 0 && (
              <p className="text-xs text-zinc-500 py-4 text-center">Không có công việc tồn đọng sắp tới hạn.</p>
            )}
            {upcomingTasks.map((t) => {
              const owner = members.find((m) => m.id === t.assigneeIds[0]) ?? members[0];
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedTaskId(t.id)}
                  className="w-full text-left p-3.5 rounded-xl bg-elevated/70 hover:bg-elevated border border-stroke flex items-center justify-between gap-3 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-1 h-10 rounded-full flex-shrink-0"
                      style={{ backgroundColor: t.accentColor }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{t.title}</p>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        {t.dueDate} · {t.startTime}–{t.endTime} · Subtasks {t.checklistDone}/{t.checklistTotal} ({t.progress}%)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 flex-shrink-0">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase ${
                        t.priority === "urgent"
                          ? "bg-[#EF4444]/15 text-[#FCA5A5]"
                          : t.priority === "high"
                          ? "bg-[#F59E0B]/15 text-[#FCD34D]"
                          : "bg-zinc-700/60 text-zinc-300"
                      }`}
                    >
                      {t.priority}
                    </span>
                    <Avatar member={owner} size="xs" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Per-Member Statistics */}
        <div className="lg:col-span-6 bg-surface border border-stroke rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#8B5CF6]" />
              <h2 className="text-base font-semibold">Thống kê hiệu suất theo nhân viên</h2>
            </div>
            <span className="text-xs text-zinc-400">{members.length} thành viên</span>
          </div>

          <div className="space-y-4">
            {memberStats.map(({ member, total, completed, active, avgPct }) => (
              <div key={member.id} className="p-3.5 rounded-xl bg-elevated/60 border border-stroke">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar member={member} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{member.name}</p>
                      <p className="text-[11px] text-zinc-400">
                        {ROLE_META[member.role].label} · {total} việc ({completed} xong · {active} đang làm)
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-white">{avgPct}%</span>
                </div>
                <div className="h-1.5 bg-canvas rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${avgPct}%`,
                      backgroundColor: avgPct >= 80 ? "#22C55E" : avgPct >= 45 ? "#F59E0B" : "#EF4444",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 4: Projects Strip */}
      <div className="bg-surface border border-stroke rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold">Dự án đang triển khai</h2>
          {permissions.canManageProjects && (
            <button
              onClick={() => {
                setEditingProjectId(null);
                setProjectModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#4F6BFF] hover:bg-[#3f5bef] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm dự án
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((p) => {
            const pTasks = tasks.filter((t) => t.projectId === p.id);
            const pPct =
              pTasks.length > 0
                ? Math.round(pTasks.reduce((s, t) => s + t.progress, 0) / pTasks.length)
                : 0;
            return (
              <div key={p.id} className="p-4 rounded-xl bg-elevated/70 border border-stroke flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">{p.name}</h3>
                    <p className="text-xs text-zinc-400 mt-0.5">{p.subtitle}</p>
                  </div>
                  {permissions.canManageProjects && (
                    <button
                      onClick={() => {
                        setEditingProjectId(p.id);
                        setProjectModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg hover:bg-surface text-zinc-400 hover:text-white"
                      title="Sửa / Xóa dự án"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-zinc-400">{pTasks.length} công việc</span>
                    <span className="font-semibold text-white">{pPct}%</span>
                  </div>
                  <div className="h-2 bg-canvas rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pPct}%`, backgroundColor: p.color }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
