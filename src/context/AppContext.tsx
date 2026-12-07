"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  AuditLogItem,
  ChatMessage,
  FileItem,
  FolderItem,
  Member,
  NavSection,
  NotificationItem,
  PermissionSet,
  Project,
  Role,
  SubtaskItem,
  Task,
  TaskAttachment,
  TaskPriority,
  TaskStatus,
} from "@/types";
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_FILES,
  INITIAL_FOLDERS,
  INITIAL_MEMBERS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROJECTS,
  INITIAL_TASKS,
} from "@/data/seed";
import { canMoveTaskStatus, getPermissions } from "@/lib/rbac";
import { isSupabaseConfigured } from "@/lib/supabase/client";

interface ToastNotice {
  id: number;
  message: string;
  tone: "info" | "success" | "warning";
}

function calcSyncedProgress(subtasks: SubtaskItem[] | undefined, fallbackProgress: number, status: TaskStatus): {
  progress: number;
  checklistDone: number;
  checklistTotal: number;
} {
  const list = subtasks ?? [];
  if (list.length > 0) {
    const done = list.filter((s) => s.done).length;
    return {
      progress: Math.round((done / list.length) * 100),
      checklistDone: done,
      checklistTotal: list.length,
    };
  }
  return {
    progress: status === "done" ? 100 : fallbackProgress,
    checklistDone: 0,
    checklistTotal: 0,
  };
}

