// TRA CỨU LỊCH SỬ (3 mục: bàn giao/thu hồi, sử dụng, hư hỏng/bảo trì)
// Dữ liệu lấy từ bảng LICHSUTAISAN (bàn giao/thu hồi, sử dụng) và YEUCAUBAOHONG + KETQUABAOTRI (bảo trì).
//
// Màn hình lấy dữ liệu bằng useApp(); muốn sửa giao diện thì sửa phần JSX trong return (...).

import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";
import { useApp } from "../state/AppContext";

export function TraCuuLichSu() {
  // Lấy các biến và hàm cần dùng từ trạng thái chung (state/useAppState.tsx)
  const {
    transferHistoryRecords,
    usageHistoryRecords,
    maintenanceHistoryRecords,
    paged,
    rangeText,
    pager,
    historySection,
    historySearch,
    setHistorySearch,
    historyType,
    setHistoryType,
    historyStatus,
    setHistoryStatus,
    historyFrom,
    setHistoryFrom,
    historyTo,
    setHistoryTo,
    historySearchError,
    historyListLoadError,
    setTransferHistoryDetail,
    setMaintenanceHistoryDetail,
    historyKeywordInvalid,
    historyDateInvalid,
    visibleTransferHistory,
    visibleUsageHistory,
    visibleMaintenanceHistory,
    historyTotal,
    openUsageHistoryDetail,
  } = useApp();

  // Phần giao diện (JSX). Một màn hình dùng cho 3 mục lịch sử, chọn từ menu "Tra cứu lịch sử".
  // Biến historySection quyết định mục đang xem:
  //   "transfer"    → Lịch sử bàn giao & thu hồi  (sự kiện Bàn giao / Thu hồi trong bảng LICHSUTAISAN)
  //   "usage"       → Lịch sử sử dụng             (ghép cặp sự kiện Bàn giao → Thu hồi của cùng tài sản)
  //   "maintenance" → Lịch sử hư hỏng & bảo trì   (bảng YEUCAUBAOHONG + KETQUABAOTRI)
  // Nhân viên bảo trì chỉ thấy mục "maintenance". Cách tính dữ liệu: data/views.ts (transferViews, usageViews, maintenanceView).
  return (
    <>
      {/* Đường dẫn và tiêu đề đổi chữ theo mục đang xem (toán tử ? : lồng nhau) */}
      <div className="breadcrumb">
        <span>Tra cứu lịch sử</span>
        <BieuTuong name="chevron" size={13} />
        <b>
          {historySection === "transfer"
            ? "Lịch sử bàn giao và thu hồi"
            : historySection === "usage"
              ? "Lịch sử sử dụng tài sản"
              : "Lịch sử hư hỏng và bảo trì"}
        </b>
      </div>
      <section className="page-heading">
        <div className="title-side">
          <h1>
            {historySection === "transfer"
              ? "Bàn giao & thu hồi"
              : historySection === "usage"
                ? "Lịch sử sử dụng"
                : "Hư hỏng & bảo trì"}
          </h1>
        </div>
        {/* Ô TÌM KIẾM: gõ → setHistorySearch; ký tự lạ → historyKeywordInvalid = true → viền đỏ + dòng báo lỗi */}
        <div className="heading-tools">
          <div className="heading-search-stack">
            <label className={`search-box ${historyKeywordInvalid ? "invalid" : ""}`}>
              <BieuTuong name="search" size={18} />
              <input
                value={historySearch}
                onChange={(event) => setHistorySearch(event.target.value)}
                placeholder={
                  historySection === "transfer"
                    ? "Tìm theo mã phiếu, mã hoặc tên tài sản…"
                    : historySection === "usage"
                      ? "Tìm theo mã tài sản, tên tài sản hoặc tên nhân viên sử dụng…"
                      : "Tìm theo mã tài sản, tên tài sản hoặc mã yêu cầu báo hỏng…"
                }
              />
              {historySearch && (
                <button onClick={() => setHistorySearch("")} aria-label="Xóa từ khóa">
                  <BieuTuong name="close" size={15} />
                </button>
              )}
            </label>
            {historyKeywordInvalid && (
              <small>Từ khóa tìm kiếm không hợp lệ. Vui lòng kiểm tra và nhập lại.</small>
            )}
          </div>
        </div>
      </section>
      <div className="history-workspace">
        {/* CỘT BỘ LỌC – có phần chỉ hiện ở 1 mục: */}
        <aside className="filter-card history-sidebar">
          <div className="filter-header">
            <b>Bộ lọc lịch sử</b>
          </div>
          {/* Lọc loại giao dịch (Bàn giao / Thu hồi) – chỉ ở mục bàn giao & thu hồi */}
          {historySection === "transfer" && (
            <div className="filter-group">
              <label>Loại giao dịch</label>
              <div className="filter-options">
                {["Tất cả", "Bàn giao", "Thu hồi"].map((item) => (
                  <label className="filter-option" key={item}>
                    <input
                      type="radio"
                      name="historyType"
                      checked={historyType === item}
                      onChange={() => setHistoryType(item)}
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {/* Lọc trạng thái bảo trì – chỉ ở mục hư hỏng & bảo trì */}
          {historySection === "maintenance" && (
            <div className="filter-group">
              <label>Trạng thái xử lý</label>
              <div className="filter-options">
                {["Tất cả", "Chờ tiếp nhận", "Đang xử lý", "Hoàn tất"].map((item) => (
                  <label className="filter-option" key={item}>
                    <input
                      type="radio"
                      name="historyStatus"
                      checked={historyStatus === item}
                      onChange={() => setHistoryStatus(item)}
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="filter-group last">
            <label>{historySection === "usage" ? "Thời gian sử dụng" : "Khoảng thời gian"}</label>
            <div className="sidebar-date-range">
              <label>
                <span>Từ ngày</span>
                <input
                  type="date"
                  value={historyFrom}
                  onChange={(event) => setHistoryFrom(event.target.value)}
                />
              </label>
              <label>
                <span>Đến ngày</span>
                <input
                  type="date"
                  value={historyTo}
                  onChange={(event) => setHistoryTo(event.target.value)}
                />
              </label>
            </div>
            {/* Lọc theo khoảng ngày (dùng cho cả 3 mục); ngày bắt đầu > ngày kết thúc thì báo lỗi */}
            {historyDateInvalid && (
              <small className="sidebar-filter-error">
                Khoảng thời gian không hợp lệ. Vui lòng kiểm tra lại.
              </small>
            )}
          </div>
        </aside>
        {/* BẢNG LỊCH SỬ – vẽ 1 trong 3 bảng tùy historySection */}
        <section className="flow-card history-list-card">
          <div className="table-scroll">
            {/* BẢNG 1: BÀN GIAO & THU HỒI (visibleTransferHistory), mới nhất lên đầu.
                Cột loại giao dịch dùng nhãn xanh cho Bàn giao, xám cho Thu hồi. */}
            {historySection === "transfer" ? (
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Mã phiếu</th>
                    <th>Loại giao dịch</th>
                    <th>Tài sản</th>
                    <th>Nhân viên</th>
                    <th>Thời điểm</th>
                    <th className="action-heading" aria-label="Thao tác" />
                  </tr>
                </thead>
                <tbody>
                  {!historySearchError &&
                    paged("history-transfer", visibleTransferHistory).map((record) => (
                      <tr key={record.code}>
                        <td>
                          <b className="code-link">{record.code}</b>
                        </td>
                        <td>
                          <span
                            className={`transaction-pill ${record.type === "Bàn giao" ? "blue" : "gray"}`}
                          >
                            {record.type}
                          </span>
                        </td>
                        <td>
                          <div className="two-line-cell">
                            <b>{record.assetName}</b>
                            <span>{record.assetCode}</span>
                          </div>
                        </td>
                        <td>{record.employee}</td>
                        <td>{record.occurredAt}</td>
                        <td>
                          {/* Nút Xem → setTransferHistoryDetail(record) → modals/ChiTietLichSu.tsx */}
                          <div className="row-actions">
                            <button
                              className="mini-button view"
                              onClick={() => setTransferHistoryDetail(record)}
                            >
                              <BieuTuong name="eye" size={15} />
                              Xem
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            ) : historySection === "usage" ? (
              <table className="history-table">
                {/* BẢNG 2: LỊCH SỬ SỬ DỤNG (visibleUsageHistory): ai dùng tài sản, từ ngày – đến ngày */}
                <thead>
                  <tr>
                    <th>Tài sản</th>
                    <th>Người sử dụng</th>
                    <th>Bắt đầu sử dụng</th>
                    <th>Kết thúc sử dụng</th>
                    <th className="action-heading" aria-label="Thao tác" />
                  </tr>
                </thead>
                <tbody>
                  {!historySearchError &&
                    !historyListLoadError &&
                    paged("history-usage", visibleUsageHistory).map((record) => (
                      <tr key={record.id}>
                        <td>
                          <div className="two-line-cell">
                            <b>{record.assetName}</b>
                            <span>{record.assetCode}</span>
                          </div>
                        </td>
                        <td>{record.employee}</td>
                        <td>{record.startedAt}</td>
                        <td>{record.endedAt || <b className="active-text">Đang sử dụng</b>}</td>
                        <td>
                          {/* Nút Xem → openUsageHistoryDetail(record) */}
                          <div className="row-actions">
                            <button
                              className="mini-button view"
                              onClick={() => openUsageHistoryDetail(record)}
                            >
                              <BieuTuong name="eye" size={15} />
                              Xem
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            ) : (
              <table className="history-table">
                {/* BẢNG 3: HƯ HỎNG & BẢO TRÌ (visibleMaintenanceHistory): mô tả hư hỏng, trạng thái, kết quả */}
                <thead>
                  <tr>
                    <th>Mã yêu cầu</th>
                    <th>Tài sản</th>
                    <th>Thời điểm ghi nhận</th>
                    <th>Trạng thái xử lý</th>
                    <th className="action-heading" aria-label="Thao tác" />
                  </tr>
                </thead>
                <tbody>
                  {!historySearchError &&
                    paged("history-maintenance", visibleMaintenanceHistory).map((record) => (
                      <tr key={record.code}>
                        <td>
                          <b className="code-link">{record.code}</b>
                        </td>
                        <td>
                          <div className="two-line-cell">
                            <b>{record.assetName}</b>
                            <span>{record.assetCode}</span>
                          </div>
                        </td>
                        <td>{record.recordedAt}</td>
                        <td>
                          <NhanTrangThai value={record.status} />
                        </td>
                        <td>
                          {/* Nút Xem → setMaintenanceHistoryDetail(record) */}
                          <div className="row-actions">
                            <button
                              className="mini-button view"
                              onClick={() => setMaintenanceHistoryDetail(record)}
                            >
                              <BieuTuong name="eye" size={15} />
                              Xem
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}
            {/* THÔNG BÁO KHI BẢNG TRỐNG – chuỗi điều kiện kiểm tra lần lượt:
                lỗi tìm kiếm → lỗi tải → chưa có dữ liệu ở mục đang xem → lọc không ra kết quả → không hiện gì (null). */}
            {historySearchError ? (
              <div className="empty-state lookup-error">
                <BieuTuong name="info" size={25} />
                <b>Không thể tải kết quả tra cứu. Vui lòng thử lại.</b>
              </div>
            ) : historySection === "usage" && historyListLoadError ? (
              <div className="empty-state lookup-error">
                <BieuTuong name="info" size={25} />
                <b>Không thể tải lịch sử sử dụng tài sản. Vui lòng thử lại.</b>
              </div>
            ) : historySection === "transfer" && !transferHistoryRecords.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="box" size={24} />
                </span>
                <b>Chưa có lịch sử bàn giao và thu hồi tài sản.</b>
              </div>
            ) : historySection === "usage" && !usageHistoryRecords.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="box" size={24} />
                </span>
                <b>Chưa có lịch sử sử dụng tài sản.</b>
              </div>
            ) : historySection === "maintenance" && !maintenanceHistoryRecords.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="box" size={24} />
                </span>
                <b>Chưa có lịch sử hư hỏng và bảo trì.</b>
              </div>
            ) : historySection === "transfer" && !visibleTransferHistory.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="search" size={24} />
                </span>
                <b>Không tìm thấy lịch sử bàn giao và thu hồi phù hợp với điều kiện tìm kiếm.</b>
              </div>
            ) : historySection === "usage" && !visibleUsageHistory.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="search" size={24} />
                </span>
                <b>Không tìm thấy lịch sử sử dụng tài sản phù hợp với điều kiện tìm kiếm.</b>
              </div>
            ) : historySection === "maintenance" && !visibleMaintenanceHistory.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="search" size={24} />
                </span>
                <b>Không tìm thấy lịch sử hư hỏng và bảo trì phù hợp với điều kiện tìm kiếm.</b>
              </div>
            ) : null}
          </div>
          {/* Chân bảng: tổng số bản ghi của mục đang xem (historyTotal) + nút chuyển trang */}
          <footer className="table-footer">
            <p>
              Hiển thị <b>{rangeText(`history-${historySection}`, historyTotal)}</b> trên{" "}
              <b>{historyTotal}</b> bản ghi
            </p>
            {pager(`history-${historySection}`, historyTotal)}
          </footer>
        </section>
      </div>
    </>
  );
}
