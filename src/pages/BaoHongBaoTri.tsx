// BÁO HỎNG & BẢO TRÌ
// Quản lý tài sản tạo yêu cầu báo hỏng; nhân viên bảo trì tiếp nhận và cập nhật kết quả.
//
// Màn hình lấy dữ liệu bằng useApp(); muốn sửa giao diện thì sửa phần JSX trong return (...).

import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";
import { useState } from "react";
import { useApp } from "../state/AppContext";

export function BaoHongBaoTri() {
  // Lấy các biến và hàm cần dùng từ trạng thái chung (state/useAppState.tsx)
  const {
    damageReports,
    paged,
    rangeText,
    pager,
    setAcceptDamageReport,
    setUpdateDamageReport,
    damageSearch,
    setDamageSearch,
    damageStatus,
    setDamageStatus,
    damageLoadError,
    damageSearchError,
    isManager,
    isTechnician,
    damageKeywordInvalid,
    visibleDamageReports,
    openDamageForm,
    openDamageDetail,
    effectiveAssets,
  } = useApp();
  // Mở / đóng khung "Tài sản chờ báo hỏng" ở cột trái (mặc định đóng, bấm tiêu đề để mở)
  const [waitingOpen, setWaitingOpen] = useState(false);

  // TÀI SẢN CHỜ BẢO TRÌ CHƯA CÓ YÊU CẦU BÁO HỎNG: tài sản đang "Chờ bảo trì" nhưng chưa có yêu cầu báo hỏng đang mở
  // (ví dụ sau khi hủy phiếu bàn giao / thu hồi với tình trạng Hư hỏng mà quản lý chưa gửi báo hỏng).
  // Hiện thành danh sách nhắc việc để Quản lý tài sản không bỏ sót.
  const waitingAssets = effectiveAssets.filter(
    (asset) =>
      asset.status === "Chờ bảo trì" &&
      !damageReports.some(
        (report) =>
          report.assetCode === asset.code &&
          (report.status === "Chờ tiếp nhận" || report.status === "Đang xử lý"),
      ),
  );

  // Phần giao diện (JSX). Dùng cho 2 vai trò:
  //   - Quản lý tài sản (isManager): tạo yêu cầu báo hỏng, xem chi tiết.
  //   - Nhân viên bảo trì (isTechnician): "Tiếp nhận" yêu cầu mới, "Cập nhật" kết quả yêu cầu đang xử lý.
  // Danh sách hiển thị: visibleDamageReports (bảng YEUCAUBAOHONG), mới nhất lên đầu.
  return (
    <>
      {/* Đường dẫn */}
      <div className="breadcrumb">
        <b>Báo hỏng &amp; bảo trì</b>
      </div>
      {/* TIÊU ĐỀ + Ô TÌM KIẾM + NÚT TẠO YÊU CẦU */}
      <section className="page-heading">
        <div className="title-side">
          <h1>Yêu cầu báo hỏng</h1>
        </div>
        <div className="heading-tools">
          <div className="heading-search-stack">
            <label
              className={`search-box ${damageKeywordInvalid ? "invalid" : ""}`}
            >
              <BieuTuong name="search" size={18} />
              <input
                value={damageSearch}
                onChange={(event) => setDamageSearch(event.target.value)}
                placeholder="Tìm theo mã yêu cầu, mã hoặc tên tài sản…"
              />
              {damageSearch && (
                <button
                  onClick={() => setDamageSearch("")}
                  aria-label="Xóa từ khóa"
                >
                  <BieuTuong name="close" size={15} />
                </button>
              )}
            </label>
            {/* Báo lỗi khi từ khóa không hợp lệ */}
            {damageKeywordInvalid && (
              <small>
                Từ khóa tìm kiếm không hợp lệ. Vui lòng kiểm tra và nhập lại.
              </small>
            )}
          </div>
          {/* Chỉ Quản lý tài sản thấy nút tạo yêu cầu → openDamageForm() → mở modals/FormBaoHong.tsx */}
          {isManager && (
            <button className="button primary" onClick={() => openDamageForm()}>
              <BieuTuong name="plus" size={17} />
              Tạo yêu cầu báo hỏng
            </button>
          )}
        </div>
      </section>
      <div className="damage-workspace">
        {/* CỘT TRÁI: bộ lọc + khung nhắc việc */}
        <div className="damage-side-column">
          {/* CỘT BỘ LỌC TRẠNG THÁI: Tất cả / Chờ tiếp nhận / Đang xử lý / Hoàn tất (kèm số lượng) */}
          <aside className="filter-card damage-sidebar">
            <div className="filter-header">
              <b>Bộ lọc yêu cầu</b>
            </div>
            <div className="filter-group last">
              <label>Trạng thái</label>
              <div className="filter-options">
                {["Tất cả", "Chờ tiếp nhận", "Đang xử lý", "Hoàn tất"].map(
                  (item) => (
                    <label className="filter-option" key={item}>
                      <input
                        type="radio"
                        name="damageStatus"
                        checked={damageStatus === item}
                        onChange={() => setDamageStatus(item)}
                      />
                      <span>{item}</span>
                      <b className="filter-count">
                        {
                          damageReports.filter(
                            (report) =>
                              item === "Tất cả" || report.status === item,
                          ).length
                        }
                      </b>
                    </label>
                  ),
                )}
              </div>
            </div>
          </aside>
          {/* NHẮC VIỆC (chỉ Quản lý tài sản): tài sản Chờ bảo trì chưa có yêu cầu báo hỏng.
            Thu gọn dưới bộ lọc, bấm tiêu đề để mở danh sách, bấm "Báo hỏng" → openDamageForm(asset) */}
          {isManager && waitingAssets.length > 0 && (
            <section
              className={`filter-card waiting-damage-card ${waitingOpen ? "open" : ""}`}
            >
              <button
                type="button"
                className="waiting-damage-toggle"
                onClick={() => setWaitingOpen((value) => !value)}
              >
                <span>Tài sản Chờ bảo trì chưa báo hỏng</span>
                <b className="filter-count">{waitingAssets.length}</b>
                <BieuTuong name="chevron" size={16} />
              </button>
              {waitingOpen && (
                <ul>
                  {waitingAssets.map((asset) => (
                    <li key={asset.code}>
                      <div className="two-line-cell">
                        <b title={asset.name}>{asset.name}</b>
                        <span>{asset.code}</span>
                      </div>
                      <button
                        className="button soft"
                        onClick={() => openDamageForm(asset)}
                      >
                        Báo hỏng
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
        {/* BẢNG YÊU CẦU BÁO HỎNG */}
        <section className="flow-card damage-list-card">
          <div className="table-scroll">
            <table className="damage-table">
              <thead>
                <tr>
                  <th>Mã yêu cầu</th>
                  <th>Tài sản</th>
                  <th>Ngày tạo</th>
                  <th>Trạng thái</th>
                  <th className="action-heading" aria-label="Thao tác" />
                </tr>
              </thead>
              <tbody>
                {/* Mỗi yêu cầu → 1 dòng: mã, tài sản, ngày tạo (bỏ phần giờ bằng .split(" · ")[0]), trạng thái, nút thao tác */}
                {!damageLoadError &&
                  !damageSearchError &&
                  paged("damage", visibleDamageReports).map((report) => (
                    <tr key={report.code}>
                      <td>
                        <b className="code-link">{report.code}</b>
                      </td>
                      <td>
                        <div className="two-line-cell">
                          <b>{report.assetName}</b>
                          <span>{report.assetCode}</span>
                        </div>
                      </td>
                      <td>{report.createdAt.split(" · ")[0]}</td>
                      <td>
                        <NhanTrangThai value={report.status} />
                      </td>
                      <td>
                        {/* CỘT THAO TÁC:
                              - Nút Xem (mọi vai trò) → openDamageDetail(report) → modals/ChiTietBaoHong.tsx
                              - Nhân viên bảo trì + yêu cầu "Chờ tiếp nhận" → nút Tiếp nhận → modals/XacNhanTiepNhanBaoTri.tsx
                              - Nhân viên bảo trì + yêu cầu "Đang xử lý"   → nút Cập nhật → modals/CapNhatKetQuaBaoTri.tsx
                              - Trường hợp khác → ô trống (placeholder) để các cột thẳng hàng */}
                        <div
                          className={`row-actions ${isTechnician ? "damage-actions" : ""}`}
                        >
                          <button
                            className="mini-button view"
                            onClick={() => openDamageDetail(report)}
                          >
                            <BieuTuong name="eye" size={15} />
                            Xem
                          </button>
                          {isTechnician && report.status === "Chờ tiếp nhận" ? (
                            <button
                              className="mini-button edit accept"
                              onClick={() => setAcceptDamageReport(report)}
                            >
                              Tiếp nhận
                            </button>
                          ) : isTechnician && report.status === "Đang xử lý" ? (
                            <button
                              className="mini-button update"
                              onClick={() => setUpdateDamageReport(report)}
                            >
                              <BieuTuong name="edit" size={14} />
                              Cập nhật
                            </button>
                          ) : (
                            <span
                              className="damage-action-placeholder"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {/* Thông báo khi bảng trống, lỗi tải hoặc lỗi tìm kiếm */}
            {damageLoadError ? (
              <div className="empty-state lookup-error">
                <BieuTuong name="info" size={25} />
                <b>
                  Không thể tải danh sách yêu cầu báo hỏng. Vui lòng thử lại.
                </b>
              </div>
            ) : damageSearchError ? (
              <div className="empty-state lookup-error">
                <BieuTuong name="info" size={25} />
                <b>Không thể tải kết quả tra cứu. Vui lòng thử lại.</b>
              </div>
            ) : !damageReports.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="box" size={24} />
                </span>
                <b>Chưa có yêu cầu báo hỏng nào.</b>
              </div>
            ) : damageStatus === "Chờ tiếp nhận" &&
              !damageSearch.trim() &&
              !visibleDamageReports.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="box" size={24} />
                </span>
                <b>Chưa có yêu cầu báo hỏng cần tiếp nhận.</b>
              </div>
            ) : damageStatus === "Đang xử lý" &&
              !damageSearch.trim() &&
              !visibleDamageReports.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="box" size={24} />
                </span>
                <b>Chưa có yêu cầu bảo trì cần xử lý.</b>
              </div>
            ) : !visibleDamageReports.length ? (
              <div className="empty-state">
                <span>
                  <BieuTuong name="search" size={24} />
                </span>
                <b>
                  Không tìm thấy yêu cầu báo hỏng phù hợp với điều kiện tìm
                  kiếm.
                </b>
              </div>
            ) : null}
          </div>
          {/* Chân bảng: số dòng + nút chuyển trang */}
          <footer className="table-footer">
            <p>
              Hiển thị <b>{rangeText("damage", visibleDamageReports.length)}</b>{" "}
              trên <b>{visibleDamageReports.length}</b> yêu cầu
            </p>
            {pager("damage", visibleDamageReports.length)}
          </footer>
        </section>
      </div>
    </>
  );
}
