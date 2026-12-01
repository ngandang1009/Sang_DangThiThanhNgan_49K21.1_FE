// HỘP THOẠI LẬP PHIẾU THU HỒI
// Mở từ: Quản lý thu hồi → Yêu cầu chờ thu hồi → "Lập phiếu".
// Nhập ngày thu hồi thực tế và tình trạng (Tốt / Hư hỏng).

import { todayIso } from "../data/db";
import { useState } from "react";
import type { ReturnRequest } from "../data/types";
import { BieuTuong } from "../components/BieuTuong";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   request – yêu cầu đang xem / xử lý
//   onClose – hàm đóng hộp thoại
//   onSubmit – hàm gửi dữ liệu khi bấm nút chính (cha truyền vào)
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function LapPhieuThuHoi({
  request,
  onClose,
  onSubmit,
}: {
  request: ReturnRequest;
  onClose: () => void;
  onSubmit: (date: string, condition: "Tốt" | "Hư hỏng", note: string) => string | null;
}) {
  const today = todayIso(); /* ngày hôm nay theo giờ máy (không dùng giờ UTC) */
  // STATE riêng của hộp thoại (giá trị các ô nhập, thông báo lỗi…).
  // Chỉ tồn tại khi hộp thoại đang mở; đóng rồi mở lại sẽ về giá trị ban đầu.
  const [date, setDate] = useState(today);
  const [condition, setCondition] = useState<"Tốt" | "Hư hỏng">("Tốt");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  // Các thông tin chỉ đọc lấy từ yêu cầu trả (mã yêu cầu, người trả, tài sản, ngày dự kiến trả) – vẽ bằng .map bên dưới
  const readonlyFields = [
    ["Mã yêu cầu trả", request.code],
    ["Người trả", request.creator],
    ["Mã và tên tài sản", `${request.assetCode} — ${request.assetName}`],
    ["Ngày dự kiến trả", request.expectedReturnDate],
    ["Ghi chú của yêu cầu", request.note || "Không có"],
  ];
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form
        className="modal recall-form-modal"
        onMouseDown={(event) => event.stopPropagation()}
        // Bấm "Lập phiếu": kiểm tra ngày thu hồi (bắt buộc, không sau hôm nay) rồi gọi onSubmit
        // (hàm createRecallSlip trong state/useAppState.tsx): tài sản về kho, yêu cầu trả thành Đã hoàn tất.
        onSubmit={(event) => {
          event.preventDefault();
          if (!date || !condition) {
            setError("Vui lòng nhập đầy đủ các thông tin bắt buộc.");
            return;
          }
          if (date > today) {
            setError("Ngày thu hồi thực tế không hợp lệ.");
            return;
          }
          const submitError = onSubmit(date, condition, note.trim());
          if (submitError) setError(submitError);
        }}
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <div>
            <span className="modal-kicker">{request.code}</span>
            <h2>Lập phiếu thu hồi</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        <div className="recall-form-grid">
          {/* Mỗi cặp [nhãn, giá trị] → 1 ô chỉ đọc */}
          {readonlyFields.map(([label, value]) => (
            // Ghi chú của yêu cầu có thể dài nên chiếm trọn 1 hàng
            <label key={label} className={label === "Ghi chú của yêu cầu" ? "wide" : undefined}>
              <span>{label}</span>
              <input value={value} disabled />
            </label>
          ))}
          {/* Ngày thu hồi thực tế (mặc định hôm nay) */}
          <label>
            <span>
              Ngày thu hồi thực tế <i>*</i>
            </span>
            <input
              type="date"
              max={today}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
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
          {/* Ghi chú (không bắt buộc) */}
          <label className="wide">
            <span>Ghi chú thu hồi</span>
            <textarea value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
          {error && <small className="form-error wide">{error}</small>}
        </div>
        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button type="button" className="button secondary" onClick={onClose}>
            Hủy
          </button>
          <button className="button primary" type="submit">
            Lập phiếu thu hồi
          </button>
        </div>
      </form>
    </div>
  );
}
