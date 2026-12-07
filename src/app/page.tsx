"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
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
  FolderKanban,
  Bell,
  Sun,
  Moon,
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
import { ProjectModal } from "@/components/ProjectModal";
import { TaskDetailDrawer } from "@/components/TaskDetailDrawer";
import { ImageLightbox } from "@/components/ImageLightbox";
import { Avatar } from "@/components/Avatar";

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
    activeProjectId,
    setActiveProjectId,
    projects,
    searchQuery,
    setSearchQuery,
    currentUser,
    switchUserByRole,
    permissions,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setTaskModalOpen,
    setProjectModalOpen,
    setEditingProjectId,
    setSelectedTaskId,
    lightbox,
    setLightbox,
    notify,
    toast,
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("darktask_theme") as "dark" | "light" | null;
    const initial = saved === "light" ? "light" : "dark";
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  const applyTheme = (next: "dark" | "light") => {
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem("darktask_theme", next);
  };
  const unreadCount = notifications.filter((n) => !n.read).length;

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
      <aside className="w-60 hidden md:flex flex-col justify-between border-r border-stroke bg-sidebar px-4 py-6 flex-shrink-0">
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

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-elevated border border-stroke text-xs">
            <button
              onClick={() => applyTheme("light")}
              className={`py-1.5 rounded-lg inline-flex items-center justify-center gap-1.5 font-medium transition ${
                theme === "light" ? "bg-surface text-white shadow-sm" : "text-zinc-400 hover:text-white"
              }`}
            >
              <Sun className="w-3.5 h-3.5" /> Sáng
            </button>
            <button
              onClick={() => applyTheme("dark")}
              className={`py-1.5 rounded-lg inline-flex items-center justify-center gap-1.5 font-medium transition ${
                theme === "dark" ? "bg-surface text-white shadow-sm" : "text-zinc-400 hover:text-white"
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> Tối
            </button>
          </div>

          <Link
            href="/login"
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-zinc-400 hover:text-white hover:bg-surface/50 transition"
          >
            <LogOut className="w-4 h-4" /> Đăng nhập / Đổi tài khoản
          </Link>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="min-h-[72px] px-6 py-4 border-b border-stroke flex flex-wrap items-center justify-between gap-4 bg-canvas/95 sticky top-0 z-20 backdrop-blur">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold">{sectionTitles[activeSection]}</h1>

            <div className="hidden sm:flex items-center gap-1.5 bg-surface border border-stroke rounded-xl px-2.5 py-1.5">
              <FolderKanban className="w-3.5 h-3.5 text-[#1CBCFC]" />
              <select
                value={activeProjectId}
                onChange={(e) => setActiveProjectId(e.target.value)}
                aria-label="Chọn dự án"
                className="bg-transparent text-xs font-medium text-zinc-200 focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-surface text-white">Tất cả dự án</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id} className="bg-surface text-white">
                    {p.name}
                  </option>
                ))}
              </select>
              {permissions.canManageProjects && (
                <button
                  onClick={() => {
                    setEditingProjectId(null);
                    setProjectModalOpen(true);
                  }}
                  className="ml-1 text-[#A45CFC] hover:text-white"
                  title="Tạo dự án mới"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="relative hidden lg:block">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm task, tệp tin..."
                className="w-52 bg-surface border border-stroke rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#A45CFC]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Role Switcher */}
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

            {/* Quick Theme Toggle */}
            <button
              onClick={() => applyTheme(theme === "dark" ? "light" : "dark")}
              className="w-9 h-9 rounded-xl bg-surface border border-stroke hover:border-zinc-500 flex items-center justify-center text-zinc-300"
              title={theme === "dark" ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối"}
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="w-9 h-9 rounded-xl bg-surface border border-stroke hover:border-zinc-600 flex items-center justify-center relative"
                title="Thông báo"
              >
                <Bell className="w-4 h-4 text-zinc-300" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#F44C1C] text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-surface border border-stroke rounded-2xl shadow-2xl p-3 z-40">
                  <div className="flex items-center justify-between px-2 pb-2 border-b border-stroke">
                    <span className="text-xs font-bold">Thông báo ({unreadCount} mới)</span>
                    <button
                      onClick={markAllNotificationsRead}
                      className="text-[11px] text-[#A45CFC] hover:underline"
                    >
                      Đọc tất cả
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-stroke mt-1">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.targetSection) setActiveSection(n.targetSection);
                          if (n.targetTaskId) setSelectedTaskId(n.targetTaskId);
                          setNotifOpen(false);
                        }}
                        className={`w-full text-left p-2.5 hover:bg-elevated rounded-xl transition ${
                          n.read ? "opacity-60" : ""
                        }`}
                      >
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-white">{n.title}</span>
                          <span className="text-zinc-500">{n.timestamp}</span>
                        </div>
                        <p className="text-xs text-zinc-400 mt-0.5 line-clamp-2">{n.body}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Orange + Create Task */}
            <button
              onClick={() => {
                if (!permissions.canCreateTask) {
                  notify("Cấp độ Viewer không có quyền tạo công việc mới.", "warning");
                  return;
                }
                setTaskModalOpen(true);
              }}
              title="Tạo công việc mới"
              className="w-9 h-9 rounded-full bg-[#4F6BFF] hover:bg-[#3f5bef] text-white flex items-center justify-center shadow-lg shadow-[#4F6BFF]/25 transition"
            >
              <Plus className="w-5 h-5" />
            </button>

            <button
              onClick={() => setActiveSection("settings")}
              className="flex items-center gap-2.5 pl-1 text-left"
              title="Mở hồ sơ & cài đặt"
            >
              <Avatar member={currentUser} size="md" />
              <div className="hidden lg:block leading-tight">
                <p className="text-xs font-semibold">{currentUser.name}</p>
                <p className="text-[11px] text-zinc-400">{ROLE_META[currentUser.role].label}</p>
              </div>
            </button>
          </div>
        </header>

        <div className="flex md:hidden overflow-x-auto gap-2 px-4 py-2.5 border-b border-stroke bg-sidebar">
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
      <ProjectModal />
      <TaskDetailDrawer />
      <ImageLightbox
        src={lightbox?.src ?? null}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />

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
