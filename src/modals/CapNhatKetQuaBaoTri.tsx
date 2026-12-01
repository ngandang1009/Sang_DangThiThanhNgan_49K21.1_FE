// HỘP THOẠI CẬP NHẬT KẾT QUẢ BẢO TRÌ
// Mỗi lần lưu thêm 1 dòng vào bảng KETQUABAOTRI.

import { useState } from "react";
import type { DamageReport } from "../data/types";
import { HopXacNhan } from "../components/HopXacNhan";
import { BieuTuong } from "../components/BieuTuong";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   report – yêu cầu báo hỏng đang xem / xử lý
//   onClose – hàm đóng hộp thoại
//   onSubmit – hàm gửi dữ liệu khi bấm nút chính (cha truyền vào)
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function CapNhatKetQuaBaoTri({
  report,
  onClose,
  onSubmit,
}: {
  report: DamageReport;
  onClose: () => void;
  onSubmit: (
    content: string,
    result: "Hoàn tất" | "Chưa hoàn tất" | "Không sửa được",
    note: string,
  ) => string | null;
}) {
  // STATE riêng của hộp thoại (giá trị các ô nhập, thông báo lỗi…).
  // Chỉ tồn tại khi hộp thoại đang mở; đóng rồi mở lại sẽ về giá trị ban đầu.
  const [content, setContent] = useState("");
  const [result, setResult] = useState<"Hoàn tất" | "Chưa hoàn tất" | "Không sửa được" | "">("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const dirty = !!content.trim() || !!result || !!note.trim();
  const requestClose = () => (dirty ? setConfirmCancel(true) : onClose());
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={requestClose}>
      <form
        className="modal maintenance-update-modal"
        onMouseDown={(event) => event.stopPropagation()}
        // Bấm "Lưu": bắt buộc nhập nội dung xử lý và chọn kết quả, rồi gọi onSubmit
        // (hàm saveMaintenanceUpdate) → thêm 1 dòng KETQUABAOTRI. Chọn "Hoàn tất" thì yêu cầu kết thúc, tài sản về Tốt;
        // chọn "Không sửa được" thì yêu cầu kết thúc, tài sản chuyển Ngừng sử dụng.
        onSubmit={(event) => {
          event.preventDefault();
          if (!content.trim()) {
            setError("Vui lòng nhập kết quả bảo trì.");
            return;
          }
          if (!result) {
            setError("Vui lòng chọn kết quả bảo trì.");
            return;
          }
          const submitError = onSubmit(content.trim(), result, note.trim());
          if (submitError) setError(submitError);
        }}
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <div>
            <span className="modal-kicker">{report.code}</span>
            <h2>Cập nhật kết quả bảo trì</h2>
          </div>
          <button type="button" className="icon-button" onClick={requestClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        <div className="maintenance-summary">
          <span>
            Mã yêu cầu <b>{report.code}</b>
          </span>
          <span>
            Tài sản{" "}
            <b>
              {report.assetCode} — {report.assetName}
            </b>
          </span>
          <span>
            Người sử dụng hiện tại <b>{report.currentUser || "Chưa giao"}</b>
          </span>
          <span>
            Mô tả hư hỏng <b>{report.description}</b>
          </span>
        </div>
        <div className="maintenance-update-body">
          {/* Ô NỘI DUNG XỬ LÝ (đã làm gì để sửa) */}
          {/* Ô GHI CHÚ (không bắt buộc) */}
          <label>
            <span>
              Nội dung kết quả xử lý <i>*</i>
            </span>
            <textarea
              value={content}
              onChange={(event) => {
                setContent(event.target.value);
                setError("");
              }}
            />
          </label>
          <div className="condition-picker">
            <span>
              Kết quả bảo trì <i>*</i>
            </span>
            <div>
              {(["Hoàn tất", "Chưa hoàn tất", "Không sửa được"] as const).map((item) => (
                <label key={item}>
                  <input
                    type="radio"
                    checked={result === item}
                    onChange={() => {
                      setResult(item);
                      setError("");
                    }}
                  />
                  {item}
                </label>
              ))}
            </div>
          </div>
          <label>
            <span>Ghi chú</span>
            <textarea value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
          {error && <small className="form-error">{error}</small>}
        </div>
        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button type="button" className="button secondary" onClick={requestClose}>
            Hủy
          </button>
          <button className="button primary" type="submit">
            Lưu kết quả bảo trì
          </button>
        </div>
        {/* Hỏi "Hủy bỏ thay đổi?" khi đóng lúc đang nhập dở */}
        {confirmCancel && (
          <HopXacNhan
            title="Hủy thao tác?"
            message="Bạn có chắc chắn muốn hủy thao tác? Thông tin chưa lưu sẽ bị mất."
            confirmLabel="Xác nhận hủy"
            onClose={() => setConfirmCancel(false)}
            onConfirm={onClose}
          />
        )}
      </form>
    </div>
  );
}
