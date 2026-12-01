// HỘP THOẠI XÁC NHẬN CÓ / KHÔNG (dùng chung)
// Ví dụ: "Xác nhận đã nhận tài sản?" — bấm Xác nhận sẽ gọi onConfirm().

import { BieuTuong } from "./BieuTuong";

// HỘP XÁC NHẬN dùng lại ở nhiều nơi (duyệt yêu cầu, xác nhận đã nhận, đăng xuất, hủy thay đổi…).
// Props: title (tiêu đề), message (nội dung), confirmLabel (chữ trên nút xác nhận),
// onClose (bấm Hủy / bấm ra ngoài), onConfirm (bấm nút xác nhận).
export function HopXacNhan({
  title,
  message,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  // nested-modal: hộp này có thể nổi lên trên một hộp thoại khác đang mở
  return (
    <div className="modal-backdrop nested-modal" onMouseDown={onClose}>
      <section className="modal confirm-modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="confirm-icon">
          <BieuTuong name="check" size={24} />
        </div>
        <h2>{title}</h2>
        <p>{message}</p>
        {/* Nút Hủy → onClose; nút xác nhận → onConfirm */}
        <div className="modal-footer">
          <button type="button" className="button secondary" onClick={onClose}>
            Hủy
          </button>
          <button type="button" className="button primary" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
