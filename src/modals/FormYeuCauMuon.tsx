// HỘP THOẠI TẠO YÊU CẦU MƯỢN TÀI SẢN
// Mở từ: Quản lý yêu cầu → Yêu cầu mượn tài sản → "Tạo yêu cầu".
// Chỉ cho chọn tài sản đang Sẵn sàng; kiểm tra ngày nhận/ngày trả hợp lệ.
// Ngày trả không bắt buộc: tick "Sử dụng lâu dài" thì không cần ngày trả.
// Quản lý tài sản (có truyền employees) chọn thêm nhân viên mượn để lập yêu cầu THAY nhân viên.

import { todayIso } from "../data/db";
import { useState } from "react";
import type { Asset, BorrowRequest, Employee } from "../data/types";
import { HopXacNhan } from "../components/HopXacNhan";
import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";
import { formatInputDate } from "../utils/format";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   readyAssets – danh sách tài sản đang Sẵn sàng
//   creator – người đang đăng nhập (người lập yêu cầu)
//   employees – chỉ truyền khi Quản lý tài sản mở form: danh sách nhân viên để chọn người mượn
//   onClose – hàm đóng hộp thoại
//   onSubmit – hàm gửi dữ liệu khi bấm nút chính (cha truyền vào)
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function FormYeuCauMuon({
  readyAssets,
  creator,
  employees,
  onClose,
  onSubmit,
}: {
  readyAssets: Asset[];
  creator: string;
  employees?: Employee[];
  onClose: () => void;
  onSubmit: (request: Omit<BorrowRequest, "code" | "createdDate" | "status">) => string | null;
}) {
  const today = todayIso(); /* ngày hôm nay theo giờ máy (không dùng giờ UTC) */
  // STATE riêng của hộp thoại (giá trị các ô nhập, thông báo lỗi…).
  // Chỉ tồn tại khi hộp thoại đang mở; đóng rồi mở lại sẽ về giá trị ban đầu.
  // assetQuery: chữ đang gõ để tìm tài sản; selected: tài sản đã chọn;
  // reason / receiveDate / returnDate: lý do, ngày nhận, ngày trả; confirmCancel: đang hỏi "Hủy bỏ thay đổi?".
  const [assetQuery, setAssetQuery] = useState("");
  const [selected, setSelected] = useState<Asset | null>(null);
  const [reason, setReason] = useState("");
  const [receiveDate, setReceiveDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  // longTerm: tick "Sử dụng lâu dài" → không có ngày trả (lưu null)
  const [longTerm, setLongTerm] = useState(false);
  // borrower: nhân viên mượn (chỉ quản lý chọn); nhân viên tự tạo thì người mượn là chính mình
  const [borrower, setBorrower] = useState("");
  const onBehalf = !!employees;
  const [error, setError] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  // dirty = người dùng đã nhập gì đó chưa. Nếu đã nhập mà bấm đóng → hỏi xác nhận (requestClose),
  // tránh mất dữ liệu vì bấm nhầm.
  const dirty =
    !!selected || !!assetQuery || !!reason.trim() || !!receiveDate || !!returnDate || !!borrower;
  const requestClose = () => (dirty ? setConfirmCancel(true) : onClose());
  // Gợi ý tài sản: chỉ tài sản Sẵn sàng có mã hoặc tên chứa chữ đang gõ
  const suggestions = readyAssets.filter((asset) =>
    `${asset.code} ${asset.name}`.toLowerCase().includes(assetQuery.toLowerCase()),
  );
  // Xác định lỗi thuộc ô nào để tô đỏ đúng ô đó
  const assetFieldError = error.startsWith("Tài sản");
  const reasonFieldError = error === "Vui lòng nhập lý do mượn tài sản.";
  const receiveFieldError = error === "Ngày dự kiến nhận không hợp lệ.";
  const returnFieldError = error === "Ngày dự kiến trả không hợp lệ.";
  const borrowerFieldError = error === "Vui lòng chọn nhân viên mượn tài sản.";
  const generalError =
    error &&
    !assetFieldError &&
    !reasonFieldError &&
    !receiveFieldError &&
    !returnFieldError &&
    !borrowerFieldError;

  // Chạy khi bấm nút chính: kiểm tra dữ liệu nhập → sai thì hiện lỗi,
  // đúng thì gọi hàm của component cha để lưu.
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    // Các quy tắc kiểm tra lần lượt: đủ thông tin → tài sản hợp lệ & Sẵn sàng → có lý do → ngày nhận ≥ hôm nay → ngày trả > ngày nhận
    if (!selected && !reason.trim() && !receiveDate && !returnDate) {
      setError("Vui lòng nhập đầy đủ các thông tin bắt buộc.");
      return;
    }
    if (onBehalf && !borrower) {
      setError("Vui lòng chọn nhân viên mượn tài sản.");
      return;
    }
    if (!selected) {
      setError("Tài sản không tồn tại hoặc không hợp lệ. Vui lòng chọn tài sản khác.");
      return;
    }
    if (!readyAssets.some((asset) => asset.code === selected.code)) {
      setError("Tài sản hiện không sẵn sàng để cho mượn. Vui lòng chọn tài sản khác.");
      return;
    }
    if (!reason.trim()) {
      setError("Vui lòng nhập lý do mượn tài sản.");
      return;
    }
    if (!receiveDate || receiveDate < today) {
      setError("Ngày dự kiến nhận không hợp lệ.");
      return;
    }
    // Không tick "Sử dụng lâu dài" thì phải có ngày trả sau ngày nhận
    if (!longTerm && (!returnDate || returnDate <= receiveDate)) {
      setError("Ngày dự kiến trả không hợp lệ.");
      return;
    }
    const submitError = onSubmit({
      creator: onBehalf ? borrower : creator,
      createdBy: creator,
      assetCode: selected.code,
      assetName: selected.name,
      reason: reason.trim(),
      receiveDate: formatInputDate(receiveDate),
      returnDate: longTerm ? "" : formatInputDate(returnDate),
    });
    // onSubmit (hàm createBorrowRequest trong state/useAppState.tsx) trả về chuỗi lỗi nếu không lưu được, null nếu thành công
    if (submitError) setError(submitError);
  };

  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={requestClose}>
      <form
        className="modal borrow-form-modal"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={submit}
        noValidate
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <div>
            <span className="modal-kicker">Yêu cầu mới</span>
            <h2>{onBehalf ? "Tạo yêu cầu mượn thay nhân viên" : "Tạo yêu cầu mượn tài sản"}</h2>
          </div>
          <button type="button" className="icon-button" onClick={requestClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        {/* Lỗi chung (không thuộc riêng ô nào) hiện ở đầu form */}
        {generalError && (
          <div className="form-error">
            <BieuTuong name="info" size={17} />
            {error}
          </div>
        )}
        {/* THÂN FORM */}
        <div className="borrow-form-body">
          {/* Ô CHỌN NHÂN VIÊN MƯỢN: chỉ hiện khi Quản lý tài sản lập yêu cầu thay nhân viên */}
          {onBehalf && (
            <label className="form-field-wide">
              <span>
                Nhân viên mượn <i>*</i>
              </span>
              <select
                value={borrower}
                onChange={(event) => {
                  setBorrower(event.target.value);
                  setError("");
                }}
              >
                <option value="">Chọn nhân viên nhận tài sản</option>
                {employees.map((employee) => (
                  <option value={employee.name} key={employee.code}>
                    {employee.code} — {employee.name} · {employee.department}
                  </option>
                ))}
              </select>
              {borrowerFieldError && <small className="field-error">{error}</small>}
            </label>
          )}
          {/* Ô CHỌN TÀI SẢN có gợi ý (combobox): gõ chữ → danh sách gợi ý → bấm để chọn.
              Đã chọn thì hiện thẻ tài sản kèm nút bỏ chọn. */}
          <label className="form-field-wide">
            <span>
              Tài sản cần mượn <i>*</i>
            </span>
            <div className="asset-combobox">
              <BieuTuong name="search" size={17} />
              <input
                value={selected ? `${selected.code} — ${selected.name}` : assetQuery}
                onChange={(event) => {
                  setSelected(null);
                  setAssetQuery(event.target.value);
                  setError("");
                }}
                placeholder="Tìm theo mã hoặc tên tài sản sẵn sàng"
              />
              {selected && (
                <button
                  type="button"
                  onClick={() => {
                    setSelected(null);
                    setAssetQuery("");
                  }}
                >
                  <BieuTuong name="close" size={15} />
                </button>
              )}
            </div>
            {/* Danh sách gợi ý: chỉ hiện khi đang gõ và chưa chọn tài sản; không có kết quả thì báo "Không tìm thấy" */}
            {!selected && assetQuery && (
              <div className="asset-suggestions">
                {suggestions.length ? (
                  suggestions.map((asset) => (
                    <button
                      type="button"
                      key={asset.code}
                      onClick={() => {
                        setSelected(asset);
                        setAssetQuery("");
                        setError("");
                      }}
                    >
                      <span>
                        <b>{asset.name}</b>
                        <small>
                          {asset.code} · {asset.type}
                        </small>
                      </span>
                      <NhanTrangThai value={asset.status} />
                    </button>
                  ))
                ) : (
                  <p>Không có tài sản Sẵn sàng phù hợp.</p>
                )}
              </div>
            )}
            {assetFieldError && <small className="field-error">{error}</small>}
          </label>
          {/* Ô LÝ DO MƯỢN (textarea = ô nhập nhiều dòng) */}
          <label className="form-field-wide">
            <span>
              Lý do mượn <i>*</i>
            </span>
            <textarea
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setError("");
              }}
              placeholder="Nhập mục đích sử dụng tài sản..."
            />
            {reasonFieldError && <small className="field-error">{error}</small>}
          </label>
          {/* HAI Ô NGÀY: dự kiến nhận và dự kiến trả (min = ngày nhỏ nhất được chọn) */}
          <div className="borrow-date-grid">
            <label>
              <span>
                Ngày dự kiến nhận <i>*</i>
              </span>
              <input
                type="date"
                min={today}
                value={receiveDate}
                onChange={(event) => {
                  setReceiveDate(event.target.value);
                  setError("");
                }}
              />
              {receiveFieldError && <small className="field-error">{error}</small>}
            </label>
            <label>
              <span>Ngày dự kiến trả {!longTerm && <i>*</i>}</span>
              <input
                type="date"
                min={receiveDate || today}
                value={longTerm ? "" : returnDate}
                disabled={longTerm}
                onChange={(event) => {
                  setReturnDate(event.target.value);
                  setError("");
                }}
              />
              {returnFieldError && <small className="field-error">{error}</small>}
            </label>
          </div>
          {/* Tick "Sử dụng lâu dài": tài sản giao lâu dài, không có ngày trả; khi cần trả thì tạo yêu cầu trả */}
          <label className="long-term-option">
            <input
              type="checkbox"
              checked={longTerm}
              onChange={(event) => {
                setLongTerm(event.target.checked);
                setError("");
              }}
            />
            Sử dụng lâu dài (không đăng ký ngày trả)
          </label>
        </div>
        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button type="button" className="button secondary" onClick={requestClose}>
            Hủy
          </button>
          <button className="button primary" type="submit">
            <BieuTuong name="check" size={16} />
            Gửi yêu cầu
          </button>
        </div>
        {/* Hộp "Hủy bỏ thay đổi?" hiện khi bấm đóng lúc form đang có dữ liệu (components/HopXacNhan.tsx) */}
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
