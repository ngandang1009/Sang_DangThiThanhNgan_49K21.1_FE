// YÊU CẦU TRẢ TÀI SẢN (menu Quản lý yêu cầu → Yêu cầu trả tài sản)
// Nhân viên tạo yêu cầu trả cho tài sản đang giữ; quản lý xem tất cả.
//
// Màn hình lấy dữ liệu bằng useApp(); muốn sửa giao diện thì sửa phần JSX trong return (...).

import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";
import { useApp } from "../state/AppContext";

export function YeuCauTra() {
  // Lấy các biến và hàm cần dùng từ trạng thái chung (state/useAppState.tsx)
  const {
    returnRequests,
    paged,
    rangeText,
    pager,
    returnSearch,
    setReturnSearch,
    returnStatus,
    setReturnStatus,
    setReturnFormOpen,
    setReturnDetail,
    isManager,
    availableReturnRequests,
    visibleReturnRequests,
  } = useApp();

  // Phần giao diện (JSX). Màn hình dùng chung cho 2 vai trò, khác nhau nhờ biến isManager:
  //   - Quản lý tài sản: có ô tìm kiếm, bộ lọc trạng thái, cột Người tạo, nút Xem.
  //   - Nhân viên: chỉ thấy yêu cầu trả của mình, có thêm cột Ngày tạo.
  // Danh sách hiển thị: visibleReturnRequests (state/useAppState.tsx mục 8).
  return (
    <>
      {/* Đường dẫn: Quản lý yêu cầu › Yêu cầu trả tài sản */}
      <div className="breadcrumb">
        <span>Quản lý yêu cầu</span>
        <BieuTuong name="chevron" size={13} />
        <b>Yêu cầu trả tài sản</b>
      </div>
      {/* TIÊU ĐỀ. className chọn kiểu bố cục khác nhau cho quản lý / nhân viên */}
      <section className={isManager ? "page-heading" : "module-heading"}>
        <div className={isManager ? "title-side" : ""}>
          <h1>Yêu cầu trả tài sản</h1>
        </div>
        <div className="heading-tools">
          {/* Ô tìm kiếm chỉ dành cho Quản lý tài sản (gõ chữ → setReturnSearch → lọc danh sách) */}
          {isManager && (
            <label className="search-box">
              <BieuTuong name="search" size={18} />
              <input
                value={returnSearch}
                onChange={(event) => setReturnSearch(event.target.value)}
                placeholder="Tìm theo mã yêu cầu, mã/tên tài sản hoặc người tạo…"
              />
              {returnSearch && (
                <button onClick={() => setReturnSearch("")} aria-label="Xóa từ khóa">
                  <BieuTuong name="close" size={15} />
                </button>
              )}
            </label>
          )}
          {/* Nút tạo yêu cầu trả → mở hộp thoại modals/FormYeuCauTra.tsx
              (chỉ liệt kê các tài sản người dùng đang giữ và chưa có yêu cầu trả đang chờ). */}
          <button className="button primary" onClick={() => setReturnFormOpen(true)}>
            <BieuTuong name="plus" size={17} />
            Tạo yêu cầu trả tài sản
          </button>
        </div>
      </section>
      <div className={isManager ? "return-workspace" : "employee-return-workspace"}>
        {/* CỘT BỘ LỌC TRẠNG THÁI (chỉ quản lý): Tất cả / Chờ thu hồi / Đã hoàn tất, kèm số lượng */}
        {isManager && (
          <aside className="filter-card return-sidebar">
            <div className="filter-header">
              <b>Bộ lọc yêu cầu</b>
            </div>
            <div className="filter-group last">
              <label>Trạng thái</label>
              <div className="filter-options">
                {["Tất cả", "Chờ thu hồi", "Đã hoàn tất"].map((item) => (
                  <label className="filter-option" key={item}>
                    <input
                      type="radio"
                      name="returnStatus"
                      checked={returnStatus === item}
                      onChange={() => setReturnStatus(item)}
                    />
                    <span>{item}</span>
                    <b className="filter-count">
                      {
                        returnRequests.filter(
                          (request) => item === "Tất cả" || request.status === item,
                        ).length
                      }
                    </b>
                  </label>
                ))}
              </div>
            </div>
          </aside>
        )}
        {/* BẢNG YÊU CẦU TRẢ */}
        <section className="flow-card return-list-card">
          <div className="table-scroll">
            <table className="return-table">
              <thead>
                <tr>
                  <th>Mã yêu cầu</th>
                  {/* Cột nào có điều kiện (isManager && / !isManager &&) thì chỉ hiện với vai trò tương ứng */}
                  {isManager && <th>Người tạo</th>}
                  <th>Tài sản</th>
                  <th>Ngày dự kiến trả</th>
                  {!isManager && <th>Ngày tạo</th>}
                  <th>Trạng thái</th>
                  {isManager && <th className="action-heading" aria-label="Thao tác" />}
                </tr>
              </thead>
              <tbody>
                {/* Mỗi yêu cầu trả → 1 dòng; paged(...) lấy 15 dòng của trang hiện tại */}
                {paged("returns", visibleReturnRequests).map((request) => (
                  <tr key={request.code}>
                    <td>
                      <b className="code-link">{request.code}</b>
                    </td>
                    {isManager && <td>{request.creator}</td>}
                    <td>
                      <div className="two-line-cell">
                        <b>{request.assetName}</b>
                        <span>{request.assetCode}</span>
                      </div>
                    </td>
                    <td>{request.expectedReturnDate}</td>
                    {!isManager && <td>{request.createdDate}</td>}
                    <td>
                      <NhanTrangThai value={request.status} />
                    </td>
                    {/* Nút Xem (chỉ quản lý) → setReturnDetail(request) → mở modals/ChiTietYeuCauTra.tsx */}
                    {isManager && (
                      <td>
                        <div className="row-actions">
                          <button
                            className="mini-button view"
                            onClick={() => setReturnDetail(request)}
                          >
                            <BieuTuong name="eye" size={15} />
                            Xem
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {/* Thông báo khi bảng trống: chưa có yêu cầu nào / lọc không ra kết quả.
                Lưu ý: phiếu THU HỒI được lập ở màn hình khác: Quản lý thu hồi → Yêu cầu chờ thu hồi (YeuCauChoThuHoi.tsx). */}
            {!availableReturnRequests.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="box" size={24} />
                </span>
                <b>Chưa có yêu cầu trả tài sản nào.</b>
              </div>
            ) : !visibleReturnRequests.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="search" size={24} />
                </span>
                <b>Không tìm thấy yêu cầu trả tài sản phù hợp.</b>
              </div>
            ) : null}
          </div>
          {/* Chân bảng: số dòng + nút chuyển trang */}
          <footer className="table-footer">
            <p>
              Hiển thị <b>{rangeText("returns", visibleReturnRequests.length)}</b> trên{" "}
              <b>{visibleReturnRequests.length}</b> yêu cầu
            </p>
            {pager("returns", visibleReturnRequests.length)}
          </footer>
        </section>
      </div>
    </>
  );
}
