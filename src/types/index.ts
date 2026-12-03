export type Role = "owner" | "manager" | "member" | "viewer";
export type TaskStatus = "todo" | "in_progress" | "review" | "done";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type NavSection = "overview" | "timeline" | "tasks" | "settings" | "messages" | "files";

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  title: string;
  initials: string;
  avatarColor: string;
}

export interface Project {
  id: string;
  name: string;
  subtitle: string;
  progress: number;
  color: string;
  memberIds: string[];
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  category: string;
  status: TaskStatus;
  priority: TaskPriority;
  accentColor: string;
  startDay: number; // 1..20 on timeline grid
  durationDays: number;
  dueDate: string;
  progress: number;
  commentsCount: number;
  checklistDone: number;
  checklistTotal: number;
  assigneeIds: string[];
  coverGradient?: string;
  createdBy: string;
}

export interface FolderItem {
  id: string;
  name: string;
  filesCount: number;
  sizeMb: number;
  color: string;
}

export interface FileItem {
  id: string;
  folderId: string;
  name: string;
  type: "pdf" | "fig" | "doc" | "img" | "sheet";
  sizeLabel: string;
  sizeMb: number;
  uploadedBy: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  channel: string;
  body: string;
  timestamp: string;
}

export interface PermissionSet {
  canManageWorkspace: boolean;
  canInviteAnyRole: boolean;
  canInviteMemberOrViewer: boolean;
  canManageProjects: boolean;
  canCreateTask: boolean;
  canApproveDone: boolean;
  canDeleteTask: boolean;
  canEditTimeline: boolean;
  canCreateFolder: boolean;
  canUploadFile: boolean;
  canSendMessage: boolean;
}
