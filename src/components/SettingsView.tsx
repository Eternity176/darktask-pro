"use client";

import React, { useRef, useState } from "react";
import { ShieldCheck, UserPlus, Database, Camera, Trash2, History } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { ROLE_META } from "@/lib/rbac";
import { Role } from "@/types";
import { Avatar } from "@/components/Avatar";
import { readFileAsDataUrl } from "@/lib/imageUtils";

const ALL_ROLES: Role[] = ["owner", "manager", "member", "viewer"];

export function SettingsView() {
  const {
    members,
    currentUser,
    permissions,
    auditLogs,
    updateMemberRole,
    updateMemberProfile,
    inviteMember,
    removeMember,
    supabaseLive,
  } = useApp();

  const [tab, setTab] = useState<"members" | "profile" | "audit">("members");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [profileName, setProfileName] = useState(currentUser.name);
  const [profileTitle, setProfileTitle] = useState(currentUser.title);
  const avatarRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-stroke rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#A45CFC]/15 text-[#A45CFC] flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">
              Trạng thái:{" "}
              <span className={supabaseLive ? "text-[#0CCC84]" : "text-[#1CBCFC]"}>
                {supabaseLive ? "Supabase Live Mode (PostgreSQL + RLS)" : "Demo Mode (Local Storage)"}
              </span>
            </p>
            <p className="text-xs text-zinc-400">
              {supabaseLive
                ? "Dữ liệu và phân quyền đang đồng bộ trực tiếp với Supabase."
                : "Ảnh và dữ liệu được lưu bền vững ngay trên trình duyệt. Điền biến Supabase để bật đa người dùng thật."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-elevated p-1 rounded-xl border border-stroke text-xs">
          <button
            onClick={() => setTab("members")}
            className={`px-3 py-1.5 rounded-lg transition ${tab === "members" ? "bg-[#A45CFC] text-white font-semibold" : "text-zinc-400"}`}
          >
            Thành viên &amp; Quyền
          </button>
          <button
            onClick={() => {
              setProfileName(currentUser.name);
              setProfileTitle(currentUser.title);
              setTab("profile");
            }}
            className={`px-3 py-1.5 rounded-lg transition ${tab === "profile" ? "bg-[#A45CFC] text-white font-semibold" : "text-zinc-400"}`}
          >
            Hồ sơ &amp; Avatar
          </button>
          {(currentUser.role === "owner" || currentUser.role === "manager") && (
            <button
              onClick={() => setTab("audit")}
              className={`px-3 py-1.5 rounded-lg transition ${tab === "audit" ? "bg-[#A45CFC] text-white font-semibold" : "text-zinc-400"}`}
            >
              Audit Log ({auditLogs.length})
            </button>
          )}
        </div>
      </div>

      {tab === "members" && (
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
                      <Avatar member={m} size="md" />
                      <div>
                        <p className="text-sm font-semibold">{m.name}</p>
                        <p className="text-xs text-zinc-400">{m.email} · {m.title}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {canEditThisMember && m.id !== currentUser.id ? (
                        <select
                          value={m.role}
                          onChange={(e) => updateMemberRole(m.id, e.target.value as Role)}
                          className="bg-elevated border border-stroke rounded-lg px-3 py-1.5 text-xs font-medium"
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

                      {permissions.canManageWorkspace && m.id !== currentUser.id && (
                        <button
                          onClick={() => removeMember(m.id)}
                          className="p-1.5 rounded-lg hover:bg-elevated text-zinc-400 hover:text-[#F44C1C]"
                          title="Xóa khỏi Workspace"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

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
                    className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2 text-sm"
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
                    className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Cấp độ phân quyền</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                    className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2 text-sm"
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
                Vai trò <strong>{ROLE_META[currentUser.role].label}</strong> không có quyền mời thành viên mới.
              </p>
            )}
          </div>
        </div>
      )}

      {tab === "profile" && (
        <div className="bg-surface border border-stroke rounded-2xl p-6 max-w-xl space-y-5">
          <h2 className="text-base font-bold">Hồ sơ cá nhân &amp; Ảnh đại diện</h2>

          <div className="flex items-center gap-4">
            <Avatar member={currentUser} size="lg" />
            <input
              ref={avatarRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const dataUrl = await readFileAsDataUrl(file, 320);
                updateMemberProfile(currentUser.id, { avatarUrl: dataUrl });
                e.target.value = "";
              }}
            />
            <div className="space-y-1.5">
              <button
                onClick={() => avatarRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-elevated hover:bg-zinc-800 border border-stroke text-xs font-semibold inline-flex items-center gap-2"
              >
                <Camera className="w-4 h-4 text-[#A45CFC]" /> Tải ảnh đại diện mới
              </button>
              {currentUser.avatarUrl && (
                <button
                  onClick={() => updateMemberProfile(currentUser.id, { avatarUrl: undefined })}
                  className="block text-xs text-zinc-400 hover:text-[#F44C1C]"
                >
                  Xóa ảnh đại diện
                </button>
              )}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateMemberProfile(currentUser.id, { name: profileName, title: profileTitle });
            }}
            className="space-y-3.5"
          >
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Họ tên hiển thị</label>
              <input
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Chức danh</label>
              <input
                value={profileTitle}
                onChange={(e) => setProfileTitle(e.target.value)}
                className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#A45CFC] hover:bg-[#9346f5] text-white text-sm font-semibold"
            >
              Lưu hồ sơ
            </button>
          </form>
        </div>
      )}

      {tab === "audit" && (
        <div className="bg-surface border border-stroke rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-[#0CCC84]" />
            <h2 className="text-base font-bold">Nhật ký kiểm toán hệ thống (Owner &amp; Manager)</h2>
          </div>
          <div className="divide-y divide-stroke">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-white">{log.actorName}</span>{" "}
                  <span className="text-zinc-500">({log.actorRole})</span>{" "}
                  <span className="text-zinc-300">— {log.action}:</span>{" "}
                  <span className="text-[#D7B4FF] font-medium">{log.target}</span>
                </div>
                <span className="text-zinc-500 font-mono">{log.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
