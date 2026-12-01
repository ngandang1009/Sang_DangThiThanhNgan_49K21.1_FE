// CHI TIẾT YÊU CẦU TRẢ TÀI SẢN

import type { ReturnRequest } from "../data/types";
import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   request – yêu cầu đang xem / xử lý
//   onClose – hàm đóng hộp thoại
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function ChiTietYeuCauTra({
  request,
  onClose,
}: {
  request: ReturnRequest;
  onClose: () => void;
}) {
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal return-detail-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <div>
            <span className="modal-kicker">{request.code}</span>
            <h2>Chi tiết yêu cầu trả tài sản</h2>
          </div>
          <button className="icon-button" onClick={onClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        <div className="request-summary-line">
          <div>
            <b>{request.assetName}</b>
            <span>{request.assetCode}</span>
          </div>
          <NhanTrangThai value={request.status} />
        </div>
        <div className="request-detail-grid">
          <div>
            <span>Nhân viên trả</span>
            <b>{request.creator}</b>
          </div>
          {/* Yêu cầu do Quản lý tài sản lập thay nhân viên thì ghi rõ người lập */}
          {request.createdBy && request.createdBy !== request.creator && (
            <div>
              <span>Người lập thay</span>
              <b>{request.createdBy}</b>
            </div>
          )}
          <div>
            <span>Ngày tạo</span>
            <b>{request.createdDate}</b>
          </div>
          <div>
            <span>Ngày dự kiến trả</span>
            <b>{request.expectedReturnDate}</b>
          </div>
          <div className="wide">
            <span>Ghi chú</span>
            <b>{request.note || "Không có"}</b>
          </div>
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