function formatDueShort(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]} Th${Number(parts[1])}`;
}

interface AppContextValue {
  activeSection: NavSection;
  setActiveSection: (s: NavSection) => void;
  activeProjectId: string;
  setActiveProjectId: (id: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  currentUser: Member;
  switchUserByRole: (role: Role) => void;
  permissions: PermissionSet;
  supabaseLive: boolean;
  members: Member[];
  projects: Project[];
  tasks: Task[];
  folders: FolderItem[];
  files: FileItem[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
  auditLogs: AuditLogItem[];
  toast: ToastNotice | null;
  notify: (message: string, tone?: "info" | "success" | "warning") => void;
  createProject: (name: string, subtitle: string, color: string) => void;
  updateProject: (projectId: string, patch: Partial<Project>) => void;
  deleteProject: (projectId: string) => void;
  createTask: (input: {
    title: string;
    description: string;
    category: string;
    status: TaskStatus;
    priority: TaskPriority;
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    accentColor: string;
    projectId?: string;
    coverImageUrl?: string;
    assigneeIds?: string[];
  }) => void;
  updateTask: (taskId: string, patch: Partial<Task>) => void;
  moveTask: (taskId: string, targetStatus: TaskStatus) => void;
  updateTaskProgress: (taskId: string, progress: number) => void;
  rescheduleTask: (taskId: string, startDay: number, durationDays: number) => void;
  deleteTask: (taskId: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  addSubtask: (taskId: string, title: string) => void;
  updateSubtaskTitle: (taskId: string, subtaskId: string, title: string) => void;
  deleteSubtask: (taskId: string, subtaskId: string) => void;
  addTaskComment: (taskId: string, body: string) => void;
  deleteTaskComment: (taskId: string, commentId: string) => void;
  addTaskAttachment: (taskId: string, att: Omit<TaskAttachment, "id" | "uploadedBy">) => void;
  deleteTaskAttachment: (taskId: string, attId: string) => void;
  createFolder: (name: string, color: string) => void;
  renameFolder: (folderId: string, name: string) => void;
  deleteFolder: (folderId: string) => void;
  addFile: (name: string, folderId: string, sizeMb: number, sizeLabel: string, dataUrl?: string) => void;
  renameFile: (fileId: string, name: string) => void;
  deleteFile: (fileId: string) => void;
  sendMessage: (channelId: string, body: string, imageUrl?: string) => void;
  editMessage: (messageId: string, body: string) => void;
  deleteMessage: (messageId: string) => void;
  updateMemberRole: (memberId: string, role: Role) => void;
  updateMemberProfile: (memberId: string, patch: Partial<Pick<Member, "name" | "title" | "avatarUrl">>) => void;
  inviteMember: (name: string, email: string, role: Role) => void;
  removeMember: (memberId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  isTaskModalOpen: boolean;
  setTaskModalOpen: (v: boolean) => void;
  isProjectModalOpen: boolean;
  setProjectModalOpen: (v: boolean) => void;
  editingProjectId: string | null;
  setEditingProjectId: (id: string | null) => void;
  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;
  lightbox: { src: string; title?: string } | null;
  setLightbox: (v: { src: string; title?: string } | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);
const STORAGE_KEY = "darktask_pro_state_v4";

function nowHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [activeProjectId, setActiveProjectId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS);
  const [currentUserId, setCurrentUserId] = useState<string>("m1");
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [folders, setFolders] = useState<FolderItem[]>(INITIAL_FOLDERS);
  const [files, setFiles] = useState<FileItem[]>(INITIAL_FILES);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(INITIAL_AUDIT_LOGS);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isTaskModalOpen, setTaskModalOpen] = useState(false);
  const [isProjectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; title?: string } | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const supabaseLive = isSupabaseConfigured();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.projects)) setProjects(parsed.projects);
        if (Array.isArray(parsed.tasks)) {
          setTasks(
            parsed.tasks.map((t: Task, idx: number) => ({
              ...t,
              startDate: t.startDate || `2026-12-${String(7 + (idx % 5)).padStart(2, "0")}`,
              endDate: t.endDate || `2026-12-${String(9 + (idx % 5)).padStart(2, "0")}`,
              startTime: t.startTime || "09:00",
              endTime: t.endTime || "11:00",
            }))
          );
        }
        if (Array.isArray(parsed.folders)) setFolders(parsed.folders);
        if (Array.isArray(parsed.files)) setFiles(parsed.files);
        if (Array.isArray(parsed.messages)) setMessages(parsed.messages);
        if (Array.isArray(parsed.members)) setMembers(parsed.members);
        if (Array.isArray(parsed.notifications)) setNotifications(parsed.notifications);
        if (Array.isArray(parsed.auditLogs)) setAuditLogs(parsed.auditLogs);
      }
    } catch {
      // Ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ projects, tasks, folders, files, messages, members, notifications, auditLogs })
      );
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, projects, tasks, folders, files, messages, members, notifications, auditLogs]);

  const currentUser = useMemo(
    () => members.find((m) => m.id === currentUserId) ?? members[0],
    [members, currentUserId]
  );

  const permissions = useMemo(() => getPermissions(currentUser.role), [currentUser.role]);

  const notify = (message: string, tone: "info" | "success" | "warning" = "info") => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3400);
  };

  const pushAudit = (action: string, target: string) => {
    setAuditLogs((prev) => [
      {
        id: `al-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        action,
        target,
        timestamp: nowHHMM(),
      },
      ...prev.slice(0, 49),
    ]);
  };

  const pushNotif = (title: string, body: string, targetSection?: NavSection, targetTaskId?: string) => {
    setNotifications((prev) => [
      {
        id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title,
        body,
        timestamp: nowHHMM(),
        read: false,
        targetSection,
        targetTaskId,
      },
      ...prev.slice(0, 29),
    ]);
  };

  const switchUserByRole = (role: Role) => {
    const match = members.find((m) => m.role === role);
    if (match) {
      setCurrentUserId(match.id);
      notify(`Đã chuyển sang ${match.name} (${role.toUpperCase()})`, "info");
    }
  };

  const createProject = (name: string, subtitle: string, color: string) => {
    if (!permissions.canManageProjects) {
      notify("Chỉ Owner hoặc Manager mới được tạo dự án mới.", "warning");
      return;
    }
    const clean = name.trim();
    if (!clean) return;
    const next: Project = {
      id: `p-${Date.now()}`,
      name: clean,
      subtitle: subtitle.trim() || "Dự án mới trong Workspace",
      progress: 0,
      color,
      memberIds: members.map((m) => m.id),
    };
    setProjects((prev) => [...prev, next]);
    setActiveProjectId(next.id);
    pushAudit("Tạo dự án mới", next.name);
    notify(`Đã tạo dự án "${next.name}".`, "success");
  };

  const updateProject = (projectId: string, patch: Partial<Project>) => {
    if (!permissions.canManageProjects) {
      notify("Chỉ Owner hoặc Manager mới được sửa dự án.", "warning");
      return;
    }
    setProjects((prev) => prev.map((p) => (p.id === projectId ? { ...p, ...patch } : p)));
    pushAudit("Cập nhật dự án", patch.name || projectId);
    notify("Đã cập nhật thông tin dự án.", "success");
  };

  const deleteProject = (projectId: string) => {
    if (!permissions.canManageProjects) {
      notify("Chỉ Owner hoặc Manager mới được xóa dự án.", "warning");
      return;
    }
    if (projects.length <= 1) {
      notify("Cần giữ lại ít nhất 1 dự án trong Workspace.", "warning");
      return;
    }
    const target = projects.find((p) => p.id === projectId);
    const fallbackId = projects.find((p) => p.id !== projectId)?.id ?? "p1";
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    setTasks((prev) => prev.map((t) => (t.projectId === projectId ? { ...t, projectId: fallbackId } : t)));
    if (activeProjectId === projectId) setActiveProjectId("all");
    pushAudit("Xóa dự án", target?.name || projectId);
    notify(`Đã xóa dự án "${target?.name}".`, "info");
  };

  const createTask: AppContextValue["createTask"] = (input) => {
    if (!permissions.canCreateTask) {
      notify("Vai trò Viewer không thể tạo công việc mới.", "warning");
      return;
    }
    const safeStatus: TaskStatus =
      input.status === "done" && !permissions.canApproveDone ? "review" : input.status;
    const targetProjectId =
      input.projectId || (activeProjectId !== "all" ? activeProjectId : projects[0]?.id ?? "p1");

    const startDay = Math.max(1, Math.min(14, Number(input.startDate.split("-")[2] || 7) - 6));
    const endDay = Math.max(startDay, Math.min(16, Number(input.endDate.split("-")[2] || 10) - 6));
    const durationDays = Math.max(1, endDay - startDay + 1);

    const newTask: Task = {
      id: `t-${Date.now()}`,
      projectId: targetProjectId,
      title: input.title.trim(),
      description: input.description.trim() || "Công việc mới tạo từ bảng điều khiển.",
      category: input.category || "General",
      status: safeStatus,
      priority: input.priority,
      accentColor: input.accentColor,
      startDate: input.startDate,
      endDate: input.endDate,
      startTime: input.startTime || "09:00",
      endTime: input.endTime || "11:00",
      startDay,
      durationDays,
      dueDate: formatDueShort(input.endDate),
      progress: safeStatus === "done" ? 100 : 0,
      commentsCount: 0,
      checklistDone: 0,
      checklistTotal: 0,
      subtasks: [],
      comments: [],
      attachments: [],
      assigneeIds: input.assigneeIds && input.assigneeIds.length > 0 ? input.assigneeIds : [currentUser.id],
      coverImageUrl: input.coverImageUrl,
      createdBy: currentUser.id,
    };

    setTasks((prev) => [newTask, ...prev]);
    pushAudit("Tạo công việc", newTask.title);
    pushNotif("Công việc mới", `${currentUser.name} đã tạo '${newTask.title}'.`, "tasks", newTask.id);
    notify("Đã thêm công việc mới thành công.", "success");
  };

  const updateTask = (taskId: string, patch: Partial<Task>) => {
    if (currentUser.role === "viewer") {
      notify("Vai trò Viewer chỉ được xem, không thể chỉnh sửa công việc.", "warning");
      return;
    }
    if (patch.status) {
      const check = canMoveTaskStatus(currentUser.role, patch.status);
      if (!check.allowed) {
        notify(check.reason ?? "Bạn không có quyền đổi sang trạng thái này.", "warning");
        return;
      }
    }
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextEndDate = patch.endDate ?? t.endDate;
        const nextStartDate = patch.startDate ?? t.startDate;
        const startDay = Math.max(1, Math.min(14, Number(nextStartDate.split("-")[2] || 7) - 6));
        const endDay = Math.max(startDay, Math.min(16, Number(nextEndDate.split("-")[2] || 10) - 6));
        const synced = calcSyncedProgress(
          patch.subtasks ?? t.subtasks,
          patch.progress ?? t.progress,
          patch.status ?? t.status
        );
        return {
          ...t,
          ...patch,
          startDay,
          durationDays: Math.max(1, endDay - startDay + 1),
          dueDate: formatDueShort(nextEndDate),
          ...synced,
        };
      })
    );
    notify("Đã lưu và đồng bộ công việc.", "success");
  };

  const moveTask = (taskId: string, targetStatus: TaskStatus) => {
    const check = canMoveTaskStatus(currentUser.role, targetStatus);
    if (!check.allowed) {
      notify(check.reason ?? "Bạn không có quyền thực hiện thao tác này.", "warning");
      return;
    }
    const target = tasks.find((t) => t.id === taskId);
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        // If moving to done and task has subtasks, mark all subtasks done so % stays 100% synced!
        const nextSubtasks =
          targetStatus === "done" && (t.subtasks ?? []).length > 0
            ? (t.subtasks ?? []).map((s) => ({ ...s, done: true }))
            : t.subtasks;
        const fallback =
          targetStatus === "done"
            ? 100
            : targetStatus === "review"
            ? Math.max(t.progress, 85)
            : targetStatus === "in_progress"
            ? Math.max(t.progress, 40)
            : Math.min(t.progress, 15);
        const synced = calcSyncedProgress(nextSubtasks, fallback, targetStatus);
        return { ...t, status: targetStatus, subtasks: nextSubtasks, ...synced };
      })
    );
    if (target && targetStatus === "review") {
      pushNotif("Chờ duyệt Review", `${currentUser.name} đã chuyển '${target.title}' sang Review.`, "tasks", taskId);
    }
    if (target && targetStatus === "done") {
      pushAudit("Duyệt hoàn thành (Done)", target.title);
    }
  };

  const updateTaskProgress = (taskId: string, progress: number) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    if ((target.subtasks ?? []).length > 0) {
      notify("Tiến độ % đang tự động đồng bộ theo số việc con hoàn thành. Hãy tick checklist để cập nhật.", "info");
      return;
    }
    if (currentUser.role === "viewer") {
      notify("Cấp độ Viewer chỉ có quyền xem tiến độ.", "warning");
      return;
    }
    const clamped = Math.max(0, Math.min(100, progress));
    if (clamped === 100 && !permissions.canApproveDone) {
      notify("Member chỉ được cập nhật tối đa 95%. Cần Manager/Owner duyệt 100%.", "warning");
      return;
    }
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, progress: clamped } : t)));
  };

  const rescheduleTask = (taskId: string, startDay: number, durationDays: number) => {
    if (!permissions.canEditTimeline) {
      notify("Chỉ Owner hoặc Manager mới được đổi lịch trình.", "warning");
      return;
    }
    const safeStart = Math.max(1, Math.min(15, startDay));
    const safeDur = Math.max(1, Math.min(16 - safeStart + 1, durationDays));
    const startDom = String(safeStart + 6).padStart(2, "0");
    const endDom = String(safeStart + safeDur + 5).padStart(2, "0");
    const nextStart = `2026-12-${startDom}`;
    const nextEnd = `2026-12-${endDom}`;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              startDay: safeStart,
              durationDays: safeDur,
              startDate: nextStart,
              endDate: nextEnd,
              dueDate: formatDueShort(nextEnd),
            }
          : t
      )
    );
  };

  const deleteTask = (taskId: string) => {
    if (!permissions.canDeleteTask) {
      notify("Chỉ Owner hoặc Manager mới được xóa công việc.", "warning");
      return;
    }
    const target = tasks.find((t) => t.id === taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (selectedTaskId === taskId) setSelectedTaskId(null);
    pushAudit("Xóa công việc", target?.title || taskId);
    notify("Đã xóa công việc.", "info");
  };

  const toggleSubtask = (taskId: string, subtaskId: string) => {
    if (currentUser.role === "viewer") {
      notify("Vai trò Viewer không thể đánh dấu checklist.", "warning");
      return;
    }
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const list = (t.subtasks ?? []).map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s));
        const synced = calcSyncedProgress(list, t.progress, t.status);
        return { ...t, subtasks: list, ...synced };
      })
    );
  };

  const addSubtask = (taskId: string, title: string) => {
    if (currentUser.role === "viewer") {
      notify("Vai trò Viewer không thể thêm việc con.", "warning");
      return;
    }
    const clean = title.trim();
    if (!clean) return;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const list = [...(t.subtasks ?? []), { id: `st-${Date.now()}`, title: clean, done: false }];
        const synced = calcSyncedProgress(list, t.progress, t.status);
        return { ...t, subtasks: list, ...synced };
      })
    );
  };

  const updateSubtaskTitle = (taskId: string, subtaskId: string, title: string) => {
    if (currentUser.role === "viewer") return;
    const clean = title.trim();
    if (!clean) return;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const list = (t.subtasks ?? []).map((s) => (s.id === subtaskId ? { ...s, title: clean } : s));
        return { ...t, subtasks: list };
      })
    );
  };

  const deleteSubtask = (taskId: string, subtaskId: string) => {
    if (currentUser.role === "viewer") {
      notify("Vai trò Viewer không thể xóa việc con.", "warning");
      return;
    }
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const list = (t.subtasks ?? []).filter((s) => s.id !== subtaskId);
        const synced = calcSyncedProgress(list, t.progress, t.status);
        return { ...t, subtasks: list, ...synced };
      })
    );
  };

  const addTaskComment = (taskId: string, body: string) => {
    if (!permissions.canSendMessage) {
      notify("Vai trò Viewer không thể thêm bình luận.", "warning");
      return;
    }
    const clean = body.trim();
    if (!clean) return;
    const target = tasks.find((t) => t.id === taskId);
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextComments = [
          ...(t.comments ?? []),
          { id: `c-${Date.now()}`, authorId: currentUser.id, body: clean, createdAt: nowHHMM() },
        ];
        return { ...t, comments: nextComments, commentsCount: nextComments.length };
      })
    );
    if (target) {
      pushNotif("Bình luận mới", `${currentUser.name} đã bình luận trong '${target.title}'.`, "tasks", taskId);
    }
  };

  const deleteTaskComment = (taskId: string, commentId: string) => {
    const targetTask = tasks.find((t) => t.id === taskId);
    const comment = targetTask?.comments?.find((c) => c.id === commentId);
    if (!comment) return;
    if (!permissions.canDeleteTask && comment.authorId !== currentUser.id) {
      notify("Bạn chỉ được xóa bình luận của chính mình hoặc cần quyền Manager/Owner.", "warning");
      return;
    }
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextComments = (t.comments ?? []).filter((c) => c.id !== commentId);
        return { ...t, comments: nextComments, commentsCount: nextComments.length };
      })
    );
  };

  const addTaskAttachment = (taskId: string, att: Omit<TaskAttachment, "id" | "uploadedBy">) => {
    if (!permissions.canUploadFile) {
      notify("Vai trò Viewer không có quyền đính kèm tệp.", "warning");
      return;
    }
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextAtts = [
          ...(t.attachments ?? []),
          { ...att, id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, uploadedBy: currentUser.name },
        ];
        return { ...t, attachments: nextAtts };
      })
    );
    notify(`Đã đính kèm "${att.name}" vào công việc.`, "success");
  };

  const deleteTaskAttachment = (taskId: string, attId: string) => {
    if (currentUser.role === "viewer") {
      notify("Vai trò Viewer không thể xóa tệp đính kèm.", "warning");
      return;
    }
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, attachments: (t.attachments ?? []).filter((a) => a.id !== attId) } : t
      )
    );
  };

  const createFolder = (name: string, color: string) => {
    if (!permissions.canCreateFolder) {
      notify("Chỉ Owner hoặc Manager mới được tạo thư mục mới.", "warning");
      return;
    }
    const clean = name.trim();
    if (!clean) return;
    const folder: FolderItem = { id: `f-${Date.now()}`, name: clean, filesCount: 0, sizeMb: 0, color };
    setFolders((prev) => [...prev, folder]);
    pushAudit("Tạo thư mục", folder.name);
    notify(`Đã tạo thư mục "${folder.name}".`, "success");
  };

  const renameFolder = (folderId: string, name: string) => {
    if (!permissions.canCreateFolder) {
      notify("Chỉ Owner hoặc Manager mới được đổi tên thư mục.", "warning");
      return;
    }
    const clean = name.trim();
    if (!clean) return;
    setFolders((prev) => prev.map((f) => (f.id === folderId ? { ...f, name: clean } : f)));
    pushAudit("Đổi tên thư mục", clean);
    notify("Đã đổi tên thư mục.", "success");
  };

  const deleteFolder = (folderId: string) => {
    if (!permissions.canCreateFolder) {
      notify("Chỉ Owner hoặc Manager mới được xóa thư mục.", "warning");
      return;
    }
    const target = folders.find((f) => f.id === folderId);
    setFolders((prev) => prev.filter((f) => f.id !== folderId));
    setFiles((prev) => prev.filter((fi) => fi.folderId !== folderId));
    pushAudit("Xóa thư mục", target?.name || folderId);
    notify(`Đã xóa thư mục "${target?.name}".`, "info");
  };

  const addFile = (name: string, folderId: string, sizeMb: number, sizeLabel: string, dataUrl?: string) => {
    if (!permissions.canUploadFile) {
      notify("Cấp độ Viewer không có quyền tải tệp lên.", "warning");
      return;
    }
    const ext = name.split(".").pop()?.toLowerCase();
    const type: FileItem["type"] =
      ext === "pdf"
        ? "pdf"
        : ext === "fig"
        ? "fig"
        : ext === "png" || ext === "jpg" || ext === "jpeg" || ext === "webp" || ext === "gif"
        ? "img"
        : ext === "xlsx" || ext === "csv"
        ? "sheet"
        : "doc";
    const file: FileItem = {
      id: `fi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      folderId,
      name,
      type,
      sizeLabel,
      sizeMb,
      uploadedBy: currentUser.name,
      updatedAt: "Vừa xong",
      dataUrl,
    };
    setFiles((prev) => [file, ...prev]);
    setFolders((prev) =>
      prev.map((f) =>
        f.id === folderId
          ? { ...f, filesCount: f.filesCount + 1, sizeMb: Number((f.sizeMb + sizeMb).toFixed(2)) }
          : f
      )
    );
    notify(`Đã tải lên "${name}".`, "success");
  };

  const renameFile = (fileId: string, name: string) => {
    const target = files.find((f) => f.id === fileId);
    if (!target) return;
    if (currentUser.role === "viewer" || (currentUser.role === "member" && target.uploadedBy !== currentUser.name)) {
      notify("Bạn không có quyền đổi tên tệp này.", "warning");
      return;
    }
    const clean = name.trim();
    if (!clean) return;
    setFiles((prev) => prev.map((f) => (f.id === fileId ? { ...f, name: clean } : f)));
    notify("Đã đổi tên tệp.", "success");
  };

  const deleteFile = (fileId: string) => {
    const target = files.find((f) => f.id === fileId);
    if (!target) return;
    if (currentUser.role === "viewer" || (currentUser.role === "member" && target.uploadedBy !== currentUser.name)) {
      notify("Bạn chỉ có thể xóa tệp của mình hoặc cần quyền Manager/Owner.", "warning");
      return;
    }
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
    setFolders((prev) =>
      prev.map((f) =>
        f.id === target.folderId
          ? {
              ...f,
              filesCount: Math.max(0, f.filesCount - 1),
              sizeMb: Math.max(0, Number((f.sizeMb - target.sizeMb).toFixed(2))),
            }
          : f
      )
    );
    pushAudit("Xóa tệp tin", target.name);
    notify(`Đã xóa tệp "${target.name}".`, "info");
  };

  const sendMessage = (channelId: string, body: string, imageUrl?: string) => {
    if (!permissions.canSendMessage) {
      notify("Cấp độ Viewer không có quyền gửi tin nhắn.", "warning");
      return;
    }
    const clean = body.trim();
    if (!clean && !imageUrl) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        senderId: currentUser.id,
        channelId,
        body: clean,
        imageUrl,
        timestamp: nowHHMM(),
      },
    ]);
  };

  const editMessage = (messageId: string, body: string) => {
    const target = messages.find((m) => m.id === messageId);
    if (!target || target.senderId !== currentUser.id) {
      notify("Bạn chỉ có thể sửa tin nhắn của chính mình.", "warning");
      return;
    }
    const clean = body.trim();
    if (!clean) return;
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, body: clean, edited: true } : m))
    );
  };

  const deleteMessage = (messageId: string) => {
    const target = messages.find((m) => m.id === messageId);
    if (!target) return;
    if (!permissions.canDeleteTask && target.senderId !== currentUser.id) {
      notify("Bạn chỉ có thể xóa tin nhắn của mình hoặc cần quyền Manager/Owner.", "warning");
      return;
    }
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
  };

  const updateMemberRole = (memberId: string, role: Role) => {
    if (!permissions.canInviteAnyRole && !(permissions.canInviteMemberOrViewer && (role === "member" || role === "viewer"))) {
      notify("Bạn không đủ quyền cấp bậc để gán vai trò này.", "warning");
      return;
    }
    const target = members.find((m) => m.id === memberId);
    setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, role } : m)));
    pushAudit(`Đổi vai trò sang ${role.toUpperCase()}`, target?.name || memberId);
    notify("Đã cập nhật cấp độ phân quyền thành viên.", "success");
  };

  const updateMemberProfile = (
    memberId: string,
    patch: Partial<Pick<Member, "name" | "title" | "avatarUrl">>
  ) => {
    if (memberId !== currentUser.id && !permissions.canManageWorkspace) {
      notify("Bạn chỉ có thể sửa hồ sơ cá nhân của chính mình.", "warning");
      return;
    }
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        const nextName = patch.name?.trim() || m.name;
        const initials =
          nextName
            .split(/\s+/)
            .slice(0, 2)
            .map((s) => s[0]?.toUpperCase() ?? "")
            .join("") || m.initials;
        return { ...m, ...patch, name: nextName, initials };
      })
    );
    notify("Đã cập nhật hồ sơ thành viên.", "success");
  };

  const inviteMember = (name: string, email: string, role: Role) => {
    if (!permissions.canInviteAnyRole && !(permissions.canInviteMemberOrViewer && (role === "member" || role === "viewer"))) {
      notify("Bạn chỉ có thể mời vai trò Member hoặc Viewer.", "warning");
      return;
    }
    const initials =
      name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase() ?? "")
        .join("") || "NV";
    const colors = ["#8B5CF6", "#F59E0B", "#22C55E", "#38BDF8"];
    const next: Member = {
      id: `m-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      role,
      title: role === "manager" ? "Project Manager" : role === "viewer" ? "External Viewer" : "Team Member",
      initials,
      avatarColor: colors[members.length % colors.length],
    };
    setMembers((prev) => [...prev, next]);
    pushAudit(`Mời thành viên (${role.toUpperCase()})`, next.name);
    notify(`Đã mời ${next.name} vào Workspace với quyền ${role.toUpperCase()}.`, "success");
  };

  const removeMember = (memberId: string) => {
    if (!permissions.canManageWorkspace) {
      notify("Chỉ Owner mới có quyền xóa thành viên khỏi Workspace.", "warning");
      return;
    }
    if (memberId === currentUser.id) {
      notify("Không thể tự xóa tài khoản Owner đang đăng nhập.", "warning");
      return;
    }
    const target = members.find((m) => m.id === memberId);
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
    pushAudit("Xóa thành viên", target?.name || memberId);
    notify(`Đã xóa ${target?.name} khỏi Workspace.`, "info");
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <AppContext.Provider
      value={{
        activeSection,
        setActiveSection,
        activeProjectId,
        setActiveProjectId,
        searchQuery,
        setSearchQuery,
        currentUser,
        switchUserByRole,
        permissions,
        supabaseLive,
        members,
        projects,
        tasks,
        folders,
        files,
        messages,
        notifications,
        auditLogs,
        toast,
        notify,
        createProject,
        updateProject,
        deleteProject,
        createTask,
        updateTask,
        moveTask,
        updateTaskProgress,
        rescheduleTask,
        deleteTask,
        toggleSubtask,
        addSubtask,
        updateSubtaskTitle,
        deleteSubtask,
        addTaskComment,
        deleteTaskComment,
        addTaskAttachment,
        deleteTaskAttachment,
        createFolder,
        renameFolder,
        deleteFolder,
        addFile,
        renameFile,
        deleteFile,
        sendMessage,
        editMessage,
        deleteMessage,
        updateMemberRole,
        updateMemberProfile,
        inviteMember,
        removeMember,
        markNotificationRead,
        markAllNotificationsRead,
        isTaskModalOpen,
        setTaskModalOpen,
        isProjectModalOpen,
        setProjectModalOpen,
        editingProjectId,
        setEditingProjectId,
        selectedTaskId,
        setSelectedTaskId,
        lightbox,
        setLightbox,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
