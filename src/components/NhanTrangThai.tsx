// NHÃN TRẠNG THÁI (chip màu)
// Ví dụ: <NhanTrangThai value="Sẵn sàng" /> hiện nhãn màu xanh.
// Màu được chọn theo nội dung chữ (biến tone) — sửa ở đây nếu muốn đổi màu trạng thái.

// Component nhỏ nhận 1 prop: value (chữ trạng thái). Dùng: <NhanTrangThai value="Sẵn sàng" />
export function NhanTrangThai({ value }: { value: string }) {
  // Chọn MÀU theo nội dung chữ (chuỗi điều kiện a ? x : b ? y : ...):
  //   xanh lá = tốt / hoàn tất, vàng = đang chờ, xanh dương = đang sử dụng / đã duyệt,
  //   cam = chờ bảo trì, tím = đang bảo trì / đang xử lý, xám = đã hủy / vô hiệu hóa, đỏ = còn lại (Từ chối, Hư hỏng…).
  // Thêm trạng thái mới hoặc đổi màu: sửa chuỗi điều kiện này. Màu thật khai báo trong index.css (.status-chip.green …).
  const tone =
    value === "Sẵn sàng" ||
    value === "Hoạt động" ||
    value === "Đã hoàn tất" ||
    value === "Hoàn tất" ||
    value === "Đã xác nhận"
      ? "green"
      : value === "Chờ bàn giao" ||
          value === "Chờ duyệt" ||
          value === "Chờ xác nhận" ||
          value === "Chờ thu hồi" ||
          value === "Chờ tiếp nhận"
        ? "amber"
        : value === "Đang sử dụng" || value === "Đã duyệt"
          ? "blue"
          : value === "Chờ bảo trì"
            ? "orange"
            : value === "Đang bảo trì" || value === "Đang xử lý"
              ? "purple"
              : value === "Tốt"
                ? "green"
                : value === "Đã hủy" || value === "Vô hiệu hóa"
                  ? "gray"
                  : "red";
  // Kết quả là thẻ <span> có 2 lớp CSS: status-chip (hình dáng) và tên màu
  return <span className={`status-chip ${tone}`}>{value}</span>;
}
