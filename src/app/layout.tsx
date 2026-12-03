import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";

export const metadata: Metadata = {
  title: "DarkTask Pro — Quản lý công việc đa cấp độ",
  description:
    "Ứng dụng Task Management Dark Mode hỗ trợ Overview, Gantt Timeline, Kanban 4 cột, Files và phân quyền 4 cấp độ trên Next.js + Supabase + Vercel.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-canvas text-white min-h-screen">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
