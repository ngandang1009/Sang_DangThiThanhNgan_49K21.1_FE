// HỘP THOẠI LẬP PHIẾU BÀN GIAO
// Mở từ: Quản lý bàn giao → Yêu cầu chờ lập phiếu → "Lập phiếu".

import { useState } from "react";
import type { BorrowRequest } from "../data/types";
import { BieuTuong } from "../components/BieuTuong";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   request – yêu cầu đang xem / xử lý
//   onClose – hàm đóng hộp thoại
//   onSubmit – hàm gửi dữ liệu khi bấm nút chính (cha truyền vào)
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function LapPhieuBanGiao({
  request,
  onClose,
  onSubmit,
}: {
  request: BorrowRequest;
  onClose: () => void;
  onSubmit: (condition: "Tốt" | "Hư hỏng") => void;
}) {
  // STATE riêng của hộp thoại (giá trị các ô nhập, thông báo lỗi…).
  // Chỉ tồn tại khi hộp thoại đang mở; đóng rồi mở lại sẽ về giá trị ban đầu.
  const [condition, setCondition] = useState<"Tốt" | "Hư hỏng">("Tốt");
  const fields = [
    ["Mã yêu cầu", request.code],
    ["Người nhận", request.creator],
    ["Tài sản", `${request.assetCode} — ${request.assetName}`],
    ["Lý do mượn", request.reason],
    ["Ngày dự kiến nhận", request.receiveDate],
    ["Ngày dự kiến trả", request.returnDate || "Lâu dài"],
  ];
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form
        className="modal handover-form-modal"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(condition);
        }}
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <div>
            <span className="modal-kicker">{request.code}</span>
            <h2>Lập phiếu bàn giao</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        <div className="handover-form-grid">
          {fields.map(([label, value]) => (
            <label key={label}>
              <span>{label}</span>
              {label === "Lý do mượn" ? (
                <textarea value={value} disabled />
              ) : (
                <input value={value} disabled />
              )}
            </label>
          ))}
          <div className="condition-picker">
            <span>
              Tình trạng tài sản khi bàn giao <i>*</i>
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
        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button type="button" className="button secondary" onClick={onClose}>
            Hủy
          </button>
          <button className="button primary" type="submit">
            Lập phiếu
          </button>
        </div>
      </form>
    </div>
  );
}
