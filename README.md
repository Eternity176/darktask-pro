# DarkTask Pro — Task Management Dark Mode đa cấp độ

Ứng dụng quản lý công việc giao diện Dark Mode bám sát 4 màn hình mẫu (**Overview**, **Timeline Gantt**, **Tasks Kanban 4 cột**, **Files**) cùng **Messages** và **Settings**, tích hợp phân quyền **4 cấp độ** (`Owner` > `Manager` > `Member` > `Viewer`) và sẵn sàng đẩy lên **GitHub + Vercel**.

## 1. Chạy thử ngay trên máy (Demo Mode — không cần cấu hình trước)

```bash
npm install
npm run dev
```

Mở `http://localhost:3000`. Ở góc trên bên phải có bộ chuyển đổi nhanh **4 cấp độ người dùng** để kiểm thử trực tiếp quyền kéo thả Kanban, duyệt cột `Done`, chỉnh tiến độ Timeline, tạo thư mục Files và mời thành viên.

## 2. Đẩy lên GitHub và triển khai tự động trên Vercel

```bash
git init
git add .
git commit -m "feat: initial DarkTask Pro Dark Mode RBAC app"
git branch -M main
git remote add origin https://github.com/<USERNAME>/<REPO_NAME>.git
git push -u origin main
```

1. Truy cập [vercel.com/new](https://vercel.com/new) và chọn Import kho mã nguồn vừa tạo trên GitHub.
2. Nhấn **Deploy** — dự án tự động build và chạy ngay ở Demo Mode mà không cần thêm cấu hình.
3. Từ các lần sau, mỗi Pull Request trên GitHub sẽ tự chạy kiểm tra CI (`.github/workflows/ci.yml`) và sinh link **Vercel Preview** riêng.

## 3. Kích hoạt đa người dùng thật với Supabase (PostgreSQL + RLS)

1. Tạo một project miễn phí trên [supabase.com](https://supabase.com).
2. Mở **SQL Editor** trên Supabase, dán toàn bộ nội dung file `supabase/migrations/001_init_schema_rls.sql` và nhấn **Run**.
3. Vào **Project Settings → API**, sao chép `Project URL` và `anon public key`.
4. Dán vào **Vercel Project → Settings → Environment Variables** (hoặc file `.env.local` ở máy):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(tùy chọn cho tác vụ gửi lời mời phía server)*
5. Redeploy trên Vercel để ứng dụng tự động chuyển sang **Supabase Live Mode**.
