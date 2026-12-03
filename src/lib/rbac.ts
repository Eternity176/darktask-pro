import { PermissionSet, Role, TaskStatus } from "@/types";

export const ROLE_META: Record<
  Role,
  { label: string; level: number; badgeClass: string; summary: string }
> = {
  owner: {
    label: "Owner",
    level: 1,
    badgeClass: "bg-[#A45CFC]/20 text-[#D7B4FF] border-[#A45CFC]/40",
    summary: "Toàn quyền Workspace, phân quyền mọi cấp độ, xóa dự án và dữ liệu.",
  },
  manager: {
    label: "Manager",
    level: 2,
    badgeClass: "bg-[#F44C1C]/20 text-[#FF9B7D] border-[#F44C1C]/40",
    summary: "Quản lý dự án, duyệt Task sang Done, chỉnh Timeline, mời Member/Viewer.",
  },
  member: {
    label: "Member",
    level: 3,
    badgeClass: "bg-[#1CBCFC]/20 text-[#8CE0FF] border-[#1CBCFC]/40",
    summary: "Tạo & cập nhật Task tới cột Review, tải tệp lên và trao đổi trong dự án.",
  },
  viewer: {
    label: "Viewer",
    level: 4,
    badgeClass: "bg-[#0CCC84]/20 text-[#7CF5C5] border-[#0CCC84]/40",
    summary: "Chỉ xem Overview, Timeline, Kanban và tải xuống tệp được chia sẻ.",
  },
};

export function getPermissions(role: Role): PermissionSet {
  switch (role) {
    case "owner":
      return {
        canManageWorkspace: true,
        canInviteAnyRole: true,
        canInviteMemberOrViewer: true,
        canManageProjects: true,
        canCreateTask: true,
        canApproveDone: true,
        canDeleteTask: true,
        canEditTimeline: true,
        canCreateFolder: true,
        canUploadFile: true,
        canSendMessage: true,
      };
    case "manager":
      return {
        canManageWorkspace: false,
        canInviteAnyRole: false,
        canInviteMemberOrViewer: true,
        canManageProjects: true,
        canCreateTask: true,
        canApproveDone: true,
        canDeleteTask: true,
        canEditTimeline: true,
        canCreateFolder: true,
        canUploadFile: true,
        canSendMessage: true,
      };
    case "member":
      return {
        canManageWorkspace: false,
        canInviteAnyRole: false,
        canInviteMemberOrViewer: false,
        canManageProjects: false,
        canCreateTask: true,
        canApproveDone: false,
        canDeleteTask: false,
        canEditTimeline: false,
        canCreateFolder: false,
        canUploadFile: true,
        canSendMessage: true,
      };
    case "viewer":
      return {
        canManageWorkspace: false,
        canInviteAnyRole: false,
        canInviteMemberOrViewer: false,
        canManageProjects: false,
        canCreateTask: false,
        canApproveDone: false,
        canDeleteTask: false,
        canEditTimeline: false,
        canCreateFolder: false,
        canUploadFile: false,
        canSendMessage: false,
      };
  }
}

export function canMoveTaskStatus(
  role: Role,
  targetStatus: TaskStatus
): { allowed: boolean; reason?: string } {
  if (role === "viewer") {
    return {
      allowed: false,
      reason: "Cấp độ Viewer chỉ có quyền xem, không thể kéo thả thay đổi trạng thái Task.",
    };
  }
  if (role === "member" && targetStatus === "done") {
    return {
      allowed: false,
      reason: "Cấp độ Member chỉ được chuyển Task đến cột Review. Cần Manager hoặc Owner duyệt sang Done.",
    };
  }
  return { allowed: true };
}
