"use client";

import React, { useState } from "react";
import { ShieldCheck, UserPlus, Database } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { ROLE_META } from "@/lib/rbac";
import { Role } from "@/types";

const ALL_ROLES: Role[] = ["owner", "manager", "member", "viewer"];

export function SettingsView() {
  const { members, currentUser, permissions, updateMemberRole, inviteMember, supabaseLive } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("member");

  return (
    <div className="space-y-6">
      {/* Mode Status */}
      <div className="bg-surface border border-stroke rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#A45CFC]/15 text-[#A45CFC] flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">
              Trạng thái kết nối:{" "}
              <span className={supabaseLive ? "text-[#0CCC84]" : "text-[#1CBCFC]"}>
                {supabaseLive ? "Supabase Live Mode (PostgreSQL + RLS)" : "Demo Mode (Local Storage)"}
              </span>
            </p>
            <p className="text-xs text-zinc-400">
              {supabaseLive
                ? "Dữ liệu và phân quyền đang đồng bộ trực tiếp với Supabase."
                : "Điền NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY trên Vercel để bật đa người dùng thật."}
            </p>
          </div>
        </div>
        <span className={`text-xs px-3 py-1 rounded-full border ${ROLE_META[currentUser.role].badgeClass}`}>
          Đang đăng nhập: {currentUser.name} ({ROLE_META[currentUser.role].label})
        </span>
      </div>

      {/* Member & Role Management */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-surface border border-stroke rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-5 h-5 text-[#A45CFC]" />
            <h2 className="text-base font-bold">Danh sách thành viên &amp; Cấp độ phân quyền</h2>
          </div>

          <div className="divide-y divide-stroke">
            {members.map((m) => {
              const canEditThisMember =
                permissions.canInviteAnyRole ||
                (permissions.canInviteMemberOrViewer && (m.role === "member" || m.role === "viewer"));

              return (
                <div key={m.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white"
                      style={{ backgroundColor: m.avatarColor }}
                    >
                      {m.initials}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{m.name}</p>
                      <p className="text-xs text-zinc-400">{m.email} · {m.title}</p>
                    </div>
                  </div>

                  {canEditThisMember && m.id !== currentUser.id ? (
                    <select
                      value={m.role}
                      onChange={(e) => updateMemberRole(m.id, e.target.value as Role)}
                      className="bg-elevated border border-stroke rounded-lg px-3 py-1.5 text-xs font-medium focus:outline-none focus:border-[#A45CFC]"
                    >
                      {ALL_ROLES.filter(
                        (r) => permissions.canInviteAnyRole || r === "member" || r === "viewer"
                      ).map((r) => (
                        <option key={r} value={r}>
                          Cấp {ROLE_META[r].level} — {ROLE_META[r].label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className={`text-xs px-2.5 py-1 rounded-full border ${ROLE_META[m.role].badgeClass}`}>
                      Cấp {ROLE_META[m.role].level} · {ROLE_META[m.role].label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Invite Member Form */}
        <div className="lg:col-span-4 bg-surface border border-stroke rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <UserPlus className="w-5 h-5 text-[#F44C1C]" />
            <h3 className="text-base font-bold">Mời thành viên mới</h3>
          </div>

          {permissions.canInviteMemberOrViewer ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim() || !email.trim()) return;
                inviteMember(name, email, role);
                setName("");
                setEmail("");
              }}
              className="space-y-3.5"
            >
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Họ và tên</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Nguyễn Văn A"
                  className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#A45CFC]"
                />
              </div>
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="member@company.vn"
                  className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#A45CFC]"
                />
              </div>
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Cấp độ phân quyền</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#A45CFC]"
                >
                  {ALL_ROLES.filter(
                    (r) => permissions.canInviteAnyRole || r === "member" || r === "viewer"
                  ).map((r) => (
                    <option key={r} value={r}>
                      Cấp {ROLE_META[r].level} — {ROLE_META[r].label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#A45CFC] hover:bg-[#9346f5] text-white text-sm font-semibold transition"
              >
                Gửi lời mời vào Workspace
              </button>
            </form>
          ) : (
            <p className="text-xs text-zinc-400 leading-relaxed">
              Vai trò <strong>{ROLE_META[currentUser.role].label}</strong> không có quyền mời thành viên mới. Hãy chuyển sang vai trò <strong>Owner</strong> hoặc <strong>Manager</strong> trên thanh công cụ để thử tính năng này.
            </p>
          )}

          <div className="mt-6 pt-5 border-t border-stroke space-y-2.5">
            {ALL_ROLES.map((r) => (
              <div key={r} className="text-xs">
                <span className="font-semibold text-white">Cấp {ROLE_META[r].level} ({ROLE_META[r].label}): </span>
                <span className="text-zinc-400">{ROLE_META[r].summary}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
