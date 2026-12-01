// CHI TIẾT PHIẾU THU HỒI

import type { RecallSlip } from "../data/types";
import { BieuTuong } from "../components/BieuTuong";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   slip – phiếu đang xem / xử lý
//   onClose – hàm đóng hộp thoại
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function ChiTietPhieuThuHoi({ slip, onClose }: { slip: RecallSlip; onClose: () => void }) {
  const fields = [
    ["Mã phiếu", slip.code],
    ["Mã yêu cầu trả", slip.requestCode],
    ["Người trả", slip.employee],
    ["Tài sản", `${slip.assetCode} — ${slip.assetName}`],
    ["Ngày dự kiến trả", slip.expectedReturnDate],
    ["Ngày thu hồi thực tế", slip.actualReturnDate],
    ["Tình trạng tài sản", slip.condition],
    ["Trạng thái tài sản sau thu hồi", slip.assetStatusAfter],
    ["Ghi chú thu hồi", slip.note || "Không có"],
    ["Người lập phiếu", slip.createdBy],
    ["Thời điểm lập", slip.createdAt],
  ];
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal recall-detail-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <div>
            <span className="modal-kicker">{slip.code}</span>
            <h2>Chi tiết phiếu thu hồi</h2>
          </div>
          <button className="icon-button" onClick={onClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        <div className="recall-detail-grid">
          {fields.map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <b>{value}</b>
            </div>
          ))}
        </div>
        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </section>
    </div>
  );
}
