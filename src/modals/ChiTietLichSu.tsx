// CHI TIẾT 1 BẢN GHI LỊCH SỬ (bàn giao/thu hồi, sử dụng, bảo trì)

import type {
  MaintenanceHistoryRecord,
  TransferHistoryRecord,
  UsageHistoryRecord,
} from "../data/types";
import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";

export type HistoryDetailProps =
  | { section: "transfer"; record: TransferHistoryRecord; onClose: () => void }
  | { section: "usage"; record: UsageHistoryRecord; onClose: () => void }
  | { section: "maintenance"; record: MaintenanceHistoryRecord; onClose: () => void };

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function ChiTietLichSu(props: HistoryDetailProps) {
  const title =
    props.section === "transfer"
      ? "Chi tiết lịch sử bàn giao và thu hồi"
      : props.section === "usage"
        ? "Chi tiết lịch sử sử dụng"
        : "Chi tiết lịch sử hư hỏng và bảo trì";
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={props.onClose}>
      <section
        className="modal history-detail-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="icon-button" onClick={props.onClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        {props.section === "transfer" ? (
          <div className="history-detail-grid">
            {[
              ["Mã phiếu", props.record.code],
              ["Loại giao dịch", props.record.type],
              ["Mã tài sản", props.record.assetCode],
              ["Tên tài sản", props.record.assetName],
              ["Nhân viên liên quan", props.record.employee],
              ["Thời điểm", props.record.occurredAt],
              ["Người lập phiếu", props.record.createdBy],
            ].map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <b>{value}</b>
              </div>
            ))}
            <div>
              <span>Tình trạng tài sản</span>
              <span
                className={`history-condition ${props.record.condition === "Hư hỏng" ? "damaged" : ""}`}
              >
                {props.record.condition}
              </span>
            </div>
          </div>
        ) : props.section === "usage" ? (
          <div className="history-detail-grid">
            {[
              ["Mã tài sản", props.record.assetCode],
              ["Tên tài sản", props.record.assetName],
              ["Người sử dụng", props.record.employee],
              ["Bắt đầu sử dụng", props.record.startedAt],
              ["Kết thúc sử dụng", props.record.endedAt || "Đang sử dụng"],
            ].map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <b
                  className={
                    !props.record.endedAt && label === "Kết thúc sử dụng" ? "active-text" : ""
                  }
                >
                  {value}
                </b>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="history-detail-grid">
              {[
                ["Mã yêu cầu", props.record.code],
                ["Mã tài sản", props.record.assetCode],
                ["Tên tài sản", props.record.assetName],
                ["Thời điểm ghi nhận", props.record.recordedAt],
              ].map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <b>{value}</b>
                </div>
              ))}
              <div>
                <span>Trạng thái xử lý</span>
                <NhanTrangThai value={props.record.status} />
              </div>
            </div>
            <div className="history-detail-section">
              <h3>Nội dung hư hỏng</h3>
              <p>{props.record.damageContent}</p>
            </div>
            <div className="history-detail-section">
              <h3>Kết quả bảo trì</h3>
              {props.record.result ? (
                <div className="maintenance-result-grid">
                  <span>
                    Kết quả <NhanTrangThai value={props.record.result} />
                  </span>
                  <span>
                    Nội dung xử lý <b>{props.record.resolution}</b>
                  </span>
                  <span>
                    Người thực hiện <b>{props.record.technician}</b>
                  </span>
                  <span>
                    Thời điểm cập nhật <b>{props.record.updatedAt}</b>
                  </span>
                </div>
              ) : (
                <p>Chưa có kết quả bảo trì.</p>
              )}
            </div>
          </>
        )}
        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button className="button secondary" onClick={props.onClose}>
            Đóng
          </button>
        </div>
      </section>
    </div>
  );
}
