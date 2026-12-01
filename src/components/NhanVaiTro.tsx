// NHÃN VAI TRÒ NGƯỜI DÙNG
// Dùng trong màn hình Phân quyền để hiện Quản lý tài sản / Nhân viên / ...

import type { AppRole } from "../data/types";

// Nhãn màu cho vai trò người dùng. Dùng: <NhanVaiTro role="Quản lý tài sản" />
export function NhanVaiTro({ role }: { role: AppRole }) {
  // Mỗi vai trò một màu: Nhân viên xanh dương, Quản lý tài sản xanh lá, Bảo trì tím, Quản trị xám
  const tone =
    role === "Nhân viên"
      ? "blue"
      : role === "Quản lý tài sản"
        ? "green"
        : role === "Nhân viên bảo trì"
          ? "purple"
          : "gray";
  return <span className={`status-chip role-pill ${tone}`}>{role}</span>;
}
