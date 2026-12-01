// XỬ LÝ PHIẾU BÀN GIAO BỊ NHÂN VIÊN KHÔNG XÁC NHẬN
// Quản lý chọn: gửi lại phiếu hoặc hủy phiếu.

import { useState } from "react";
import type { HandoverSlip } from "../data/types";
import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   slip – phiếu đang xem / xử lý
//   onClose – hàm đóng hộp thoại
//   onResend – hàm gửi lại phiếu
//   onCancel – hàm hủy phiếu
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function XuLyPhieuKhongXacNhan({
  slip,
  onClose,
  onResend,
  onCancel,
}: {
  slip: HandoverSlip;
  onClose: () => void;
  onResend: (condition: "Tốt" | "Hư hỏng") => void;
  onCancel: (condition: "Tốt" | "Hư hỏng") => void;
}) {
  // STATE riêng của hộp thoại (giá trị các ô nhập, thông báo lỗi…).
  // Chỉ tồn tại khi hộp thoại đang mở; đóng rồi mở lại sẽ về giá trị ban đầu.
  // action: quản lý đang chọn cách xử lý phiếu bị nhân viên không xác nhận:
  //   "edit"   = nút "Chỉnh sửa phiếu": sửa tình trạng rồi gửi lại (phiếu về Chờ xác nhận)
  //   "cancel" = nút "Hủy phiếu": phiếu và yêu cầu mượn thành Đã hủy; tài sản Tốt → Sẵn sàng,
  //              Hư hỏng → Chờ bảo trì (kèm gợi ý tạo yêu cầu báo hỏng)
  const [action, setAction] = useState<"edit" | "cancel" | null>(null);
  const [condition, setCondition] = useState<"Tốt" | "Hư hỏng">(slip.condition);
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="modal issue-modal" onMouseDown={(event) => event.stopPropagation()}>
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <div>
            <span className="modal-kicker">{slip.code}</span>
            <h2>Xử lý phiếu không xác nhận</h2>
          </div>
          <button className="icon-button" onClick={onClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        <div className="request-summary-line">
          <div>
            <b>{slip.assetName}</b>
            <span>
              {slip.assetCode} · {slip.employee}
            </span>
          </div>
          <NhanTrangThai value={slip.status} />
        </div>
        <div className="rejection-highlight">
          <BieuTuong name="info" size={18} />
          <div>
            <span>Lý do không xác nhận của nhân viên</span>
            <b>{slip.rejectionReason}</b>
          </div>
        </div>
        {/* Khi đã chọn cách xử lý: hiện khung chọn tình trạng tài sản và nút xác nhận */}
        {action && (
          <div className="issue-action-box">
            <h3>{action === "edit" ? "Chỉnh sửa và gửi lại phiếu" : "Hủy phiếu bàn giao"}</h3>
            <p>
              {action === "cancel"
                ? "Yêu cầu mượn liên quan sẽ chuyển sang trạng thái Đã hủy. Tài sản Tốt về Sẵn sàng; Hư hỏng chuyển Chờ bảo trì."
                : "Chọn lại tình trạng tài sản trước khi gửi lại nhân viên xác nhận."}
            </p>
            <div className="condition-picker">
              <span>
                Tình trạng tài sản <i>*</i>
              </span>
              <div>
                {(["Tốt", "Hư hỏng"] as const).map((item) => (
                  <label key={item}>
                    <input
                      type="radio"
                      checked={condition === item}
                      onChange={() => setCondition(item)}
                    />
                    {item}
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Đóng
          </button>
          {/* Chưa chọn → 2 nút "Hủy phiếu" / "Chỉnh sửa phiếu"; đã chọn → nút "Quay lại" và nút xác nhận (gọi onCancel hoặc onResend) */}
          {!action ? (
            <>
              <button className="button danger" onClick={() => setAction("cancel")}>
                Hủy phiếu
              </button>
              <button className="button soft" onClick={() => setAction("edit")}>
                <BieuTuong name="edit" size={15} />
                Chỉnh sửa phiếu
              </button>
            </>
          ) : (
            <>
              <button className="button secondary" onClick={() => setAction(null)}>
                Quay lại
              </button>
              <button
                className={action === "cancel" ? "button danger-solid" : "button primary"}
                onClick={() => (action === "cancel" ? onCancel(condition) : onResend(condition))}
              >
                {action === "cancel" ? "Xác nhận hủy phiếu" : "Gửi lại xác nhận"}
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
