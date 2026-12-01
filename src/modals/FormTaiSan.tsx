// HỘP THOẠI THÊM / SỬA TÀI SẢN
// Mở từ: Quản lý tài sản → nút "Thêm tài sản" hoặc "Sửa".
// Kiểm tra dữ liệu nhập (bắt buộc, giá >= 0, ngày không quá hôm nay) rồi gọi onSave(...).

import { useState } from "react";
import { formatMoney, todayIso } from "../data/db";
import type { Asset } from "../data/types";
import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";
import { HopXacNhan } from "../components/HopXacNhan";
import { formatInputDate, toInputDate } from "../utils/format";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   mode – "add" = thêm mới, "edit" = sửa
//   asset – tài sản đang thao tác
//   onClose – hàm đóng hộp thoại
//   onSave – hàm lưu dữ liệu (cha truyền vào)
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
// Loại tài sản → nhóm tài sản (giống danh mục LOAITAISAN.MaNhom trong database)
const NHOM_THEO_LOAI: Record<string, string> = {
  "Máy tính xách tay": "Thiết bị CNTT",
  "Màn hình": "Thiết bị CNTT",
  "Phụ kiện": "Thiết bị CNTT",
  "Điện thoại": "Thiết bị di động",
  "Máy tính bảng": "Thiết bị di động",
  "Máy in": "Thiết bị văn phòng",
  "Máy chiếu": "Thiết bị văn phòng",
};

