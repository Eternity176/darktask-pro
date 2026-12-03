"use client";

import React from "react";
import {
  LayoutGrid,
  GanttChartSquare,
  CheckSquare,
  Settings,
  MessageSquare,
  FolderClosed,
  Search,
  Plus,
  LogOut,
  Shield,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { NavSection, Role } from "@/types";
import { ROLE_META } from "@/lib/rbac";
import { OverviewView } from "@/components/OverviewView";
import { TimelineView } from "@/components/TimelineView";
import { TasksView } from "@/components/TasksView";
import { FilesView } from "@/components/FilesView";
import { MessagesView } from "@/components/MessagesView";
import { SettingsView } from "@/components/SettingsView";
import { TaskModal } from "@/components/TaskModal";

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "timeline", label: "Timeline", icon: GanttChartSquare },
  { id: "tasks", label: "Tasks", icon: CheckSquare },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "messages", label: "Messages", icon: MessageSquare },
  { id: "files", label: "Files", icon: FolderClosed },
];

const ROLES: Role[] = ["owner", "manager", "member", "viewer"];

export default function HomePage() {
  const {
    activeSection,
    setActiveSection,
    searchQuery,
    setSearchQuery,
    currentUser,
    switchUserByRole,
    permissions,
    setTaskModalOpen,
    notify,
    toast,
  } = useApp();

  const sectionTitles: Record<NavSection, string> = {
    overview: "Overview",
    timeline: "Timeline",
    tasks: "Tasks",
    settings: "Settings",
    messages: "Messages",
    files: "Files",
  };

  return (
    <div className="min-h-screen flex bg-canvas text-white">
      {/* Left Sidebar */}
      <aside className="w-60 hidden md:flex flex-col justify-between border-r border-stroke bg-[#161616] px-4 py-6 flex-shrink-0">
        <div>
          <div className="flex items-center gap-2.5 px-3 mb-9">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#A45CFC] to-[#1CBCFC] flex items-center justify-center font-extrabold text-sm">
              DT
            </div>
            <span className="font-bold text-base tracking-tight">DarkTask</span>
          </div>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    active
                      ? "bg-surface text-white border border-stroke"
                      : "text-zinc-400 hover:text-white hover:bg-surface/50"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? "text-[#A45CFC]" : ""}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          onClick={() => notify("Đang chạy Demo Mode — cấu hình Supabase Auth để bật đăng xuất thật.", "info")}
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-zinc-400 hover:text-white hover:bg-surface/50 transition"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-18 px-6 py-4 border-b border-stroke flex flex-wrap items-center justify-between gap-4 bg-canvas/95 sticky top-0 z-20 backdrop-blur">
          <div className="flex items-center gap-5">
            <h1 className="text-xl font-bold">{sectionTitles[activeSection]}</h1>
            <div className="relative hidden sm:block">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm task, tệp tin..."
                className="w-60 bg-surface border border-stroke rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A45CFC]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Live 4-Tier Role Switcher */}
            <div className="flex items-center gap-1.5 bg-surface border border-stroke rounded-xl px-2.5 py-1.5">
              <Shield className="w-3.5 h-3.5 text-[#A45CFC]" />
              <select
                value={currentUser.role}
                onChange={(e) => switchUserByRole(e.target.value as Role)}
                aria-label="Chuyển đổi cấp độ người dùng"
                className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r} className="bg-surface text-white">
                    Cấp {ROLE_META[r].level}: {ROLE_META[r].label}
                  </option>
                ))}
              </select>
            </div>

            {/* Signature Orange Quick-Create Button */}
            <button
              onClick={() => {
                if (!permissions.canCreateTask) {
                  notify("Cấp độ Viewer không có quyền tạo công việc mới.", "warning");
                  return;
                }
                setTaskModalOpen(true);
              }}
              title="Tạo công việc mới"
              className="w-9 h-9 rounded-full bg-[#F44C1C] hover:bg-[#e24215] text-white flex items-center justify-center shadow-lg shadow-[#F44C1C]/25 transition"
            >
              <Plus className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 pl-1">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white"
                style={{ backgroundColor: currentUser.avatarColor }}
              >
                {currentUser.initials}
              </div>
              <div className="hidden lg:block leading-tight">
                <p className="text-xs font-semibold">{currentUser.name}</p>
                <p className="text-[11px] text-zinc-400">{ROLE_META[currentUser.role].label}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Nav */}
        <div className="flex md:hidden overflow-x-auto gap-2 px-4 py-2.5 border-b border-stroke bg-[#161616]">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                activeSection === item.id ? "bg-[#A45CFC] text-white" : "text-zinc-400"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Active View */}
        <main className="flex-1 p-6 max-w-[1440px] w-full mx-auto">
          {activeSection === "overview" && <OverviewView />}
          {activeSection === "timeline" && <TimelineView />}
          {activeSection === "tasks" && <TasksView />}
          {activeSection === "files" && <FilesView />}
          {activeSection === "messages" && <MessagesView />}
          {activeSection === "settings" && <SettingsView />}
        </main>
      </div>

      <TaskModal />

      {/* RBAC & Action Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border text-xs font-medium shadow-xl ${
            toast.tone === "warning"
              ? "bg-[#2A1712] border-[#F44C1C]/60 text-[#FFBDA8]"
              : toast.tone === "success"
              ? "bg-[#10261D] border-[#0CCC84]/60 text-[#8BF5C9]"
              : "bg-surface border-stroke text-zinc-100"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
