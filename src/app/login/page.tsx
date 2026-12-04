"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const live = isSupabaseConfigured();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setStatus("Chưa cấu hình biến môi trường Supabase — bạn có thể dùng ngay Demo Mode bên dưới.");
      return;
    }
    setLoading(true);
    setStatus(null);
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      setLoading(false);
      if (error) setStatus(error.message);
      else setStatus("Đăng ký thành công! Vui lòng kiểm tra email để xác nhận tài khoản.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) setStatus(error.message);
      else router.push("/");
    }
  };

  const handleGoogle = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setStatus("Cần cấu hình Supabase URL & Anon Key để dùng Google OAuth.");
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/` },
    });
  };

  return (
    <div className="min-h-screen bg-canvas text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface border border-stroke rounded-2xl p-7 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#A45CFC] to-[#1CBCFC] flex items-center justify-center font-extrabold text-sm">
            DT
          </div>
          <div>
            <h1 className="text-lg font-bold">DarkTask Pro</h1>
            <p className="text-xs text-zinc-400">
              {live ? "Đăng nhập tài khoản Supabase Workspace" : "Chế độ Demo sẵn sàng chạy ngay"}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "signup" && (
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Họ và tên</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Hoàng Vũ"
                className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          )}
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.vn"
              className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Mật khẩu</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="w-full bg-elevated border border-stroke rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {status && (
            <p className="text-xs text-[#FFBDA8] bg-[#2A1712] border border-[#F44C1C]/40 rounded-xl px-3 py-2">
              {status}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#A45CFC] hover:bg-[#9346f5] text-white text-sm font-semibold transition"
          >
            {loading ? "Đang xử lý..." : mode === "login" ? "Đăng nhập" : "Tạo tài khoản mới"}
          </button>
        </form>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleGoogle}
            className="w-full py-2.5 rounded-xl bg-elevated hover:bg-zinc-800 border border-stroke text-xs font-semibold transition"
          >
            Tiếp tục với Google OAuth
          </button>

          <Link
            href="/"
            className="block w-full text-center py-2.5 rounded-xl bg-[#0CCC84]/15 hover:bg-[#0CCC84]/25 border border-[#0CCC84]/40 text-[#7CF5C5] text-xs font-semibold transition"
          >
            Vào thẳng ứng dụng (Demo Mode 4 cấp độ)
          </Link>
        </div>

        <div className="text-center text-xs text-zinc-400">
          {mode === "login" ? "Chưa có tài khoản? " : "Đã có tài khoản? "}
          <button
            type="button"
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
            className="text-[#A45CFC] hover:underline font-medium"
          >
            {mode === "login" ? "Đăng ký ngay" : "Đăng nhập"}
          </button>
        </div>
      </div>
    </div>
  );
}