export function FormTaiSan({
  mode,
  asset,
  onClose,
  onSave,
}: {
  mode: "edit" | "add";
  asset?: Asset;
  onClose: () => void;
  onSave: (
    message: string,
    values: Pick<Asset, "name" | "type" | "group" | "date" | "price" | "condition" | "location">,
  ) => void;
}) {
  const today = todayIso(); /* ngày hôm nay theo giờ máy (không dùng giờ UTC) */
  // STATE riêng của hộp thoại (giá trị các ô nhập, thông báo lỗi…).
  // Chỉ tồn tại khi hộp thoại đang mở; đóng rồi mở lại sẽ về giá trị ban đầu.
  // Mỗi ô nhập 1 biến state. asset?.name: nếu đang SỬA thì lấy giá trị cũ của tài sản,
  // nếu THÊM MỚI (asset không có) thì dùng chuỗi rỗng "". Dấu ?. tránh lỗi khi asset chưa có.
  const [name, setName] = useState(asset?.name || "");
  const [assetType, setAssetType] = useState(asset?.type || "");
  // Nhóm tài sản không chọn tay: tự lấy theo loại (bảng LOAITAISAN, mỗi loại thuộc 1 nhóm)
  const group = NHOM_THEO_LOAI[assetType] || "";
  const [date, setDate] = useState(toInputDate(asset?.date));
  const [price, setPrice] = useState(asset?.price.replace(/[^\d]/g, "") || "");
  const [condition, setCondition] = useState<"Tốt" | "Hư hỏng">(asset?.condition || "Tốt");
  const [location, setLocation] = useState(asset?.location || "");
  const [error, setError] = useState("");
  // Hủy khi đã nhập/sửa dữ liệu → hỏi "Hủy thao tác?" trước khi đóng
  const [confirmCancel, setConfirmCancel] = useState(false);
  const dirty =
    name !== (asset?.name || "") ||
    assetType !== (asset?.type || "") ||
    date !== toInputDate(asset?.date) ||
    price !== (asset?.price.replace(/[^\d]/g, "") || "") ||
    condition !== (asset?.condition || "Tốt") ||
    location !== (asset?.location || "");
  const requestClose = () => (dirty ? setConfirmCancel(true) : onClose());

  // Chạy khi bấm nút chính: kiểm tra dữ liệu nhập → sai thì hiện lỗi,
  // đúng thì gọi hàm của component cha để lưu.
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    // Quy tắc 1: không được bỏ trống ô bắt buộc
    if (!name || !assetType || !group || !date || !price || !location) {
      setError("Vui lòng nhập đầy đủ các thông tin bắt buộc.");
      return;
    }
    // Quy tắc 2: nguyên giá phải là số không âm
    if (Number(price) < 0 || Number.isNaN(Number(price))) {
      setError("Nguyên giá không hợp lệ.");
      return;
    }
    // Quy tắc 3: ngày ghi nhận không được sau hôm nay (so sánh chuỗi yyyy-mm-dd)
    if (date > today) {
      setError("Ngày ghi nhận không được lớn hơn ngày hiện tại.");
      return;
    }
    // Hợp lệ → gọi onSave(thông báo, dữ liệu). Hàm onSave nằm trong layout/CacHopThoai.tsx:
    // thêm mới thì tạo mã TS kế tiếp, sửa thì cập nhật dòng TAISAN trong database.
    onSave(mode === "add" ? "Thêm tài sản thành công." : "Cập nhật tài sản thành công.", {
      name: name.trim(),
      type: assetType,
      group,
      date: formatInputDate(date),
      price: formatMoney(Number(price)),
      condition,
      location: location.trim(),
    });
  };

  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={requestClose}>
      <form
        className="modal form-modal"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={submit}
        noValidate
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <div>
            <span className="modal-kicker">{mode === "add" ? "TÀI SẢN MỚI" : asset?.code}</span>
            <h2>{mode === "add" ? "Thêm tài sản" : "Cập nhật thông tin tài sản"}</h2>
          </div>
          <button type="button" className="icon-button" onClick={requestClose} aria-label="Đóng">
            <BieuTuong name="close" />
          </button>
        </div>
        {/* Dòng báo lỗi: chỉ hiện khi biến error có nội dung */}
        {error && (
          <div className="form-error">
            <BieuTuong name="info" size={17} />
            {error}
          </div>
        )}
        {/* LƯỚI CÁC Ô NHẬP (2 cột) */}
        <div className="form-grid">
          {/* Mã tài sản: chỉ đọc (disabled). Thêm mới thì hệ thống tự tạo mã khi lưu. */}
          {/* Tên tài sản: value={name} + onChange → setName */}
          {/* Loại tài sản: ô chọn <select>; mỗi <option> là một loại. Thêm loại mới: thêm <option> ở đây */}
          {/* Nhóm tài sản */}
          {/* Ngày ghi nhận: ô chọn ngày, giá trị dạng yyyy-mm-dd */}
          <label>
            <span>Mã tài sản</span>
            <input value={mode === "add" ? "Tự động tạo khi lưu" : asset?.code} disabled />
          </label>
          <label>
            <span>
              Tên tài sản <i>*</i>
            </span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nhập tên tài sản"
            />
          </label>
          <label>
            <span>
              Loại tài sản <i>*</i>
            </span>
            <select value={assetType} onChange={(event) => setAssetType(event.target.value)}>
              <option value="">Chọn loại tài sản</option>
              <option>Máy tính xách tay</option>
              <option>Màn hình</option>
              <option>Điện thoại</option>
              <option>Máy in</option>
              <option>Phụ kiện</option>
              <option>Máy tính bảng</option>
              <option>Máy chiếu</option>
            </select>
          </label>
          <label>
            <span>
              Nhóm tài sản <i>*</i>
            </span>
            {/* Chỉ đọc: hệ thống tự hiển thị nhóm theo loại đã chọn */}
            <input value={group} readOnly placeholder="Tự hiển thị theo loại tài sản" />
          </label>
          <label>
            <span>
              Ngày ghi nhận <i>*</i>
            </span>
            <input
              type="date"
              max={today}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
            {/* Báo lỗi ngay dưới ô khi chọn ngày trong tương lai */}
            {date > today && (
              <small className="field-error">Ngày ghi nhận không được lớn hơn ngày hiện tại.</small>
            )}
          </label>
          {/* Nguyên giá (VNĐ): ô nhập số */}
          <label>
            <span>
              Nguyên giá <i>*</i>
            </span>
            <div className="price-input">
              <input
                type="number"
                min="0"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder="0"
              />
              <b>VNĐ</b>
            </div>
            {price && Number(price) < 0 && (
              <small className="field-error">Nguyên giá không hợp lệ.</small>
            )}
          </label>
          {/* Tình trạng: THÊM MỚI thì chọn Tốt / Hư hỏng (nút radio);
              SỬA thì chỉ xem – tình trạng chỉ đổi qua quy trình thu hồi / báo hỏng / bảo trì. */}
          {mode === "add" ? (
            <label>
              <span>
                Tình trạng <i>*</i>
              </span>
              <div className="radio-row">
                {(["Tốt", "Hư hỏng"] as const).map((item) => (
                  <label key={item}>
                    <input
                      type="radio"
                      name="condition"
                      checked={condition === item}
                      onChange={() => setCondition(item)}
                    />
                    {item}
                  </label>
                ))}
              </div>
            </label>
          ) : (
            <div className="readonly-field">
              <span>Tình trạng</span>
              <NhanTrangThai value={asset?.condition || "Tốt"} />
            </div>
          )}
          {/* Vị trí lưu giữ (ví dụ: Kho thiết bị, Tầng 4 · Khu A) */}
          <label>
            <span>
              Vị trí lưu giữ <i>*</i>
            </span>
            <input
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="Nhập vị trí lưu giữ"
            />
          </label>
          {mode === "edit" && (
            <div className="readonly-field">
              <span>Trạng thái</span>
              <NhanTrangThai value={asset?.status || "Sẵn sàng"} />
            </div>
          )}
        </div>
        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button type="button" className="button secondary" onClick={requestClose}>
            Hủy
          </button>
          <button className="button primary" type="submit">
            <BieuTuong name="check" size={16} />
            Lưu tài sản
          </button>
        </div>
        {/* Hỏi "Hủy thao tác?" khi đóng lúc form đang có dữ liệu chưa lưu */}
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
