"use client";

import React, { useState } from "react";
import { Send, Lock } from "lucide-react";
import { useApp } from "@/context/AppContext";

export function MessagesView() {
  const { messages, members, permissions, sendMessage } = useApp();
  const [draft, setDraft] = useState("");

  return (
    <div className="bg-surface border border-stroke rounded-2xl flex flex-col h-[calc(100vh-170px)] min-h-[460px]">
      <div className="px-6 py-4 border-b border-stroke flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold"># Mobile App v2.4</h2>
          <p className="text-xs text-zinc-400">Trao đổi nội bộ theo dự án (đồng bộ Realtime khi bật Supabase)</p>
        </div>
        <span className="text-xs px-2.5 py-1 rounded-full bg-[#0CCC84]/15 text-[#0CCC84]">
          {members.length} thành viên
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg) => {
          const sender = members.find((m) => m.id === msg.senderId) ?? members[0];
          return (
            <div key={msg.id} className="flex items-start gap-3">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                style={{ backgroundColor: sender.avatarColor }}
              >
                {sender.initials}
              </div>
              <div className="bg-elevated border border-stroke rounded-2xl px-4 py-3 max-w-2xl">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold text-white">{sender.name}</span>
                  <span className="text-[10px] uppercase text-zinc-400">{sender.role}</span>
                  <span className="text-[11px] text-zinc-500">{msg.timestamp}</span>
                </div>
                <p className="text-sm text-zinc-200 leading-relaxed">{msg.body}</p>
              </div>
            </div>
          );
        })}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          sendMessage(draft);
          setDraft("");
        }}
        className="p-4 border-t border-stroke flex items-center gap-3"
      >
        {permissions.canSendMessage ? (
          <>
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
  );
}
