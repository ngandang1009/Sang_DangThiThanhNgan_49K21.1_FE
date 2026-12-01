// DANH SÁCH QUYỀN THEO VAI TRÒ
// Hiển thị trong hộp thoại Phân quyền (modals/PhanQuyenTaiKhoan.tsx).
// Khớp với bảng QUYEN và VAITRO_QUYEN trong database.

import type { AppRole } from "../data/types";

export type PermissionGroup = { title: string; permissions: string[] };

export function getPermissionGroups(role: AppRole): PermissionGroup[] {
  const common: PermissionGroup = { title: "Chung", permissions: ["Đăng nhập", "Đăng xuất"] };
  if (role === "Nhân viên")
    return [
      common,
      {
        title: "Tài sản",
        permissions: ["Xem danh sách tài sản", "Tìm kiếm và lọc tài sản", "Xem chi tiết tài sản"],
      },
      {
        title: "Yêu cầu mượn",
        permissions: [
          "Tạo yêu cầu mượn tài sản",
          "Xem danh sách yêu cầu mượn",
          "Xem chi tiết yêu cầu mượn",
          "Tra cứu yêu cầu mượn",
        ],
      },
      { title: "Bàn giao", permissions: ["Xác nhận nhận tài sản"] },
      { title: "Trả tài sản", permissions: ["Tạo yêu cầu trả tài sản"] },
    ];
  if (role === "Quản lý tài sản")
    return [
      common,
      {
        title: "Tài sản",
        permissions: [
          "Thêm tài sản",
          "Xem danh sách tài sản",
          "Tìm kiếm và lọc tài sản",
          "Xem chi tiết tài sản",
          "Cập nhật thông tin tài sản",
        ],
      },
      {
        title: "Nhân viên",
        permissions: [
          "Xem danh sách nhân viên",
          "Tìm kiếm nhân viên",
          "Xem tài sản đang được giao cho nhân viên",
        ],
      },
      {
        title: "Yêu cầu mượn",
        permissions: [
          "Tạo yêu cầu mượn tài sản",
          "Tạo yêu cầu mượn thay nhân viên",
          "Xem danh sách yêu cầu mượn",
          "Xem chi tiết yêu cầu mượn",
          "Xử lý yêu cầu mượn tài sản",
          "Tra cứu yêu cầu mượn",
        ],
      },
      {
        title: "Bàn giao",
        permissions: ["Lập phiếu bàn giao", "Tra cứu phiếu bàn giao", "Xử lý phiếu không xác nhận"],
      },
      {
        title: "Trả – thu hồi",
        permissions: [
          "Tạo yêu cầu trả tài sản",
          "Tạo yêu cầu trả thay nhân viên",
          "Lập phiếu thu hồi",
          "Tra cứu phiếu thu hồi",
        ],
      },
      {
        title: "Báo hỏng – bảo trì",
        permissions: [
          "Tạo yêu cầu báo hỏng tài sản",
          "Xem danh sách yêu cầu báo hỏng",
          "Xem chi tiết yêu cầu báo hỏng",
        ],
      },
      {
        title: "Lịch sử tài sản",
        permissions: [
          "Xem lịch sử bàn giao và thu hồi",
          "Xem lịch sử sử dụng tài sản",
          "Xem lịch sử hư hỏng và bảo trì",
        ],
      },
    ];
  if (role === "Nhân viên bảo trì")
    return [
      common,
      {
        title: "Báo hỏng – bảo trì",
        permissions: [
          "Xem danh sách yêu cầu báo hỏng",
          "Xem chi tiết yêu cầu báo hỏng",
          "Tiếp nhận yêu cầu bảo trì",
          "Cập nhật kết quả bảo trì",
        ],
      },
      {
        title: "Lịch sử tài sản",
        permissions: ["Xem lịch sử hư hỏng và bảo trì"],
      },
    ];
  return [
    common,
    { title: "Hệ thống", permissions: ["Phân quyền người dùng", "Xem lịch sử phân quyền"] },
  ];
}
