// CHI TIẾT PHIẾU BÀN GIAO
// Ô "Lý do" chỉ hiện khi phiếu ở trạng thái Không xác nhận.

import type { HandoverSlip } from "../data/types";
import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   slip – phiếu đang xem / xử lý
//   onClose – hàm đóng hộp thoại
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function ChiTietPhieuBanGiao({
  slip,
  onClose,
}: {
  slip: HandoverSlip;
  onClose: () => void;
}) {
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal handover-detail-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <div>
            <span className="modal-kicker">{slip.code}</span>
            <h2>Chi tiết phiếu bàn giao</h2>
          </div>
          <button className="icon-button" onClick={onClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        <div className="handover-detail-grid">
          <span>
            Mã yêu cầu <b>{slip.requestCode}</b>
          </span>
          <span>
            Nhân viên nhận <b>{slip.employee}</b>
          </span>
          <span>
            Tài sản <b>{slip.assetName}</b>
            <small>{slip.assetCode}</small>
          </span>
          <span>
            Ngày lập <b>{slip.createdDate}</b>
          </span>
          <span>
            Ngày dự kiến nhận <b>{slip.receiveDate}</b>
          </span>
          <span>
            Ngày dự kiến trả <b>{slip.returnDate || "Lâu dài"}</b>
          </span>
          <span>
            Tình trạng <NhanTrangThai value={slip.condition} />
          </span>
          <span>
            Trạng thái <NhanTrangThai value={slip.status} />
          </span>
          {slip.status === "Không xác nhận" && (
            <span className="wide">
              Lý do <b>{slip.rejectionReason || "—"}</b>
            </span>
          )}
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
