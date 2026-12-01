// MENU ĐIỀU HƯỚNG CỦA QUẢN LÝ TÀI SẢN
// Mỗi mục là một nút trên thanh menu xanh; mục có children sẽ mở danh sách con khi bấm.
// Muốn đổi tên menu: sửa chữ trong label / children (và chỗ xử lý bấm menu trong layout/MenuChinh.tsx).

export const menus = [
  { label: "Quản lý tài sản" },
  { label: "Nhân viên" },
  { label: "Quản lý yêu cầu", children: ["Yêu cầu mượn tài sản", "Yêu cầu trả tài sản"] },
  {
    label: "Quản lý bàn giao",
    children: ["Yêu cầu chờ lập phiếu", "Phiếu bàn giao"],
  },
  {
    label: "Quản lý thu hồi",
    children: ["Yêu cầu chờ thu hồi", "Phiếu thu hồi"],
  },
  { label: "Báo hỏng & bảo trì" },
  {
    label: "Tra cứu lịch sử",
    children: [
      "Xem lịch sử bàn giao và thu hồi",
      "Xem lịch sử sử dụng tài sản",
      "Xem lịch sử hư hỏng và bảo trì",
    ],
  },
];
