// BẢNG BÊN PHẢI: TÀI SẢN ĐANG GIAO CHO 1 NHÂN VIÊN
// Mở từ: Nhân viên → nút "Xem tài sản".

import type { Asset, Employee } from "../data/types";
import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   employee – nhân viên đang xem
//   assets – danh sách tài sản
//   onClose – hàm đóng hộp thoại
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function TaiSanCuaNhanVien({
  employee,
  assets,
  onClose,
}: {
  employee: Employee;
  assets: Asset[];
  onClose: () => void;
}) {
  const assignedAssets = assets.filter((asset) => asset.user === employee.name);
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop panel-backdrop" onMouseDown={onClose}>
      <section className="employee-panel" onMouseDown={(event) => event.stopPropagation()}>
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <div>
            <span className="modal-kicker">{employee.code}</span>
            <h2>Tài sản đang được giao</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Đóng">
            <BieuTuong name="close" />
          </button>
        </div>
        <div className="employee-summary">
          <span>
            {employee.name
              .split(" ")
              .slice(-2)
              .map((part) => part[0])
              .join("")}
          </span>
          <div>
            <h3>{employee.name}</h3>
            <p>{employee.code}</p>
            <small>{employee.department}</small>
          </div>
          <b>{assignedAssets.length} tài sản</b>
        </div>
        <div className="panel-table">
          {assignedAssets.length ? (
            <table>
              <thead>
                <tr>
                  <th>Mã TS</th>
                  <th>Tên tài sản</th>
                  <th>Ngày bàn giao</th>
                  <th>Tình trạng</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {assignedAssets.map((asset) => (
                  <tr key={asset.code}>
                    <td>
                      <b>{asset.code}</b>
                    </td>
                    <td>{asset.name}</td>
                    <td>{asset.date}</td>
                    <td>
                      <NhanTrangThai value={asset.condition} />
                    </td>
                    <td>
                      <NhanTrangThai value={asset.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state compact">
              <BieuTuong name="box" size={26} />
              <b>Nhân viên chưa được giao tài sản.</b>
            </div>
          )}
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
