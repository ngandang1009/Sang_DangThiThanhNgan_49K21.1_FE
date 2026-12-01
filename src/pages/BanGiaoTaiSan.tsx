// BÀN GIAO TÀI SẢN
// Quản lý tài sản: 2 mục "Yêu cầu chờ lập phiếu" và "Phiếu bàn giao".
// Nhân viên: danh sách phiếu bàn giao của mình dạng thẻ, có nút Xác nhận đã nhận / Không xác nhận.
//
// Màn hình lấy dữ liệu bằng useApp(); muốn sửa giao diện thì sửa phần JSX trong return (...).

import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";
import { useApp } from "../state/AppContext";

export function BanGiaoTaiSan() {
  // Lấy các biến và hàm cần dùng từ trạng thái chung (state/useAppState.tsx)
  const {
    handoverSlips,
    paged,
    rangeText,
    pager,
    setCreateSlipFor,
    setIssueSlip,
    setViewSlip,
    setEmployeeRejectSlip,
    setConfirmReceiveSlip,
    handoverSearch,
    setHandoverSearch,
    handoverSection,
    handoverStatus,
    setHandoverStatus,
    handoverFrom,
    setHandoverFrom,
    handoverTo,
    setHandoverTo,
    isManager,
    visiblePendingSlipRequests,
    handoverDateInvalid,
    visibleSlips,
    employeeOwnedHandoverSlips,
    employeeHandoverSlips,
    showToast,
  } = useApp();

  // Phần giao diện (JSX). Màn hình có 2 giao diện hoàn toàn khác nhau:
  //   A. QUẢN LÝ TÀI SẢN (isManager = true), gồm 2 mục chọn từ menu "Quản lý bàn giao":
  //        - handoverSection === "pending": Yêu cầu chờ lập phiếu (yêu cầu Đã duyệt, chưa có phiếu)
  //        - handoverSection === "slips":   Phiếu bàn giao (tra cứu tất cả phiếu)
  //   B. NHÂN VIÊN: các phiếu bàn giao của chính mình dạng thẻ, có nút Xác nhận đã nhận / Không xác nhận.
  return (
    <>
      <div className="breadcrumb">
        {/* Đường dẫn: quản lý thấy thêm "Quản lý bàn giao ›" và tên mục đang mở */}
        {isManager && (
          <>
            <span>Quản lý bàn giao</span>
            <BieuTuong name="chevron" size={13} />
          </>
        )}
        <b>
          {isManager
            ? handoverSection === "pending"
              ? "Yêu cầu chờ lập phiếu"
              : "Phiếu bàn giao"
            : "Bàn giao tài sản"}
        </b>
      </div>
      {/* TIÊU ĐỀ (+ ô tìm kiếm cho quản lý: theo mã phiếu, tài sản, tên nhân viên) */}
      <section className="page-heading handover-heading">
        <div className="title-side">
          <h1>Bàn giao tài sản</h1>
        </div>
        {isManager && (
          <div className="heading-tools">
            <label className="search-box handover-heading-search">
              <BieuTuong name="search" size={18} />
              <input
                value={handoverSearch}
                onChange={(event) => setHandoverSearch(event.target.value)}
                placeholder="Tìm theo mã phiếu, mã/tên tài sản hoặc tên nhân viên…"
              />
              {handoverSearch && (
                <button onClick={() => setHandoverSearch("")} aria-label="Xóa từ khóa">
                  <BieuTuong name="close" size={15} />
                </button>
              )}
            </label>
          </div>
        )}
      </section>
      {/* ==================== A. GIAO DIỆN QUẢN LÝ TÀI SẢN ====================
          (phần sau dấu ") : (" ở dưới là B. GIAO DIỆN NHÂN VIÊN) */}
      {isManager ? (
        <div className={`handover-workspace ${handoverSection === "pending" ? "full-width" : ""}`}>
          {/* BỘ LỌC (chỉ hiện ở mục "Phiếu bàn giao"): theo trạng thái phiếu và khoảng ngày lập.
              Mục "Yêu cầu chờ lập phiếu" không có bộ lọc nên bảng chiếm toàn bộ chiều ngang (lớp full-width). */}
          {handoverSection === "slips" && (
            <aside className="filter-card handover-sidebar">
              <div className="filter-header">
                <b>Bộ lọc phiếu</b>
              </div>
              <div className="filter-group">
                <label>Trạng thái</label>
                <div className="filter-options">
                  {["Tất cả", "Chờ xác nhận", "Đã xác nhận", "Không xác nhận", "Đã hủy"].map(
                    (item) => (
                      <label className="filter-option" key={item}>
                        <input
                          type="radio"
                          name="handoverStatus"
                          checked={handoverStatus === item}
                          onChange={() => setHandoverStatus(item)}
                        />
                        <span>{item}</span>
                        <b className="filter-count">
                          {
                            handoverSlips.filter(
                              (slip) => item === "Tất cả" || slip.status === item,
                            ).length
                          }
                        </b>
                      </label>
                    ),
                  )}
                </div>
              </div>
              <div className="filter-group last">
                <label>Ngày lập</label>
                <div className="sidebar-date-range">
                  <label>
                    <span>Từ ngày</span>
                    <input
                      type="date"
                      value={handoverFrom}
                      onChange={(event) => setHandoverFrom(event.target.value)}
                    />
                  </label>
                  <label>
                    <span>Đến ngày</span>
                    <input
                      type="date"
                      value={handoverTo}
                      onChange={(event) => setHandoverTo(event.target.value)}
                    />
                  </label>
                </div>
                {handoverDateInvalid && (
                  <small className="sidebar-filter-error">
                    Ngày bắt đầu không được lớn hơn ngày kết thúc.
                  </small>
                )}
              </div>
            </aside>
          )}
          {/* KHUNG BẢNG – nội dung đổi theo mục đang chọn */}
          <section className="flow-card handover-unified-card">
            {/* A1. YÊU CẦU CHỜ LẬP PHIẾU (visiblePendingSlipRequests)
                Sắp xếp ngày dự kiến nhận SỚM NHẤT lên đầu – yêu cầu cần bàn giao gấp nằm trên. */}
            {handoverSection === "pending" ? (
              <div className="handover-tab-panel">
                {visiblePendingSlipRequests.length ? (
                  <div className="handover-pending-list">
                    <div className="table-scroll">
                      <table className="handover-table pending-handover-table">
                        <thead>
                          <tr>
                            <th>Mã yêu cầu</th>
                            <th>Nhân viên nhận</th>
                            <th>Tài sản</th>
                            <th>Ngày dự kiến nhận</th>
                            <th>Trạng thái</th>
                            <th className="action-heading" aria-label="Thao tác" />
                          </tr>
                        </thead>
                        <tbody>
                          {/* Mỗi yêu cầu Đã duyệt → 1 dòng */}
                          {paged("pendingSlips", visiblePendingSlipRequests).map((request) => (
                            <tr key={request.code}>
                              <td>
                                <b>{request.code}</b>
                              </td>
                              <td>{request.creator}</td>
                              <td>
                                <div className="two-line-cell">
                                  <b>{request.assetName}</b>
                                  <span>{request.assetCode}</span>
                                </div>
                              </td>
                              <td>{request.receiveDate}</td>
                              <td>
                                <span className="status-chip amber">Chờ lập phiếu</span>
                              </td>
                              <td>
                                {/* Nút "Lập phiếu" → setCreateSlipFor(request) → mở modals/LapPhieuBanGiao.tsx.
                                    Lập xong (hàm createHandover – BR18) yêu cầu biến khỏi danh sách này và nhân viên nhận thông báo. */}
                                <div className="row-actions">
                                  <button
                                    className="mini-button edit"
                                    onClick={() => setCreateSlipFor(request)}
                                  >
                                    <BieuTuong name="edit" size={14} />
                                    Lập phiếu
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <footer className="table-footer">
                      <p>
                        Hiển thị{" "}
                        <b>{rangeText("pendingSlips", visiblePendingSlipRequests.length)}</b> trên{" "}
                        <b>{visiblePendingSlipRequests.length}</b> yêu cầu
                      </p>
                      {pager("pendingSlips", visiblePendingSlipRequests.length)}
                    </footer>
                  </div>
                ) : (
                  <div className="empty-state">
                    <span>
                      <BieuTuong name="search" size={24} />
                    </span>
                    <b>Không tìm thấy yêu cầu chờ lập phiếu phù hợp.</b>
                  </div>
                )}
              </div>
            ) : (
              <div className="handover-tab-panel">
                <div className="table-scroll">
                  <table className="handover-table">
                    <thead>
                      <tr>
                        <th>Mã phiếu</th>
                        <th>Nhân viên nhận</th>
                        <th>Tài sản</th>
                        <th>Ngày lập</th>
                        <th>Tình trạng</th>
                        <th>Trạng thái</th>
                        <th className="action-heading" aria-label="Thao tác" />
                      </tr>
                    </thead>
                    <tbody>
                      {/* A2. DANH SÁCH PHIẾU BÀN GIAO (visibleSlips), mới nhất lên đầu.
                          Nhân viên nhận, tài sản, lý do… được lấy từ yêu cầu mượn gốc (data/views.ts hàm slipView). */}
                      {paged("slips", visibleSlips).map((slip) => (
                        <tr key={slip.code}>
                          <td>
                            <b>{slip.code}</b>
                            <small>{slip.requestCode}</small>
                          </td>
                          <td>{slip.employee}</td>
                          <td>
                            <div className="two-line-cell">
                              <b>{slip.assetName}</b>
                              <span>{slip.assetCode}</span>
                            </div>
                          </td>
                          <td>{slip.createdDate}</td>
                          <td>
                            <NhanTrangThai value={slip.condition} />
                          </td>
                          <td>
                            <NhanTrangThai value={slip.status} />
                          </td>
                          <td>
                            {/* Nút Xem → setViewSlip(slip) → modals/ChiTietPhieuBanGiao.tsx (ô Lý do chỉ hiện khi Không xác nhận).
                                Phiếu "Không xác nhận" có thêm nút Xử lý → modals/XuLyPhieuKhongXacNhan.tsx (gửi lại hoặc hủy phiếu). */}
                            <div className="row-actions handover-actions">
                              <button
                                className="mini-button view"
                                onClick={() => setViewSlip(slip)}
                              >
                                <BieuTuong name="eye" size={15} />
                                Xem
                              </button>
                              {slip.status === "Không xác nhận" ? (
                                <button
                                  className="mini-button process"
                                  onClick={() => setIssueSlip(slip)}
                                >
                                  <BieuTuong name="edit" size={14} />
                                  Xử lý
                                </button>
                              ) : (
                                <span className="action-slot-placeholder" aria-hidden="true" />
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {/* Không có phiếu nào phù hợp bộ lọc */}
                  {!visibleSlips.length && (
                    <div className="empty-state">
                      <span>
                        <BieuTuong name="search" size={24} />
                      </span>
                      <b>Không tìm thấy phiếu bàn giao phù hợp.</b>
                    </div>
                  )}
                </div>
                <footer className="table-footer">
                  <p>
                    Hiển thị <b>{rangeText("slips", visibleSlips.length)}</b> trên{" "}
                    <b>{visibleSlips.length}</b> phiếu
                  </p>
                  {pager("slips", visibleSlips.length)}
                </footer>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="employee-handover-workspace">
          {/* ==================== B. GIAO DIỆN NHÂN VIÊN ====================
              Bộ lọc trạng thái phiếu của nhân viên (con số = số phiếu ở trạng thái đó). */}
          <aside className="filter-card employee-handover-sidebar">
            <div className="filter-header">
              <b>Bộ lọc phiếu</b>
            </div>
            <div className="filter-group last">
              <label>Trạng thái</label>
              <div className="filter-options">
                {["Tất cả", "Chờ xác nhận", "Đã xác nhận", "Không xác nhận", "Đã hủy"].map(
                  (item) => (
                    <label className="filter-option" key={item}>
                      <input
                        type="radio"
                        name="employeeHandoverStatus"
                        checked={handoverStatus === item}
                        onChange={() => setHandoverStatus(item)}
                      />
                      <span>{item}</span>
                      <b className="filter-count">
                        {
                          employeeOwnedHandoverSlips.filter(
                            (slip) => item === "Tất cả" || slip.status === item,
                          ).length
                        }
                      </b>
                    </label>
                  ),
                )}
              </div>
            </div>
          </aside>
          {/* Danh sách phiếu dạng THẺ (employeeHandoverSlips): phiếu Chờ xác nhận lên đầu.
              Mỗi thẻ là 1 <article> gồm: mã + tên tài sản, ngày bàn giao, người bàn giao, tình trạng, nút thao tác. */}
          <div className="employee-handover-section">
            {employeeHandoverSlips.length ? (
              <div className="employee-slip-grid">
                {paged("mySlips", employeeHandoverSlips).map((slip) => (
                  <article className="slip-card" key={slip.code}>
                    <header>
                      <div>
                        <small>{slip.code}</small>
                        <h3>{slip.assetName}</h3>
                        <p>{slip.assetCode}</p>
                      </div>
                      <NhanTrangThai value={slip.status} />
                    </header>
                    {/* Thông tin phiếu: người bàn giao = người lập phiếu (PHIEUBANGIAO.NguoiLap) */}
                    <div className="slip-facts">
                      <span>
                        Ngày bàn giao <b>{slip.createdDate}</b>
                      </span>
                      <span>
                        Người bàn giao <b>{slip.createdBy}</b>
                      </span>
                      <span>
                        Tình trạng khi giao <NhanTrangThai value={slip.condition} />
                      </span>
                    </div>
                    <p className="slip-check-note">
                      Vui lòng kiểm tra tài sản thực tế trước khi xác nhận.
                    </p>
                    {/* Nếu nhân viên đã từng không xác nhận → hiện lý do đã gửi */}
                    {slip.rejectionReason && (
                      <div className="slip-rejection-reason">
                        <span>Lý do không xác nhận</span>
                        <b>{slip.rejectionReason}</b>
                      </div>
                    )}
                    <footer>
                      {/* Phiếu đang Chờ xác nhận → 2 nút:
                            - Không xác nhận → setEmployeeRejectSlip(slip) → hộp nhập lý do (components/HopNhapLyDo.tsx)
                            - Xác nhận đã nhận → setConfirmReceiveSlip(slip) → hộp xác nhận; đồng ý thì phiếu Đã xác nhận,
                              tài sản chuyển sang Đang sử dụng (xử lý trong layout/CacHopThoai.tsx)
                          Phiếu trạng thái khác → chỉ có nút Xem. */}
                      {slip.status === "Chờ xác nhận" ? (
                        <>
                          <button
                            className="button danger"
                            onClick={() => {
                              const current = handoverSlips.find((item) => item.code === slip.code);
                              if (!current || current.status !== "Chờ xác nhận") {
                                showToast(
                                  "Phiếu bàn giao đã được xử lý hoặc không còn ở trạng thái chờ xác nhận.",
                                );
                                return;
                              }
                              setEmployeeRejectSlip(slip);
                            }}
                          >
                            Không xác nhận
                          </button>
                          <button
                            className="button primary"
                            onClick={() => setConfirmReceiveSlip(slip)}
                          >
                            Xác nhận đã nhận
                          </button>
                        </>
                      ) : (
                        <button className="mini-button view" onClick={() => setViewSlip(slip)}>
                          <BieuTuong name="eye" size={15} />
                          Xem
                        </button>
                      )}
                    </footer>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <span>
                  <BieuTuong name="box" size={24} />
                </span>
                <b>
                  {employeeOwnedHandoverSlips.length
                    ? "Không có phiếu bàn giao phù hợp với bộ lọc đang chọn."
                    : "Chưa có phiếu bàn giao nào."}
                </b>
              </div>
            )}
            {/* Chân danh sách: số phiếu + nút chuyển trang */}
            <footer className="table-footer employee-card-footer">
              <p>
                Hiển thị <b>{rangeText("mySlips", employeeHandoverSlips.length)}</b> trên{" "}
                <b>{employeeHandoverSlips.length}</b> phiếu
              </p>
              {pager("mySlips", employeeHandoverSlips.length)}
            </footer>
          </div>
        </div>
      )}
    </>
  );
}
