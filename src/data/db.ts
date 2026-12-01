// Kiểu dòng dữ liệu của 16 bảng trong database (tên cột đúng như ERD).
// Ngày lưu dạng ISO: date = "2026-11-20", timestamp = "2026-11-20T09:30:00".

export type NHANVIEN = { MaNV: string; HoTen: string; PhongBan: string };
export type VAITRO = { MaVT: string; TenVT: string };
export type QUYEN = { MaQuyen: string; TenQuyen: string };
export type VAITRO_QUYEN = { MaVT: string; MaQuyen: string };
export type TAIKHOAN = {
  MaTK: string;
  MaNV: string;
  MaVT: string;
  TenDangNhap: string;
  TrangThai: "Hoạt động" | "Vô hiệu hóa";
  SoLanSai: number;
  KhoaDen: string | null;
  NguoiCapNhatPQ: string | null;
  NgayCapNhatPQ: string | null;
};
export type TAISAN = {
  MaTS: string;
  TenTS: string;
  LoaiTS: string;
  NhomTS: string;
  NgayGhiNhan: string;
  NguyenGia: number;
  ViTriLuuGiu: string;
  TinhTrang: "Tốt" | "Hư hỏng";
  TrangThai:
    | "Sẵn sàng"
    | "Chờ bàn giao"
    | "Đang sử dụng"
    | "Chờ bảo trì"
    | "Đang bảo trì"
    | "Ngừng sử dụng";
  MaNVSuDung: string | null;
};
export type YEUCAUMUON = {
  MaYCM: string;
  MaNV: string;
  // Người lập: chính nhân viên, hoặc Quản lý tài sản lập thay
  NguoiTao: string;
  MaTS: string;
  LyDoMuon: string;
  NgayDKNhan: string;
  // null = sử dụng lâu dài (không đăng ký ngày trả)
  NgayDKTra: string | null;
  NgayTao: string;
  TrangThai: "Chờ duyệt" | "Đã duyệt" | "Từ chối" | "Hoàn tất" | "Đã hủy";
  NguoiXuLy: string | null;
  NgayXuLy: string | null;
  LyDoTuChoi: string | null;
};
export type PHIEUBANGIAO = {
  MaPBG: string;
  MaYCM: string;
  NguoiLap: string;
  NgayLap: string;
  TinhTrangGiao: "Tốt" | "Hư hỏng";
  TrangThai: "Chờ xác nhận" | "Đã xác nhận" | "Không xác nhận" | "Đã hủy";
  NgayXacNhan: string | null;
  LyDoKhongXN: string | null;
  NgayKhongXN: string | null;
};
export type YEUCAUTRA = {
  MaYCT: string;
  MaNV: string;
  // Người lập: chính nhân viên, hoặc Quản lý tài sản lập thay
  NguoiTao: string;
  MaTS: string;
  NgayDKTra: string;
  GhiChu: string;
  NgayTao: string;
  TrangThai: "Chờ thu hồi" | "Đã hoàn tất";
};
export type PHIEUTHUHOI = {
  MaPTH: string;
  MaYCT: string;
  NguoiLap: string;
  NgayThuHoi: string;
  TinhTrangThuHoi: "Tốt" | "Hư hỏng";
  GhiChu: string;
  NgayLap: string;
};
export type YEUCAUBAOHONG = {
  MaYCBH: string;
  MaTS: string;
  MaNVSuDung: string | null;
  NguoiTao: string;
  MoTaHuHong: string;
  NgayTao: string;
  TrangThai: "Chờ tiếp nhận" | "Đang xử lý" | "Hoàn tất";
  NguoiTiepNhan: string | null;
  NgayTiepNhan: string | null;
};
export type HINHANHMINHCHUNG = {
  MaHA: string;
  MaYCBH: string;
  TenTep: string;
  DinhDang: string;
  DungLuong: number;
  DuongDan: string | null;
};
export type KETQUABAOTRI = {
  MaKQ: string;
  MaYCBH: string;
  NoiDungXuLy: string;
  KetQua: "Hoàn tất" | "Chưa hoàn tất" | "Không sửa được";
  GhiChu: string;
  NguoiCapNhat: string;
  NgayCapNhat: string;
};
export type LICHSUTAISAN = {
  MaLS: string;
  MaTS: string;
  LoaiSuKien:
    | "Bàn giao"
    | "Thu hồi"
    | "Báo hỏng"
    | "Tiếp nhận bảo trì"
    | "Hoàn tất bảo trì"
    | "Ngừng sử dụng";
  TrangThaiTruoc: string | null;
  TrangThaiSau: string;
  NoiDung: string;
  MaChungTu: string;
  MaNVLienQuan: string | null;
  NguoiThucHien: string;
  ThoiDiem: string;
};
// Mỗi lần quản trị viên đổi vai trò của một tài khoản ghi thêm 1 dòng
export type LICHSUPHANQUYEN = {
  MaLSPQ: string;
  MaTK: string;
  MaVTCu: string;
  MaVTMoi: string;
  NguoiThucHien: string;
  ThoiDiem: string;
};
export type THONGBAO = {
  MaTB: string;
  MaNV: string;
  NoiDung: string;
  ThoiDiemGui: string;
  DaDoc: boolean;
};

