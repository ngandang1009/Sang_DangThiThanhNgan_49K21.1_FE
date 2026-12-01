# Hệ thống quản lý tài sản và thiết bị – Nine Plus

Giao diện web của đề tài "Phân tích và thiết kế hệ thống quản lý tài sản và thiết bị cho doanh nghiệp Nine Plus".

Hệ thống có 4 vai trò: **Nhân viên**, **Quản lý tài sản**, **Nhân viên bảo trì** và **Quản trị hệ thống**. Các nghiệp vụ chính:

- mượn và bàn giao tài sản;
- trả và thu hồi tài sản;
- báo hỏng và bảo trì;
- tra cứu lịch sử tài sản;
- phân quyền người dùng.

## Công nghệ

React 19 · TypeScript · Vite · Tailwind CSS · Supabase (PostgreSQL)

## Chạy trên máy

```bash
npm install
npm run dev
```

Mở http://localhost:5173.

- **Không có file `.env`:** web chạy bằng **dữ liệu mẫu** trong `src/data/seed.json`, không cần database.
- **Kết nối Supabase thật:**
  1. Sao chép `.env.example` thành `.env` rồi điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`.
  2. Chạy lần lượt `supabase/01_schema.sql` rồi `supabase/02_seed.sql` trong SQL Editor của Supabase.

## Build

```bash
npm run build     # kết quả ở thư mục dist/
```

## Cấu trúc thư mục

| Thư mục | Nội dung |
|---|---|
| `src/pages` | Các màn hình chính |
| `src/modals` | Các hộp thoại (form, chi tiết, xác nhận) |
| `src/layout` | Khung ứng dụng, menu, thanh tiêu đề |
| `src/state` | Trạng thái và xử lý nghiệp vụ (`useAppState.tsx`) |
| `src/data` | Kiểu dữ liệu, kết nối database, dữ liệu mẫu |
| `supabase` | Script tạo bảng (19 bảng) và dữ liệu mẫu |
| `scripts` | Script sinh dữ liệu mẫu, kiểm tra kết nối database |
