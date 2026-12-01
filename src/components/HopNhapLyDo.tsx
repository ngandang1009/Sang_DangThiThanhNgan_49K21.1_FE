// HỘP THOẠI NHẬP LÝ DO (dùng chung)
// Dùng cho: từ chối yêu cầu mượn, không xác nhận phiếu bàn giao.
// Nhận tiêu đề, nhãn, thông báo lỗi khi bỏ trống và hàm onSubmit(lyDo).

import { useState } from "react";
import { BieuTuong } from "./BieuTuong";

// HỘP NHẬP LÝ DO dùng chung (từ chối yêu cầu mượn, không xác nhận phiếu bàn giao).
// Props: title, label (tên ô nhập), submitLabel (chữ nút gửi), emptyMessage (lỗi khi bỏ trống),
// onClose, onSubmit(lyDo) – nhận lý do đã nhập.
export function HopNhapLyDo({
  title,
  label,
  submitLabel,
  emptyMessage,
  onClose,
  onSubmit,
}: {
  title: string;
  label: string;
  submitLabel: string;
  emptyMessage?: string;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) {
  // reason: nội dung đang nhập; error: thông báo lỗi khi bỏ trống
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  return (
    <div className="modal-backdrop nested-modal" onMouseDown={onClose}>
      <form
        className="modal reason-modal"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          // Gửi form: chặn tải lại trang, bỏ trống thì báo lỗi, có nội dung thì gọi onSubmit(lý do đã cắt khoảng trắng thừa)
          event.preventDefault();
          if (!reason.trim()) {
            setError(emptyMessage || `Vui lòng nhập ${label.toLowerCase()}.`);
            return;
          }
          onSubmit(reason.trim());
        }}
      >
        <div className="modal-header">
          <h2>{title}</h2>
          <button type="button" className="icon-button" onClick={onClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        <div className="reason-body">
          <label>
            <span>
              {label} <i>*</i>
            </span>
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              autoFocus
            />
          </label>
          {error && <small>{error}</small>}
        </div>
        <div className="modal-footer">
          <button type="button" className="button secondary" onClick={onClose}>
            Hủy
          </button>
          <button className="button danger" type="submit">
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
