// CHI TIẾT TÀI SẢN (giao diện nhân viên)
// Mở khi nhân viên bấm "Xem" một tài sản trong danh sách.

import type { Asset } from "../data/types";
import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   asset – tài sản đang thao tác
//   onClose – hàm đóng hộp thoại
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function ChiTietTaiSanNhanVien({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const fields = [
    ["Mã tài sản", asset.code],
    ["Tên tài sản", asset.name],
    ["Loại", asset.type],
    ["Nhóm", asset.group],
    ["Ngày ghi nhận", asset.date],
    ["Vị trí lưu giữ", asset.location],
  ];
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal asset-readonly-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <h2>Chi tiết tài sản</h2>
          <button className="icon-button" onClick={onClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        <div className="history-detail-grid">
          {fields.map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <b>{value}</b>
            </div>
          ))}
          <div>
            <span>Tình trạng</span>
            <NhanTrangThai value={asset.condition} />
          </div>
          <div>
            <span>Trạng thái</span>
            <NhanTrangThai value={asset.status} />
          </div>
        </div>
        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </section>
    </div>
  );
}
