// ĐIỂM BẮT ĐẦU CỦA GIAO DIỆN
//
// 1. useAppState() (state/useAppState.tsx) tạo toàn bộ dữ liệu + hàm xử lý.
// 2. AppContext.Provider chia sẻ chúng cho mọi component con (lấy ra bằng useApp()).
// 3. KhungUngDung (layout/KhungUngDung.tsx) vẽ khung: tiêu đề, menu, màn hình hiện tại, hộp thoại.
//
// Bản đồ thư mục src/:
//   pages/       mỗi màn hình 1 file (Tài sản, Nhân viên, Yêu cầu mượn, Bàn giao, ...)
//   modals/      mỗi hộp thoại 1 file (thêm tài sản, lập phiếu, báo hỏng, ...)
//   components/  thành phần nhỏ dùng chung (BieuTuong, nhãn trạng thái, phân trang, ...)
//   layout/      khung giao diện: tiêu đề, menu, nơi đặt các hộp thoại
//   state/       trạng thái và xử lý nghiệp vụ
//   data/        kết nối database Supabase và chuyển đổi dữ liệu
//   utils/       hàm tiện ích (định dạng ngày, quyền)

import { KhungUngDung } from "./layout/KhungUngDung";
import { AppContext } from "./state/AppContext";
import { useAppState } from "./state/useAppState";

export default function App() {
  const app = useAppState();
  return (
    <AppContext.Provider value={app}>
      <KhungUngDung />
    </AppContext.Provider>
  );
}