export type Database = {
  NHANVIEN: NHANVIEN[];
  VAITRO: VAITRO[];
  QUYEN: QUYEN[];
  VAITRO_QUYEN: VAITRO_QUYEN[];
  TAIKHOAN: TAIKHOAN[];
  TAISAN: TAISAN[];
  YEUCAUMUON: YEUCAUMUON[];
  PHIEUBANGIAO: PHIEUBANGIAO[];
  YEUCAUTRA: YEUCAUTRA[];
  PHIEUTHUHOI: PHIEUTHUHOI[];
  YEUCAUBAOHONG: YEUCAUBAOHONG[];
  HINHANHMINHCHUNG: HINHANHMINHCHUNG[];
  KETQUABAOTRI: KETQUABAOTRI[];
  LICHSUTAISAN: LICHSUTAISAN[];
  THONGBAO: THONGBAO[];
  LICHSUPHANQUYEN: LICHSUPHANQUYEN[];
};
export type TableName = keyof Database;

/** Thứ tự nạp dữ liệu (bảng cha trước) và khóa chính của từng bảng. */
export const TABLES: Array<{ name: TableName; key: string; columns: string[] }> = [
  { name: "NHANVIEN", key: "MaNV", columns: ["MaNV", "HoTen", "PhongBan"] },
  { name: "VAITRO", key: "MaVT", columns: ["MaVT", "TenVT"] },
  { name: "QUYEN", key: "MaQuyen", columns: ["MaQuyen", "TenQuyen"] },
  { name: "VAITRO_QUYEN", key: "MaVT,MaQuyen", columns: ["MaVT", "MaQuyen"] },
  {
    name: "TAIKHOAN",
    key: "MaTK",
    // Không có cột MatKhau: web không được đọc mật khẩu
    columns: [
      "MaTK",
      "MaNV",
      "MaVT",
      "TenDangNhap",
      "TrangThai",
      "SoLanSai",
      "KhoaDen",
      "NguoiCapNhatPQ",
      "NgayCapNhatPQ",
    ],
  },
  {
    name: "TAISAN",
    key: "MaTS",
    columns: [
      "MaTS",
      "TenTS",
      "LoaiTS",
      "NhomTS",
      "NgayGhiNhan",
      "NguyenGia",
      "ViTriLuuGiu",
      "TinhTrang",
      "TrangThai",
      "MaNVSuDung",
    ],
  },
  {
    name: "YEUCAUMUON",
    key: "MaYCM",
    columns: [
      "MaYCM",
      "MaNV",
      "NguoiTao",
      "MaTS",
      "LyDoMuon",
      "NgayDKNhan",
      "NgayDKTra",
      "NgayTao",
      "TrangThai",
      "NguoiXuLy",
      "NgayXuLy",
      "LyDoTuChoi",
    ],
  },
  {
    name: "PHIEUBANGIAO",
    key: "MaPBG",
    columns: [
      "MaPBG",
      "MaYCM",
      "NguoiLap",
      "NgayLap",
      "TinhTrangGiao",
      "TrangThai",
      "NgayXacNhan",
      "LyDoKhongXN",
      "NgayKhongXN",
    ],
  },
  {
    name: "YEUCAUTRA",
    key: "MaYCT",
    columns: ["MaYCT", "MaNV", "NguoiTao", "MaTS", "NgayDKTra", "GhiChu", "NgayTao", "TrangThai"],
  },
  {
    name: "PHIEUTHUHOI",
    key: "MaPTH",
    columns: ["MaPTH", "MaYCT", "NguoiLap", "NgayThuHoi", "TinhTrangThuHoi", "GhiChu", "NgayLap"],
  },
  {
    name: "YEUCAUBAOHONG",
    key: "MaYCBH",
    columns: [
      "MaYCBH",
      "MaTS",
      "MaNVSuDung",
      "NguoiTao",
      "MoTaHuHong",
      "NgayTao",
      "TrangThai",
      "NguoiTiepNhan",
      "NgayTiepNhan",
    ],
  },
  {
    name: "HINHANHMINHCHUNG",
    key: "MaHA",
    columns: ["MaHA", "MaYCBH", "TenTep", "DinhDang", "DungLuong", "DuongDan"],
  },
  {
    name: "KETQUABAOTRI",
    key: "MaKQ",
    columns: ["MaKQ", "MaYCBH", "NoiDungXuLy", "KetQua", "GhiChu", "NguoiCapNhat", "NgayCapNhat"],
  },
  {
    name: "LICHSUTAISAN",
    key: "MaLS",
    columns: [
      "MaLS",
      "MaTS",
      "LoaiSuKien",
      "TrangThaiTruoc",
      "TrangThaiSau",
      "NoiDung",
      "MaChungTu",
      "MaNVLienQuan",
      "NguoiThucHien",
      "ThoiDiem",
    ],
  },
  {
    name: "THONGBAO",
    key: "MaTB",
    columns: ["MaTB", "MaNV", "NoiDung", "ThoiDiemGui", "DaDoc"],
  },
  {
    name: "LICHSUPHANQUYEN",
    key: "MaLSPQ",
    columns: ["MaLSPQ", "MaTK", "MaVTCu", "MaVTMoi", "NguoiThucHien", "ThoiDiem"],
  },
];

