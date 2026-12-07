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
  avatarUrl?: string;
}

export interface Project {
  id: string;
  name: string;
  subtitle: string;
  progress: number;
  color: string;
  memberIds: string[];
}

export interface SubtaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskComment {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface TaskAttachment {
  id: string;
  name: string;
  sizeLabel: string;
  isImage: boolean;
  dataUrl: string;
  uploadedBy: string;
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
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  startDay: number;  // 1..16 relative Gantt helper
  durationDays: number;
  dueDate: string;
  progress: number;  // Auto-synced with subtasks when subtasks.length > 0
  commentsCount: number;
  checklistDone: number;
  checklistTotal: number;
  subtasks?: SubtaskItem[];
  comments?: TaskComment[];
  attachments?: TaskAttachment[];
  assigneeIds: string[];
  coverGradient?: string;
  coverImageUrl?: string;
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
  dataUrl?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  channelId: string;
  body: string;
  imageUrl?: string;
  timestamp: string;
  edited?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  targetSection?: NavSection;
  targetTaskId?: string;
}

export interface AuditLogItem {
  id: string;
  actorName: string;
  actorRole: Role;
  action: string;
  target: string;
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
