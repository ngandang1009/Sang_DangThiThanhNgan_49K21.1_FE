// XÁC NHẬN TIẾP NHẬN YÊU CẦU BẢO TRÌ (nhân viên bảo trì)

import type { DamageReport } from "../data/types";
import { BieuTuong } from "../components/BieuTuong";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   report – yêu cầu báo hỏng đang xem / xử lý
//   onClose – hàm đóng hộp thoại
//   onConfirm – hàm chạy khi bấm xác nhận
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function XacNhanTiepNhanBaoTri({
  report,
  onClose,
  onConfirm,
}: {
  report: DamageReport;
  onClose: () => void;
  onConfirm: () => void;
}) {
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop nested-modal" onMouseDown={onClose}>
      <section className="modal confirm-modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="confirm-icon">
          <BieuTuong name="check" size={24} />
        </div>
        <h2>Tiếp nhận yêu cầu {report.code}?</h2>
        <p>Bạn có chắc chắn muốn tiếp nhận yêu cầu bảo trì này?</p>
        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Hủy
          </button>
          <button className="button primary" onClick={onConfirm}>
            Xác nhận
          </button>
        </div>
      </section>
    </div>
  );
}
