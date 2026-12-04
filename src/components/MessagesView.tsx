"use client";

import React, { useRef, useState } from "react";
import { Send, Lock, ImagePlus, Pencil, Trash2, Hash } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Avatar } from "@/components/Avatar";
import { readFileAsDataUrl } from "@/lib/imageUtils";

export function MessagesView() {
  const {
    messages,
    members,
    projects,
    currentUser,
    permissions,
    sendMessage,
    editMessage,
    deleteMessage,
    setLightbox,
  } = useApp();

  const [activeChannelId, setActiveChannelId] = useState<string>(projects[0]?.id ?? "p1");
  const [draft, setDraft] = useState("");
  const [pendingImg, setPendingImg] = useState<string | undefined>(undefined);
  const imgInputRef = useRef<HTMLInputElement | null>(null);

  const channelMessages = messages.filter((m) => m.channelId === activeChannelId);
  const activeProject = projects.find((p) => p.id === activeChannelId) ?? projects[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-170px)] min-h-[480px]">
      {/* Channel List */}
      <div className="lg:col-span-3 bg-surface border border-stroke rounded-2xl p-4 space-y-2 overflow-y-auto">
        <p className="text-xs font-semibold text-zinc-400 px-2 pb-1">Kênh theo dự án</p>
        {projects.map((p) => {
          const active = p.id === activeChannelId;
          return (
            <button
              key={p.id}
              onClick={() => setActiveChannelId(p.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition ${
                active ? "bg-elevated text-white border border-stroke" : "text-zinc-400 hover:text-white"
              }`}
            >
              <Hash className="w-4 h-4" style={{ color: p.color }} />
              <span className="truncate font-medium">{p.name}</span>
            </button>
          );
        })}
      </div>

      {/* Chat Panel */}
      <div className="lg:col-span-9 bg-surface border border-stroke rounded-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-stroke flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold"># {activeProject?.name}</h2>
            <p className="text-xs text-zinc-400">Hỗ trợ gửi ảnh, sửa &amp; xóa tin nhắn theo phân quyền</p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-[#0CCC84]/15 text-[#0CCC84]">
            {members.length} thành viên
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {channelMessages.length === 0 && (
            <p className="text-xs text-zinc-500 text-center py-8">Chưa có tin nhắn nào trong kênh này.</p>
          )}
          {channelMessages.map((msg) => {
            const sender = members.find((m) => m.id === msg.senderId) ?? members[0];
            const isOwn = msg.senderId === currentUser.id;
            const canDel = isOwn || permissions.canDeleteTask;

            return (
              <div key={msg.id} className="group flex items-start gap-3">
                <Avatar member={sender} size="md" />
                <div className="bg-elevated border border-stroke rounded-2xl px-4 py-3 max-w-2xl">
                  <div className="flex items-center justify-between gap-4 mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-white">{sender.name}</span>
                      <span className="text-[10px] uppercase text-zinc-400">{sender.role}</span>
                      <span className="text-[11px] text-zinc-500">
                        {msg.timestamp} {msg.edited ? "(đã sửa)" : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      {isOwn && (
                        <button
                          onClick={() => {
                            const next = window.prompt("Sửa tin nhắn:", msg.body);
                            if (next) editMessage(msg.id, next);
                          }}
                          className="p-1 text-zinc-400 hover:text-white"
                          title="Sửa"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      )}
                      {canDel && (
                        <button
                          onClick={() => deleteMessage(msg.id)}
                          className="p-1 text-zinc-400 hover:text-[#F44C1C]"
                          title="Xóa"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {msg.body && <p className="text-sm text-zinc-200 leading-relaxed">{msg.body}</p>}
                  {msg.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={msg.imageUrl}
                      alt="Chat attachment"
                      onClick={() => setLightbox({ src: msg.imageUrl!, title: `Ảnh từ ${sender.name}` })}
                      className="mt-2 max-h-52 rounded-xl object-cover cursor-zoom-in border border-stroke"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-stroke space-y-2">
          {pendingImg && (
            <div className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pendingImg} alt="Pending" className="w-14 h-14 rounded-lg object-cover border border-stroke" />
              <button onClick={() => setPendingImg(undefined)} className="text-xs text-[#F44C1C]">
                Bỏ ảnh
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim() && !pendingImg) return;
              sendMessage(activeChannelId, draft, pendingImg);
              setDraft("");
              setPendingImg(undefined);
            }}
            className="flex items-center gap-2.5"
          >
            {permissions.canSendMessage ? (
              <>
                <input
                  ref={imgInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const dataUrl = await readFileAsDataUrl(file, 840);
                    setPendingImg(dataUrl);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="p-2.5 rounded-xl bg-elevated hover:bg-zinc-800 border border-stroke text-zinc-300"
                  title="Gửi ảnh"
                >
                  <ImagePlus className="w-4 h-4 text-[#1CBCFC]" />
                </button>
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Nhập tin nhắn trao đổi với nhóm..."
                  className="flex-1 bg-elevated border border-stroke rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#A45CFC]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#A45CFC] hover:bg-[#9346f5] text-white text-sm font-semibold inline-flex items-center gap-2 transition"
                >
                  <Send className="w-4 h-4" /> Gửi
                </button>
              </>
            ) : (
              <div className="w-full py-2 px-4 rounded-xl bg-elevated border border-stroke text-xs text-zinc-400 inline-flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#0CCC84]" />
                Cấp độ Viewer chỉ được xem lịch sử tin nhắn, không có quyền gửi mới.
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
