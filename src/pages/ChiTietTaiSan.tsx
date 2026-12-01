// MÀN HÌNH CHI TIẾT TÀI SẢN
// Mở từ: Quản lý tài sản → bấm "Xem" một tài sản (chỉ Quản lý tài sản).
// Gồm thông tin tài sản và 3 tab lịch sử: bàn giao/thu hồi, sử dụng, hư hỏng/bảo trì.

import { useState } from "react";
import type {
  Asset,
  MaintenanceHistoryRecord,
  TransferHistoryRecord,
  UsageHistoryRecord,
} from "../data/types";
import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";

// Component này nhận dữ liệu qua PROPS (các tên trong ngoặc { } bên dưới).
// KhungUngDung (layout/KhungUngDung.tsx) gọi nó như sau:
//   <ChiTietTaiSan asset={taiSan} onBack={quayLai} onEdit={moHopThoaiSua} canEdit={laQuanLy} ... />
// Khác với các màn hình khác (lấy dữ liệu bằng useApp()), màn hình này nhận mọi thứ qua props
// để bạn thấy được cách truyền dữ liệu từ component cha xuống component con.
export function ChiTietTaiSan({
  asset,
  onBack,
  onEdit,
  canEdit,
  transferHistory,
  usageHistoryRecords,
  maintenanceHistoryRecords,
  // Phần sau dấu ":" là KIỂU DỮ LIỆU (TypeScript) của từng props:
  //   asset: Asset            → một tài sản (kiểu Asset khai báo trong data/types.ts)
  //   onBack: () => void      → một hàm không nhận gì, không trả về gì
  //   canEdit: boolean        → true / false
  //   ...: XxxRecord[]        → một mảng (danh sách) bản ghi lịch sử
}: {
  asset: Asset;
  onBack: () => void;
  onEdit: () => void;
  canEdit: boolean;
  transferHistory: TransferHistoryRecord[];
  usageHistoryRecords: UsageHistoryRecord[];
  maintenanceHistoryRecords: MaintenanceHistoryRecord[];
}) {
  // STATE riêng của màn hình: tab lịch sử đang chọn ("handover" | "usage" | "maintenance").
  // Bấm nút tab sẽ gọi setTab(...) → React vẽ lại và hiện bảng tương ứng.
  const [tab, setTab] = useState<"handover" | "usage" | "maintenance">("handover");
  // Chuẩn bị dữ liệu cho 3 bảng lịch sử:
  //   .filter(...) giữ lại các bản ghi của ĐÚNG tài sản đang xem (so sánh mã tài sản)
  //   .map(...)    đổi mỗi bản ghi thành một mảng giá trị = các ô của một dòng trong bảng
  const handoverHistory = transferHistory
    .filter((record) => record.assetCode === asset.code)
    .map((record) => [
      record.code,
      record.type,
      record.employee,
      record.occurredAt.split(" · ")[0],
      record.createdBy,
    ]);
  // endedAt trống nghĩa là nhân viên vẫn đang giữ tài sản → hiện chữ "Đang sử dụng".
  const usageHistory = usageHistoryRecords
    .filter((record) => record.assetCode === asset.code)
    .map((record) => [record.employee, record.startedAt, record.endedAt || "Đang sử dụng"]);
  // Đổi trạng thái "Hoàn tất" thành "Đã hoàn tất" cho dễ đọc.
  const maintenanceHistory = maintenanceHistoryRecords
    .filter((record) => record.assetCode === asset.code)
    .map((record) => [
      record.code,
      record.damageContent,
      record.recordedAt.split(" · ")[0],
      record.status === "Hoàn tất" ? "Đã hoàn tất" : record.status,
    ]);
  // Hàm nhỏ trả về MỘT DÒNG BẢNG "Chưa có dữ liệu".
  // colSpan={columns} làm ô này chiếm hết chiều ngang của bảng (5, 3 hoặc 4 cột).
  const emptyRow = (columns: number) => (
    <tr>
      <td colSpan={columns} className="permission-no-results">
        Chưa có dữ liệu.
      </td>
    </tr>
  );
  return (
    <>
      {/* ĐƯỜNG DẪN phía trên: bấm "Quản lý tài sản" gọi onBack() để quay lại danh sách */}
      <div className="breadcrumb">
        <button onClick={onBack}>Quản lý tài sản</button>
        <BieuTuong name="chevron" size={13} />
        <b>Chi tiết tài sản</b>
      </div>
      {/* TIÊU ĐỀ TRANG + nút quay lại (‹) + nút Cập nhật */}
      <div className="detail-page-heading">
        <button className="back-button" onClick={onBack}>
          ‹
        </button>
        <div>
          <h1>Chi tiết tài sản</h1>
          <p>Thông tin và lịch sử hoạt động của tài sản</p>
        </div>
        {/* canEdit && (...): nút Cập nhật chỉ hiện khi người dùng có quyền sửa (Quản lý tài sản) */}
        {canEdit && (
          <button className="button soft" onClick={onEdit}>
            <BieuTuong name="edit" size={16} />
            Cập nhật
          </button>
        )}
      </div>
      {/* THẺ THÔNG TIN TÀI SẢN
          {asset.xxx} lấy từng trường của tài sản: code (mã), name (tên), type (loại), group (nhóm)… */}
      <section className="asset-profile-card">
        <div className="asset-profile-main">
          <span>
            <BieuTuong name={asset.icon} size={28} />
          </span>
          <div>
            <small>{asset.code}</small>
            <h2>{asset.name}</h2>
            <p>
              {asset.type} · {asset.group}
            </p>
          </div>
          <div className="profile-chips">
            {/* Hai nhãn màu: tình trạng (Tốt / Hư hỏng) và trạng thái (Sẵn sàng, Đang sử dụng…) */}
            <NhanTrangThai value={asset.condition} />
            <NhanTrangThai value={asset.status} />
          </div>
        </div>
        {/* LƯỚI THÔNG TIN CHI TIẾT
            Muốn thêm một dòng thông tin: chép một khối <div><span>Tên mục</span><b>{giá trị}</b></div> */}
        <div className="asset-facts">
          <div>
            <span>Người sử dụng hiện tại</span>
            <b>{asset.user}</b>
          </div>
          <div>
            <span>Vị trí lưu giữ</span>
            <b>{asset.location}</b>
          </div>
          <div>
            <span>Nhóm tài sản</span>
            <b>{asset.group}</b>
          </div>
          <div>
            <span>Loại tài sản</span>
            <b>{asset.type}</b>
          </div>
          <div>
            <span>Ngày ghi nhận</span>
            <b>{asset.date}</b>
          </div>
          <div>
            <span>Nguyên giá</span>
            <b>{asset.price}</b>
          </div>
        </div>
      </section>
      {/* KHUNG LỊCH SỬ TÀI SẢN (3 tab) */}
      <section className="history-card">
        {/* 3 NÚT TAB: bấm thì setTab("...") đổi tab đang chọn.
            className={tab === "handover" ? "active" : ""} → thêm lớp CSS "active" (tô màu) cho tab đang được chọn. */}
        <div className="history-tabs">
          <button className={tab === "handover" ? "active" : ""} onClick={() => setTab("handover")}>
            Lịch sử bàn giao và thu hồi
          </button>
          <button className={tab === "usage" ? "active" : ""} onClick={() => setTab("usage")}>
            Lịch sử sử dụng
          </button>
          <button
            className={tab === "maintenance" ? "active" : ""}
            onClick={() => setTab("maintenance")}
          >
            Lịch sử hư hỏng và bảo trì
          </button>
        </div>
        {/* Tiêu đề của tab + ô chọn khoảng ngày (hiện chỉ để hiển thị, chưa dùng để lọc) */}
        <div className="history-toolbar">
          <b>
            {tab === "handover"
              ? "Bàn giao và thu hồi"
              : tab === "usage"
                ? "Quá trình sử dụng"
                : "Hư hỏng và bảo trì"}
          </b>
          <div className="date-range">
            <label>
              Từ ngày <input type="date" />
            </label>
            <span>–</span>
            <label>
              Đến ngày <input type="date" />
            </label>
          </div>
        </div>
        <div className="table-scroll">
          {/* tab === "handover" && (...): CHỈ vẽ bảng của tab đang chọn.
              TAB 1 – BÀN GIAO / THU HỒI (dữ liệu từ bảng LICHSUTAISAN) */}
          {tab === "handover" && (
            <table>
              <thead>
                <tr>
                  <th>Mã phiếu</th>
                  <th>Loại giao dịch</th>
                  <th>Nhân viên</th>
                  <th>Ngày thực hiện</th>
                  <th>Người lập</th>
                </tr>
              </thead>
              <tbody>
                {/* Không có bản ghi nào → hiện dòng "Chưa có dữ liệu".
                    Có bản ghi → .map vẽ mỗi bản ghi thành 1 dòng <tr>, mỗi giá trị thành 1 ô <td>. */}
                {!handoverHistory.length && emptyRow(5)}
                {handoverHistory.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, index) => (
                      <td key={index}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {/* TAB 2 – LỊCH SỬ SỬ DỤNG: ai đã dùng tài sản, từ ngày nào đến ngày nào */}
          {tab === "usage" && (
            <table>
              <thead>
                <tr>
                  <th>Người sử dụng</th>
                  <th>Từ ngày</th>
                  <th>Đến ngày</th>
                </tr>
              </thead>
              <tbody>
                {!usageHistory.length && emptyRow(3)}
                {usageHistory.map((row) => (
                  <tr key={row.join("-")}>
                    {row.map((cell, index) => (
                      <td key={index}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {/* TAB 3 – HƯ HỎNG & BẢO TRÌ (dữ liệu từ YEUCAUBAOHONG + KETQUABAOTRI) */}
          {tab === "maintenance" && (
            <table>
              <thead>
                <tr>
                  <th>Mã yêu cầu</th>
                  <th>Mô tả hư hỏng</th>
                  <th>Ngày ghi nhận</th>
                  <th>Kết quả</th>
                </tr>
              </thead>
              <tbody>
                {!maintenanceHistory.length && emptyRow(4)}
                {maintenanceHistory.map((row) => (
                  <tr key={row[0]}>
                    {/* Cột thứ 4 (index = 3) là kết quả → hiện dạng nhãn màu NhanTrangThai */}
                    {row.map((cell, index) => (
                      <td key={index}>{index === 3 ? <NhanTrangThai value={cell} /> : cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  );
}
