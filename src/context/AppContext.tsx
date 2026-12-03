"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  ChatMessage,
  FileItem,
  FolderItem,
  Member,
  NavSection,
  PermissionSet,
  Project,
  Role,
  Task,
  TaskPriority,
  TaskStatus,
} from "@/types";
import {
  INITIAL_FILES,
  INITIAL_FOLDERS,
  INITIAL_MEMBERS,
  INITIAL_MESSAGES,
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

interface AppContextValue {
  activeSection: NavSection;
  setActiveSection: (s: NavSection) => void;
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
  toast: ToastNotice | null;
  notify: (message: string, tone?: "info" | "success" | "warning") => void;
  createTask: (input: {
    title: string;
    description: string;
    category: string;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string;
    accentColor: string;
  }) => void;
  moveTask: (taskId: string, targetStatus: TaskStatus) => void;
  updateTaskProgress: (taskId: string, progress: number) => void;
  deleteTask: (taskId: string) => void;
  createFolder: (name: string, color: string) => void;
  addFile: (name: string, folderId: string, sizeMb: number) => void;
  deleteFile: (fileId: string) => void;
  sendMessage: (body: string) => void;
  updateMemberRole: (memberId: string, role: Role) => void;
  inviteMember: (name: string, email: string, role: Role) => void;
  isTaskModalOpen: boolean;
  setTaskModalOpen: (v: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = "darktask_pro_state_v1";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS);
  const [currentUserId, setCurrentUserId] = useState<string>("m1");
  const [projects] = useState<Project[]>(INITIAL_PROJECTS);
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [folders, setFolders] = useState<FolderItem[]>(INITIAL_FOLDERS);
  const [files, setFiles] = useState<FileItem[]>(INITIAL_FILES);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isTaskModalOpen, setTaskModalOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const supabaseLive = isSupabaseConfigured();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.tasks)) setTasks(parsed.tasks);
        if (Array.isArray(parsed.folders)) setFolders(parsed.folders);
        if (Array.isArray(parsed.files)) setFiles(parsed.files);
        if (Array.isArray(parsed.messages)) setMessages(parsed.messages);
        if (Array.isArray(parsed.members)) setMembers(parsed.members);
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
        JSON.stringify({ tasks, folders, files, messages, members })
      );
    } catch {
      // Ignore storage errors
    }
  }, [hydrated, tasks, folders, files, messages, members]);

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

  const switchUserByRole = (role: Role) => {
    const match = members.find((m) => m.role === role);
    if (match) {
      setCurrentUserId(match.id);
      notify(`Đã chuyển sang tài khoản ${match.name} (${role.toUpperCase()})`, "info");
    }
  };

  const createTask: AppContextValue["createTask"] = (input) => {
    if (!permissions.canCreateTask) {
      notify("Vai trò Viewer không thể tạo công việc mới.", "warning");
      return;
    }
    const safeStatus: TaskStatus =
      input.status === "done" && !permissions.canApproveDone ? "review" : input.status;

    const newTask: Task = {
      id: `t-${Date.now()}`,
      projectId: projects[0].id,
      title: input.title.trim(),
      description: input.description.trim() || "Công việc mới tạo từ bảng điều khiển.",
      category: input.category || "General",
      status: safeStatus,
      priority: input.priority,
      accentColor: input.accentColor,
      startDay: 6,
      durationDays: 4,
      dueDate: input.dueDate || "22 Th12",
      progress: safeStatus === "done" ? 100 : safeStatus === "review" ? 85 : safeStatus === "in_progress" ? 40 : 10,
      commentsCount: 0,
      checklistDone: 0,
      checklistTotal: 3,
      assigneeIds: [currentUser.id],
      createdBy: currentUser.id,
    };

    setTasks((prev) => [newTask, ...prev]);
    notify("Đã thêm công việc mới thành công.", "success");
  };

  const moveTask = (taskId: string, targetStatus: TaskStatus) => {
    const check = canMoveTaskStatus(currentUser.role, targetStatus);
    if (!check.allowed) {
      notify(check.reason ?? "Bạn không có quyền thực hiện thao tác này.", "warning");
      return;
    }
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextProgress =
          targetStatus === "done"
            ? 100
            : targetStatus === "review"
            ? Math.max(t.progress, 85)
            : targetStatus === "in_progress"
            ? Math.max(t.progress, 45)
            : Math.min(t.progress, 20);
        return { ...t, status: targetStatus, progress: nextProgress };
      })
    );
  };

  const updateTaskProgress = (taskId: string, progress: number) => {
    if (currentUser.role === "viewer") {
      notify("Cấp độ Viewer chỉ có quyền xem tiến độ.", "warning");
      return;
    }
    const clamped = Math.max(0, Math.min(100, progress));
    if (clamped === 100 && !permissions.canApproveDone) {
      notify("Member chỉ được cập nhật tối đa 95%. Cần Manager/Owner duyệt 100%.", "warning");
      return;
    }
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, progress: clamped } : t))
    );
  };

  const deleteTask = (taskId: string) => {
    if (!permissions.canDeleteTask) {
      notify("Chỉ Owner hoặc Manager mới được xóa công việc.", "warning");
      return;
    }
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    notify("Đã xóa công việc.", "info");
  };

  const createFolder = (name: string, color: string) => {
    if (!permissions.canCreateFolder) {
      notify("Chỉ Owner hoặc Manager mới được tạo thư mục mới.", "warning");
      return;
    }
    const folder: FolderItem = {
      id: `f-${Date.now()}`,
      name: name.trim(),
      filesCount: 0,
      sizeMb: 0,
      color,
    };
    setFolders((prev) => [...prev, folder]);
    notify(`Đã tạo thư mục "${folder.name}".`, "success");
  };

  const addFile = (name: string, folderId: string, sizeMb: number) => {
    if (!permissions.canUploadFile) {
      notify("Cấp độ Viewer không có quyền tải tệp lên.", "warning");
      return;
    }
    const ext = name.split(".").pop()?.toLowerCase();
    const type: FileItem["type"] =
      ext === "pdf" ? "pdf" : ext === "fig" ? "fig" : ext === "png" || ext === "jpg" ? "img" : ext === "xlsx" || ext === "csv" ? "sheet" : "doc";
    const file: FileItem = {
      id: `fi-${Date.now()}`,
      folderId,
      name,
      type,
      sizeLabel: `${sizeMb.toFixed(1)} MB`,
      sizeMb,
      uploadedBy: currentUser.name,
      updatedAt: "Vừa xong",
    };
    setFiles((prev) => [file, ...prev]);
    setFolders((prev) =>
      prev.map((f) =>
        f.id === folderId
          ? { ...f, filesCount: f.filesCount + 1, sizeMb: Number((f.sizeMb + sizeMb).toFixed(1)) }
          : f
      )
    );
    notify(`Đã tải lên "${name}".`, "success");
  };

  const deleteFile = (fileId: string) => {
    const target = files.find((f) => f.id === fileId);
    if (!target) return;
    if (
      currentUser.role === "viewer" ||
      (currentUser.role === "member" && target.uploadedBy !== currentUser.name)
    ) {
      notify("Bạn chỉ có thể xóa tệp do chính mình tải lên hoặc cần quyền Manager/Owner.", "warning");
      return;
    }
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
    notify(`Đã xóa tệp "${target.name}".`, "info");
  };

  const sendMessage = (body: string) => {
    if (!permissions.canSendMessage) {
      notify("Cấp độ Viewer không có quyền gửi tin nhắn trong kênh.", "warning");
      return;
    }
    const clean = body.trim();
    if (!clean) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        senderId: currentUser.id,
        channel: "Mobile App v2.4",
        body: clean,
        timestamp: `${hh}:${mm}`,
      },
    ]);
  };

  const updateMemberRole = (memberId: string, role: Role) => {
    if (!permissions.canInviteAnyRole) {
      if (!(permissions.canInviteMemberOrViewer && (role === "member" || role === "viewer"))) {
        notify("Bạn không đủ quyền cấp bậc để gán vai trò này.", "warning");
        return;
      }
    }
    setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, role } : m)));
    notify("Đã cập nhật cấp độ phân quyền thành viên.", "success");
  };

  const inviteMember = (name: string, email: string, role: Role) => {
    if (!permissions.canInviteAnyRole && !(permissions.canInviteMemberOrViewer && (role === "member" || role === "viewer"))) {
      notify("Bạn chỉ có thể mời vai trò Member hoặc Viewer.", "warning");
      return;
    }
    const initials = name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? "")
      .join("") || "NV";
    const colors = ["#A45CFC", "#F44C1C", "#0CCC84", "#1CBCFC"];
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
    notify(`Đã mời ${next.name} vào Workspace với quyền ${role.toUpperCase()}.`, "success");
  };

  return (
    <AppContext.Provider
      value={{
        activeSection,
        setActiveSection,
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
        toast,
        notify,
        createTask,
        moveTask,
        updateTaskProgress,
        deleteTask,
        createFolder,
        addFile,
        deleteFile,
        sendMessage,
        updateMemberRole,
        inviteMember,
        isTaskModalOpen,
        setTaskModalOpen,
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
