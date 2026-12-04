"use client";

import React from "react";
import { Member } from "@/types";

export function Avatar({
  member,
  size = "md",
  className = "",
}: {
  member: Member;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const dims =
    size === "xs"
      ? "w-6 h-6 text-[9px]"
      : size === "sm"
      ? "w-8 h-8 text-[11px]"
      : size === "lg"
      ? "w-12 h-12 text-sm"
      : "w-9 h-9 text-xs";

  if (member.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={member.avatarUrl}
        alt={member.name}
        title={`${member.name} (${member.role})`}
        className={`${dims} rounded-full object-cover flex-shrink-0 border border-white/10 ${className}`}
      />
    );
  }

  return (
    <div
      title={`${member.name} (${member.role})`}
      className={`${dims} rounded-full flex items-center justify-center font-bold text-white flex-shrink-0 ${className}`}
      style={{ backgroundColor: member.avatarColor }}
    >
      {member.initials}
    </div>
  );
}