export const keyOf = (name: TableName, row: object) => {
  const key = TABLES.find((table) => table.name === name)!.key;
  const source = row as Record<string, unknown>;
  return key
    .split(",")
    .map((column) => String(source[column]))
    .join("|");
};

// ---------------------------------------------------------------- Ngày giờ
const pad = (value: number) => String(value).padStart(2, "0");

/** "2026-11-20" hoặc "2026-11-20T09:30:00" -> "20/11/2026" */
export function isoToDate(value: string | null | undefined) {
  if (!value) return "";
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}
/** -> "20/11/2026 · 09:30" (hoặc dấu cách nếu separator = " ") */
export function isoToDateTime(value: string | null | undefined, separator = " · ") {
  if (!value) return "";
  return `${isoToDate(value)}${separator}${value.replace(" ", "T").slice(11, 16) || "00:00"}`;
}
/** "20/11/2026" -> "2026-11-20" */
export function dateToIso(display: string) {
  const [day, month, year] = display.split(" ")[0].split("/");
  return `${year}-${month}-${day}`;
}
/** "20/11/2026 · 09:30" hoặc "20/11/2026 09:30" -> "2026-11-20T09:30:00" */
export function dateTimeToIso(display: string) {
  const [datePart, timePart = "00:00"] = display.replace(" · ", " ").split(" ");
  return `${dateToIso(datePart)}T${timePart}:00`;
}
export function nowIso(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}:00`;
}
export const todayIso = (date = new Date()) => nowIso(date).slice(0, 10);

export function formatMoney(amount: number) {
  return `${Math.round(amount).toLocaleString("vi-VN").replace(/,/g, ".")} đ`;
}
export const parseMoney = (display: string) => Number(display.replace(/[^\d]/g, "")) || 0;

/** Mã kế tiếp theo số lớn nhất hiện có, ví dụ YM000512 -> YM000513 */
export function nextCode(prefix: string, codes: string[]) {
  const max = codes
    .filter((code) => code.startsWith(prefix))
    .reduce((current, code) => Math.max(current, Number(code.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(max + 1).padStart(6, "0")}`;
}
