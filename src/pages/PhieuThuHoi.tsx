// PHIẾU THU HỒI (menu Quản lý thu hồi → Phiếu thu hồi)
// Tra cứu các phiếu thu hồi đã lập, lọc theo từ khóa và khoảng ngày.
//
// Màn hình lấy dữ liệu bằng useApp(); muốn sửa giao diện thì sửa phần JSX trong return (...).

import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";
import { useApp } from "../state/AppContext";

export function PhieuThuHoi() {
  // Lấy các biến và hàm cần dùng từ trạng thái chung (state/useAppState.tsx)
  const {
    recallSlips,
    paged,
    rangeText,
    pager,
    recallSearch,
    setRecallSearch,
    recallFrom,
    setRecallFrom,
    recallTo,
    setRecallTo,
    recallLoadError,
    setRecallDetail,
    recallKeywordInvalid,
    recallDateInvalid,
    visibleRecallSlips,
  } = useApp();

  // Phần giao diện (JSX): TRA CỨU CÁC PHIẾU THU HỒI ĐÃ LẬP (bảng PHIEUTHUHOI).
  // Danh sách hiển thị: visibleRecallSlips – lọc theo từ khóa và khoảng ngày lập, mới nhất lên đầu.
  return (
    <>
      {/* Đường dẫn: Quản lý thu hồi › Phiếu thu hồi */}
      <div className="breadcrumb">
        <span>Quản lý thu hồi</span>
        <BieuTuong name="chevron" size={13} />
        <b>Phiếu thu hồi</b>
      </div>
      {/* TIÊU ĐỀ + Ô TÌM KIẾM (gõ → setRecallSearch) */}
      <section className="page-heading">
        <div className="title-side">
          <h1>Phiếu thu hồi</h1>
        </div>
        <div className="heading-tools">
          <div className="heading-search-stack">
            <label className={`search-box ${recallKeywordInvalid ? "invalid" : ""}`}>
              <BieuTuong name="search" size={18} />
              <input
                value={recallSearch}
                onChange={(event) => setRecallSearch(event.target.value)}
                placeholder="Tìm theo mã phiếu, mã/tên tài sản hoặc tên nhân viên…"
              />
              {recallSearch && (
                <button onClick={() => setRecallSearch("")} aria-label="Xóa từ khóa">
                  <BieuTuong name="close" size={15} />
                </button>
              )}
            </label>
            {/* Báo lỗi khi từ khóa có ký tự không hợp lệ */}
            {recallKeywordInvalid && (
              <small>Từ khóa tìm kiếm không hợp lệ. Vui lòng kiểm tra và nhập lại.</small>
            )}
          </div>
        </div>
      </section>
      <div className="recall-workspace">
        {/* CỘT BỘ LỌC: khoảng ngày lập phiếu (Từ ngày – Đến ngày).
            recallDateInvalid = true khi ngày bắt đầu lớn hơn ngày kết thúc → hiện dòng báo lỗi. */}
        <aside className="filter-card recall-sidebar">
          <div className="filter-header">
            <b>Bộ lọc phiếu</b>
          </div>
          <div className="filter-group last">
            <label>Ngày lập phiếu</label>
            <div className="sidebar-date-range">
              <label>
                <span>Từ ngày</span>
                <input
                  type="date"
                  value={recallFrom}
                  onChange={(event) => setRecallFrom(event.target.value)}
                />
              </label>
              <label>
                <span>Đến ngày</span>
                <input
                  type="date"
                  value={recallTo}
                  onChange={(event) => setRecallTo(event.target.value)}
                />
              </label>
            </div>
            {recallDateInvalid && (
              <small className="sidebar-filter-error">
                Ngày bắt đầu không được lớn hơn ngày kết thúc.
              </small>
            )}
          </div>
        </aside>
        {/* BẢNG PHIẾU THU HỒI */}
        <section className="flow-card recall-lookup-card">
          <div className="table-scroll">
            <table className="recall-lookup-table">
              <thead>
                <tr>
                  <th>Mã phiếu</th>
                  <th>Người trả</th>
                  <th>Tài sản</th>
                  <th>Ngày thu hồi thực tế</th>
                  <th>Tình trạng</th>
                  <th className="action-heading" aria-label="Thao tác" />
                </tr>
              </thead>
              <tbody>
                {/* Mỗi phiếu → 1 dòng: mã phiếu, người trả, tài sản, ngày thu hồi thực tế, tình trạng (Tốt / Hư hỏng).
                    Người trả và tài sản được lấy từ yêu cầu trả gốc (YEUCAUTRA) – xem data/views.ts hàm recallView. */}
                {!recallLoadError &&
                  paged("recallSlips", visibleRecallSlips).map((slip) => (
                    <tr key={slip.code}>
                      <td>
                        <b className="code-link">{slip.code}</b>
                      </td>
                      <td>{slip.employee}</td>
                      <td>
                        <div className="two-line-cell">
                          <b>{slip.assetName}</b>
                          <span>{slip.assetCode}</span>
                        </div>
                      </td>
                      <td>{slip.actualReturnDate}</td>
                      <td>
                        <NhanTrangThai value={slip.condition} />
                      </td>
                      <td>
                        {/* Nút Xem → setRecallDetail(slip) → mở modals/ChiTietPhieuThuHoi.tsx */}
                        <div className="row-actions">
                          <button
                            className="mini-button view"
                            onClick={() => setRecallDetail(slip)}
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
            {/* Thông báo khi bảng trống hoặc lỗi tải dữ liệu */}
            {recallLoadError ? (
              <div className="empty-state lookup-error">
                <BieuTuong name="info" size={25} />
                <b>Không thể tải danh sách phiếu thu hồi. Vui lòng thử lại.</b>
              </div>
            ) : !recallSlips.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="box" size={24} />
                </span>
                <b>Chưa có phiếu thu hồi nào.</b>
              </div>
            ) : !visibleRecallSlips.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="search" size={24} />
                </span>
                <b>Không tìm thấy phiếu thu hồi phù hợp với điều kiện tìm kiếm.</b>
              </div>
            ) : null}
          </div>
          {/* Chân bảng: số dòng + nút chuyển trang */}
          <footer className="table-footer">
            <p>
              Hiển thị <b>{rangeText("recallSlips", visibleRecallSlips.length)}</b> trên{" "}
              <b>{visibleRecallSlips.length}</b> phiếu
            </p>
            {pager("recallSlips", visibleRecallSlips.length)}
          </footer>
        </section>
      </div>
    </>
  );
}
