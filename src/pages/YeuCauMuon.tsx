// YÊU CẦU MƯỢN TÀI SẢN (menu Quản lý yêu cầu → Yêu cầu mượn tài sản)
// Quản lý tài sản thấy tất cả yêu cầu; nhân viên chỉ thấy yêu cầu của mình. Lọc theo trạng thái, từ khóa, ngày tạo.
//
// Màn hình lấy dữ liệu bằng useApp(); muốn sửa giao diện thì sửa phần JSX trong return (...).

import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";
import { useApp } from "../state/AppContext";

export function YeuCauMuon() {
  // Lấy các biến và hàm cần dùng từ trạng thái chung (state/useAppState.tsx)
  const {
    paged,
    rangeText,
    pager,
    borrowTab,
    setBorrowTab,
    borrowKeyword,
    setBorrowKeyword,
    borrowFromDate,
    setBorrowFromDate,
    borrowToDate,
    setBorrowToDate,
    borrowLoadError,
    setBorrowFormOpen,
    setBorrowDetail,
    isManager,
    availableBorrowRequests,
    borrowKeywordInvalid,
    borrowDateInvalid,
    visibleBorrowRequests,
  } = useApp();

  // Phần giao diện (JSX). Bố cục: tiêu đề + ô tìm kiếm ở trên, bộ lọc bên trái, bảng yêu cầu bên phải.
  // Danh sách hiển thị là visibleBorrowRequests (đã lọc theo trạng thái, từ khóa, ngày – state/useAppState.tsx mục 8).
  // Quản lý tài sản thấy tất cả yêu cầu; nhân viên chỉ thấy yêu cầu của chính mình.
  return (
    <>
      {/* Đường dẫn: Quản lý yêu cầu › Yêu cầu mượn */}
      <div className="breadcrumb">
        <span>Quản lý yêu cầu</span>
        <BieuTuong name="chevron" size={13} />
        <b>Yêu cầu mượn</b>
      </div>
      {/* TIÊU ĐỀ + Ô TÌM KIẾM + NÚT TẠO YÊU CẦU */}
      <section className="page-heading">
        <div className="title-side">
          <h1>Yêu cầu mượn tài sản</h1>
        </div>
        <div className="heading-tools">
          <div className="heading-search-stack">
            {/* Ô tìm kiếm. className dùng chuỗi `...` để thêm lớp "invalid" (viền đỏ) khi từ khóa có ký tự lạ.
                placeholder đổi theo vai trò: isManager ? "câu cho quản lý" : "câu cho nhân viên". */}
            <label className={`search-box ${borrowKeywordInvalid ? "invalid" : ""}`}>
              <BieuTuong name="search" size={18} />
              <input
                value={borrowKeyword}
                onChange={(event) => setBorrowKeyword(event.target.value)}
                placeholder={
                  isManager
                    ? "Tìm theo mã yêu cầu, mã/tên tài sản hoặc tên người tạo…"
                    : "Tìm theo mã yêu cầu, mã hoặc tên tài sản…"
                }
              />
              {borrowKeyword && (
                <button onClick={() => setBorrowKeyword("")} aria-label="Xóa từ khóa">
                  <BieuTuong name="close" size={15} />
                </button>
              )}
            </label>
            {/* Dòng báo lỗi dưới ô tìm kiếm khi từ khóa không hợp lệ */}
            {borrowKeywordInvalid && (
              <small>Từ khóa tìm kiếm không hợp lệ. Vui lòng kiểm tra và nhập lại.</small>
            )}
          </div>
          {/* Bấm "Tạo yêu cầu" → setBorrowFormOpen(true) → mở hộp thoại modals/FormYeuCauMuon.tsx */}
          <button className="button primary" onClick={() => setBorrowFormOpen(true)}>
            <BieuTuong name="plus" size={17} />
            Tạo yêu cầu mượn tài sản
          </button>
        </div>
      </section>
      <div className="borrow-workspace">
        {/* CỘT BỘ LỌC BÊN TRÁI */}
        <aside className="filter-card borrow-sidebar">
          <div className="filter-header">
            <b>Bộ lọc yêu cầu</b>
          </div>
          <div className="filter-group">
            <label>Trạng thái</label>
            <div className="filter-options">
              {/* Mỗi trạng thái 1 nút chọn (radio). Chọn → setBorrowTab(trạng thái) → danh sách lọc lại.
                  Con số bên phải (filter-count) = số yêu cầu đang ở trạng thái đó. */}
              {["Tất cả", "Chờ duyệt", "Đã duyệt", "Từ chối", "Hoàn tất", "Đã hủy"].map((item) => (
                <label className="filter-option" key={item}>
                  <input
                    type="radio"
                    name="borrowStatus"
                    checked={borrowTab === item}
                    onChange={() => setBorrowTab(item)}
                  />
                  <span>{item}</span>
                  <b className="filter-count">
                    {
                      availableBorrowRequests.filter(
                        (request) => item === "Tất cả" || request.status === item,
                      ).length
                    }
                  </b>
                </label>
              ))}
            </div>
          </div>
          {/* LỌC THEO NGÀY TẠO: 2 ô chọn ngày "Từ ngày" – "Đến ngày".
              Nếu ngày bắt đầu lớn hơn ngày kết thúc (borrowDateInvalid) thì hiện dòng báo lỗi. */}
          <div className="filter-group last">
            <label>Ngày tạo</label>
            <div className="sidebar-date-range">
              <label>
                <span>Từ ngày</span>
                <input
                  type="date"
                  value={borrowFromDate}
                  onChange={(event) => setBorrowFromDate(event.target.value)}
                />
              </label>
              <label>
                <span>Đến ngày</span>
                <input
                  type="date"
                  value={borrowToDate}
                  onChange={(event) => setBorrowToDate(event.target.value)}
                />
              </label>
            </div>
            {borrowDateInvalid && (
              <small className="sidebar-filter-error">
                Ngày bắt đầu không được lớn hơn ngày kết thúc.
              </small>
            )}
          </div>
        </aside>
        {/* BẢNG YÊU CẦU MƯỢN */}
        <section className="flow-card borrow-lookup-card">
          <div className="table-scroll">
            <table className="borrow-table">
              <thead>
                <tr>
                  <th>Mã yêu cầu</th>
                  {/* Cột "Người tạo" chỉ hiện với Quản lý tài sản (nhân viên chỉ xem yêu cầu của mình nên không cần) */}
                  {isManager && <th>Người tạo</th>}
                  <th>Tài sản</th>
                  <th>Ngày dự kiến nhận</th>
                  <th>Ngày dự kiến trả</th>
                  <th>Trạng thái</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {/* Mỗi yêu cầu → 1 dòng. Bấm vào dòng (hoặc nút Xem) → setBorrowDetail(request)
                    → mở hộp thoại chi tiết modals/ChiTietYeuCauMuon.tsx (có nút Duyệt / Từ chối cho quản lý). */}
                {!borrowLoadError &&
                  paged("borrows", visibleBorrowRequests).map((request) => (
                    <tr
                      className="clickable-row"
                      key={request.code}
                      onClick={() => setBorrowDetail(request)}
                    >
                      <td>
                        <button className="code-link">{request.code}</button>
                      </td>
                      {isManager && <td>{request.creator}</td>}
                      <td>
                        {/* Ô 2 dòng: tên tài sản (đậm) và mã tài sản (nhỏ) bên dưới */}
                        <div className="two-line-cell">
                          <b>{request.assetName}</b>
                          <span>{request.assetCode}</span>
                        </div>
                      </td>
                      <td>{request.receiveDate}</td>
                      <td>{request.returnDate || "Lâu dài"}</td>
                      <td>
                        {/* Nhãn màu trạng thái: Chờ duyệt / Đã duyệt / Từ chối / Hoàn tất / Đã hủy */}
                        <NhanTrangThai value={request.status} />
                      </td>
                      <td>
                        <button
                          className="mini-button view"
                          onClick={() => setBorrowDetail(request)}
                        >
                          <BieuTuong name="eye" size={15} />
                          Xem
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {/* THÔNG BÁO KHI KHÔNG CÓ DÒNG NÀO (chuỗi điều kiện a ? X : b ? Y : c ? Z : null):
                  lỗi tải dữ liệu → báo lỗi; chưa có yêu cầu nào → "Chưa có yêu cầu"; có nhưng lọc không ra → "Không tìm thấy";
                  còn lại → null (không hiện gì). */}
            {borrowLoadError ? (
              <div className="empty-state lookup-error">
                <BieuTuong name="info" size={25} />
                <b>
                  {isManager
                    ? "Không thể tải kết quả tra cứu. Vui lòng thử lại."
                    : "Không thể tải danh sách yêu cầu mượn. Vui lòng thử lại."}
                </b>
              </div>
            ) : !availableBorrowRequests.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="box" size={24} />
                </span>
                <b>
                  {isManager
                    ? "Chưa có yêu cầu mượn tài sản nào."
                    : "Bạn chưa có yêu cầu mượn tài sản nào."}
                </b>
              </div>
            ) : !visibleBorrowRequests.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="search" size={24} />
                </span>
                <b>Không tìm thấy yêu cầu mượn phù hợp với điều kiện tra cứu.</b>
              </div>
            ) : null}
          </div>
          {/* Chân bảng: số dòng đang hiển thị + nút chuyển trang */}
          <footer className="table-footer">
            <p>
              Hiển thị <b>{rangeText("borrows", visibleBorrowRequests.length)}</b> trên{" "}
              <b>{visibleBorrowRequests.length}</b> yêu cầu
            </p>
            {pager("borrows", visibleBorrowRequests.length)}
          </footer>
        </section>
      </div>
    </>
  );
}
