import { TaskPriority } from "@/types";

export const PRIORITY_META: Record<
  TaskPriority,
  {
    label: string;
    color: string;
    softBg: string;
    border: string;
    rank: number;
  }
> = {
  urgent: {
    label: "Khẩn cấp",
    color: "#EF4444",
    softBg: "rgba(239, 68, 68, 0.14)",
    border: "rgba(239, 68, 68, 0.45)",
    rank: 4,
  },
  high: {
    label: "Cao",
    color: "#F97316",
    softBg: "rgba(249, 115, 22, 0.14)",
    border: "rgba(249, 115, 22, 0.45)",
    rank: 3,
  },
  medium: {
    label: "Trung bình",
    color: "#EAB308",
    softBg: "rgba(234, 179, 8, 0.14)",
    border: "rgba(234, 179, 8, 0.45)",
    rank: 2,
  },
  low: {
    label: "Thấp",
    color: "#22C55E",
    softBg: "rgba(34, 197, 94, 0.14)",
    border: "rgba(34, 197, 94, 0.45)",
    rank: 1,
  },
};

export function getPriorityColor(priority: TaskPriority): string {
  return PRIORITY_META[priority]?.color ?? "#EAB308";
}
