// Kiểm tra kết nối Supabase: đếm số dòng 16 bảng và thử hàm đăng nhập.
// Chạy: node --env-file=.env scripts/check-db.mjs
import { createClient } from "@supabase/supabase-js";

const db = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);
const tables = [
  ["NHANVIEN", "MaNV"],
  ["VAITRO", "MaVT"],
  ["QUYEN", "MaQuyen"],
  ["VAITRO_QUYEN", "MaVT"],
  ["TAIKHOAN", "MaTK"],
  ["TAISAN", "MaTS"],
  ["YEUCAUMUON", "MaYCM"],
  ["PHIEUBANGIAO", "MaPBG"],
  ["YEUCAUTRA", "MaYCT"],
  ["PHIEUTHUHOI", "MaPTH"],
  ["YEUCAUBAOHONG", "MaYCBH"],
  ["HINHANHMINHCHUNG", "MaHA"],
  ["KETQUABAOTRI", "MaKQ"],
  ["LICHSUTAISAN", "MaLS"],
  ["THONGBAO", "MaTB"],
  ["LICHSUPHANQUYEN", "MaLSPQ"],
];
for (const [table, key] of tables) {
  const { count, error } = await db.from(table).select(key, { count: "exact", head: true });
  console.log(
    table.padEnd(18),
    error
      ? `LỖI: ${error.message}`
      : count === null
        ? "CHƯA CÓ BẢNG – hãy chạy 01_schema.sql"
        : count,
  );
}
const { error: passwordError } = await db.from("TAIKHOAN").select("MatKhau").limit(1);
console.log(
  "Đọc cột MatKhau từ web:",
  passwordError?.code === "42501"
    ? "bị chặn (đúng)"
    : passwordError
      ? `lỗi khác: ${passwordError.message}`
      : "ĐỌC ĐƯỢC (sai cấu hình)",
);
const { data, error } = await db.rpc("dang_nhap", {
  p_ten_dang_nhap: "nguyenvanan",
  p_mat_khau: "123456",
});
console.log(
  "Đăng nhập nguyenvanan / 123456:",
  error ? `LỖI: ${error.message}` : JSON.stringify(data),
);
