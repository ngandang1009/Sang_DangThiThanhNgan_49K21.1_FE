// HỘP THOẠI TẠO YÊU CẦU BÁO HỎNG
// Mở từ: Báo hỏng & bảo trì → "Tạo yêu cầu", hoặc từ chi tiết tài sản.
// Có mô tả hư hỏng và đính kèm ảnh minh chứng (lưu vào bảng HINHANHMINHCHUNG).

import { useState } from "react";
import type { Asset } from "../data/types";
import { HopXacNhan } from "../components/HopXacNhan";
import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   availableAssets – danh sách tài sản được phép chọn
//   initialAsset – tài sản được chọn sẵn khi mở
//   onClose – hàm đóng hộp thoại
//   onSubmit – hàm gửi dữ liệu khi bấm nút chính (cha truyền vào)
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function FormBaoHong({
  availableAssets,
  initialAsset,
  onClose,
  onSubmit,
}: {
  availableAssets: Asset[];
  initialAsset?: Asset | null;
  onClose: () => void;
  onSubmit: (asset: Asset, description: string, images: string[]) => string | null;
}) {
  // STATE riêng của hộp thoại (giá trị các ô nhập, thông báo lỗi…).
  // Chỉ tồn tại khi hộp thoại đang mở; đóng rồi mở lại sẽ về giá trị ban đầu.
  // selected: tài sản bị hỏng (có thể được chọn sẵn qua prop initialAsset);
  // description: mô tả hư hỏng; images: danh sách ảnh dạng chuỗi data URL;
  // assetError / descriptionError / formError: lỗi của từng ô và lỗi chung.
  const [assetQuery, setAssetQuery] = useState("");
  const [selected, setSelected] = useState<Asset | null>(initialAsset || null);
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [assetError, setAssetError] = useState("");
  const [descriptionError, setDescriptionError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  // Tài sản chọn sẵn (initialAsset) không tính là "đã nhập", nên bấm Hủy đóng ngay, không hỏi lại
  const dirty =
    (!!selected && selected.code !== initialAsset?.code) ||
    !!assetQuery ||
    !!description.trim() ||
    !!images.length;
  const suggestions = availableAssets.filter((asset) =>
    `${asset.code} ${asset.name}`.toLowerCase().includes(assetQuery.trim().toLowerCase()),
  );
  const requestClose = () => (dirty ? setConfirmCancel(true) : onClose());
  // THÊM ẢNH MINH CHỨNG: chỉ nhận JPG/PNG, tối đa 15 MB mỗi ảnh.
  // FileReader đọc ảnh thành chuỗi "data:image/...;base64,..." để xem trước và lưu vào bảng HINHANHMINHCHUNG (cột DuongDan).
  const addFiles = (files: FileList | File[]) => {
    Array.from(files)
      .filter((file) => {
        if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 15 * 1024 * 1024) {
          setFormError("Chỉ chấp nhận ảnh JPG, PNG, tối đa 15 MB mỗi ảnh.");
          return false;
        }
        return true;
      })
      .forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => setImages((items) => [...items, String(reader.result)]);
        reader.readAsDataURL(file);
      });
  };
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={requestClose}>
      <form
        className="modal damage-form-modal"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          setAssetError("");
          setDescriptionError("");
          setFormError("");
          if (!selected && !description.trim()) {
            setFormError("Vui lòng nhập đầy đủ các thông tin bắt buộc.");
            return;
          }
          if (!selected) {
            setAssetError("Vui lòng chọn tài sản cần báo hỏng.");
            return;
          }
          if (!description.trim()) {
            setDescriptionError("Vui lòng mô tả tình trạng hư hỏng của tài sản.");
            return;
          }
          const submitError = onSubmit(selected, description.trim(), images);
          if (submitError) setFormError(submitError);
        }}
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <h2>Tạo yêu cầu báo hỏng</h2>
          <button type="button" className="icon-button" onClick={requestClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        {/* THÂN FORM */}
        <div className="damage-form-body">
          {/* Ô CHỌN TÀI SẢN có gợi ý (chỉ tài sản Sẵn sàng / Đang sử dụng / Chờ bảo trì và chưa có yêu cầu báo hỏng đang mở) */}
          <label className="damage-asset-field">
            <span>
              Tài sản <i>*</i>
            </span>
            <div className="asset-combobox">
              <BieuTuong name="search" size={17} />
              <input
                value={selected ? `${selected.code} — ${selected.name}` : assetQuery}
                onChange={(event) => {
                  setSelected(null);
                  setAssetQuery(event.target.value);
                  setAssetError("");
                }}
                placeholder="Tìm theo mã hoặc tên tài sản"
              />
              {(selected || assetQuery) && (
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
            {!selected && assetQuery && (
              <div className="asset-suggestions damage-suggestions">
                {suggestions.length ? (
                  suggestions.map((asset) => (
                    <button
                      type="button"
                      key={asset.code}
                      onClick={() => {
                        setSelected(asset);
                        setAssetQuery("");
                        setAssetError("");
                      }}
                    >
                      <span>
                        <b>{asset.name}</b>
                        <small>{asset.code}</small>
                      </span>
                      <NhanTrangThai value={asset.status} />
                    </button>
                  ))
                ) : (
                  <p>Không tìm thấy tài sản. Vui lòng kiểm tra lại thông tin tìm kiếm.</p>
                )}
              </div>
            )}
            {assetError && <small className="field-error">{assetError}</small>}
          </label>
          {/* Thẻ tóm tắt tài sản đã chọn: tên, mã, người đang sử dụng */}
          {selected && (
            <div className="damage-asset-summary">
              <span>
                Mã tài sản <b>{selected.code}</b>
              </span>
              <span>
                Tên tài sản <b>{selected.name}</b>
              </span>
              <span>
                Trạng thái hiện tại <NhanTrangThai value={selected.status} />
              </span>
              <span>
                Người sử dụng hiện tại
                <b>{selected.user === "Chưa cấp phát" ? "Chưa giao" : selected.user}</b>
              </span>
            </div>
          )}
          {/* Ô MÔ TẢ HƯ HỎNG (bắt buộc) */}
          <label>
            <span>
              Mô tả tình trạng hư hỏng <i>*</i>
            </span>
            <textarea
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setDescriptionError("");
              }}
              placeholder="Mô tả chi tiết dấu hiệu và tình trạng hư hỏng"
            />
            {descriptionError && <small className="field-error">{descriptionError}</small>}
          </label>
          {/* KHU VỰC TẢI ẢNH: bấm để chọn tệp hoặc kéo thả ảnh vào (onDrop).
              Ảnh đã chọn hiện thành lưới ảnh nhỏ, mỗi ảnh có nút xóa. */}
          <div className="damage-upload-field">
            <span>Hình ảnh minh chứng</span>
            <label
              className="damage-dropzone"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                addFiles(event.dataTransfer.files);
              }}
            >
              <BieuTuong name="plus" size={20} />
              <b>Kéo thả hoặc chọn ảnh</b>
              <small>JPG, PNG, tối đa 15 MB mỗi ảnh</small>
              <input
                type="file"
                accept="image/jpeg,image/png"
                multiple
                onChange={(event) => event.target.files && addFiles(event.target.files)}
              />
            </label>
            {!!images.length && (
              <div className="damage-thumbnail-grid">
                {images.map((image, index) => (
                  <div key={`${image.slice(0, 25)}-${index}`}>
                    <img src={image} alt={`Ảnh minh chứng ${index + 1}`} />
                    <button
                      type="button"
                      onClick={() =>
                        setImages((items) => items.filter((_, itemIndex) => itemIndex !== index))
                      }
                      aria-label="Xóa ảnh"
                    >
                      <BieuTuong name="close" size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          {formError && <small className="form-error">{formError}</small>}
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
        {/* Hỏi "Hủy bỏ thay đổi?" khi đóng lúc form đang có dữ liệu */}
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
