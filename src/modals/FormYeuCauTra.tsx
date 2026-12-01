// HỘP THOẠI TẠO YÊU CẦU TRẢ TÀI SẢN
// Mở từ: Quản lý yêu cầu → Yêu cầu trả tài sản → "Tạo yêu cầu trả".
// Nhân viên: chỉ liệt kê tài sản mình đang sử dụng.
// Quản lý tài sản (onBehalf): liệt kê tài sản đang giao cho nhân viên để lập yêu cầu trả THAY
// (nhân viên nghỉ việc, chuyển bộ phận…); bắt buộc chọn lý do trả thay.

import { todayIso } from "../data/db";
import { useState } from "react";
import type { Asset } from "../data/types";
import { HopXacNhan } from "../components/HopXacNhan";
import { BieuTuong } from "../components/BieuTuong";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   availableAssets – danh sách tài sản được phép chọn
//   onBehalf – true khi Quản lý tài sản mở form (lập yêu cầu trả thay nhân viên)
//   onClose – hàm đóng hộp thoại
//   onSubmit – hàm gửi dữ liệu khi bấm nút chính (cha truyền vào)
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function FormYeuCauTra({
  availableAssets,
  onBehalf = false,
  onClose,
  onSubmit,
}: {
  availableAssets: Asset[];
  onBehalf?: boolean;
  onClose: () => void;
  onSubmit: (assetCode: string, expectedDate: string, note: string) => string | null;
}) {
  const today = todayIso(); /* ngày hôm nay theo giờ máy (không dùng giờ UTC) */
  // STATE riêng của hộp thoại (giá trị các ô nhập, thông báo lỗi…).
  // Chỉ tồn tại khi hộp thoại đang mở; đóng rồi mở lại sẽ về giá trị ban đầu.
  const [assetCode, setAssetCode] = useState("");
  // assetQuery: chữ đang gõ để tìm tài sản; listOpen: đang mở danh sách gợi ý
  const [assetQuery, setAssetQuery] = useState("");
  const [listOpen, setListOpen] = useState(false);
  const [expectedDate, setExpectedDate] = useState("");
  const [note, setNote] = useState("");
  // behalfReason: lý do quản lý trả thay (chỉ dùng khi onBehalf)
  const [behalfReason, setBehalfReason] = useState("");
  const [error, setError] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const selected = availableAssets.find((asset) => asset.code === assetCode) || null;
  // Lọc gợi ý theo mã, tên tài sản và (khi trả thay) tên nhân viên đang sử dụng
  const suggestions = availableAssets.filter((asset) =>
    `${asset.code} ${asset.name} ${onBehalf ? asset.user : ""}`
      .toLowerCase()
      .includes(assetQuery.trim().toLowerCase()),
  );
  const dirty = !!assetCode || !!assetQuery || !!expectedDate || !!note.trim() || !!behalfReason;
  const requestClose = () => (dirty ? setConfirmCancel(true) : onClose());
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={requestClose}>
      <form
        className="modal return-form-modal"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          if (!availableAssets.length) {
            setError("Không tìm thấy tài sản cần trả. Vui lòng tải lại danh sách.");
            return;
          }
          if (!assetCode && !expectedDate) {
            setError("Vui lòng nhập đầy đủ các thông tin bắt buộc.");
            return;
          }
          if (!assetCode) {
            setError("Vui lòng chọn tài sản cần trả.");
            return;
          }
          if (!expectedDate || expectedDate < today) {
            setError("Ngày dự kiến trả không hợp lệ. Vui lòng kiểm tra lại.");
            return;
          }
          if (onBehalf && (!behalfReason || (behalfReason === "Khác" && !note.trim()))) {
            setError("Vui lòng chọn lý do trả thay (chọn Khác thì nhập ghi chú).");
            return;
          }
          // Trả thay: ghi lý do vào đầu ghi chú, ví dụ "Nhân viên nghỉ việc: ..."
          const fullNote = onBehalf
            ? [behalfReason === "Khác" ? "" : behalfReason, note.trim()].filter(Boolean).join(": ")
            : note.trim();
          const submitError = onSubmit(assetCode, expectedDate, fullNote);
          if (submitError) setError(submitError);
        }}
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <h2>{onBehalf ? "Tạo yêu cầu trả thay nhân viên" : "Tạo yêu cầu trả tài sản"}</h2>
          <button type="button" className="icon-button" onClick={requestClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        <div className="return-form-body">
          <label>
            <span>
              Tài sản cần trả <i>*</i>
            </span>
            {/* Ô CHỌN TÀI SẢN CÓ TÌM KIẾM: gõ mã/tên tài sản (trả thay: cả tên nhân viên) để lọc danh sách */}
            <div className="asset-combobox">
              <BieuTuong name="search" size={17} />
              <input
                value={selected ? `${selected.code} — ${selected.name}` : assetQuery}
                onChange={(event) => {
                  setAssetCode("");
                  setAssetQuery(event.target.value);
                  setListOpen(true);
                }}
                onFocus={() => setListOpen(true)}
                onBlur={() => window.setTimeout(() => setListOpen(false), 150)}
                placeholder={
                  onBehalf
                    ? "Tìm theo mã, tên tài sản hoặc tên nhân viên"
                    : "Tìm theo mã hoặc tên tài sản đang được giao cho tôi"
                }
              />
              {(selected || assetQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setAssetCode("");
                    setAssetQuery("");
                  }}
                >
                  <BieuTuong name="close" size={15} />
                </button>
              )}
            </div>
            {!selected && listOpen && (
              <div className="asset-suggestions return-suggestions">
                {suggestions.length ? (
                  suggestions.map((asset) => (
                    <button
                      type="button"
                      key={asset.code}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setAssetCode(asset.code);
                        setAssetQuery("");
                        setListOpen(false);
                        (document.activeElement as HTMLElement | null)?.blur();
                      }}
                    >
                      <span>
                        <b>{asset.name}</b>
                        <small>{asset.code}</small>
                      </span>
                      {onBehalf && <small>{asset.user}</small>}
                    </button>
                  ))
                ) : (
                  <p>
                    {availableAssets.length
                      ? "Không tìm thấy tài sản. Vui lòng kiểm tra lại thông tin tìm kiếm."
                      : "Không có tài sản phù hợp để tạo yêu cầu trả."}
                  </p>
                )}
              </div>
            )}
          </label>
          {/* Lý do trả thay: chỉ hiện với Quản lý tài sản */}
          {onBehalf && (
            <label>
              <span>
                Lý do trả thay <i>*</i>
              </span>
              <select
                value={behalfReason}
                onChange={(event) => setBehalfReason(event.target.value)}
              >
                <option value="">Chọn lý do</option>
                {["Nhân viên nghỉ việc", "Nhân viên chuyển bộ phận", "Khác"].map((item) => (
                  <option value={item} key={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            <span>
              Ngày dự kiến trả <i>*</i>
            </span>
            <input
              type="date"
              min={today}
              value={expectedDate}
              onChange={(event) => setExpectedDate(event.target.value)}
            />
          </label>
          <label>
            <span>Ghi chú</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Nhập ghi chú nếu có"
            />
          </label>
          {error && <small className="form-error">{error}</small>}
          {!availableAssets.length && (
            <div className="info-note">
              <BieuTuong name="info" size={17} />
              <p>Không có tài sản phù hợp để tạo yêu cầu trả.</p>
            </div>
          )}
        </div>
        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button type="button" className="button secondary" onClick={requestClose}>
            Hủy
          </button>
          <button className="button primary" type="submit">
            Gửi yêu cầu
          </button>
        </div>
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
