// DANH SÁCH TÀI SẢN (menu Quản lý tài sản — màn hình mặc định)
// Bộ lọc theo loại / trạng thái bên trái, bảng tài sản bên phải, nút Thêm / Xem / Sửa.
//
// Màn hình lấy dữ liệu bằng useApp(); muốn sửa giao diện thì sửa phần JSX trong return (...).

import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";
import { useApp } from "../state/AppContext";

export function DanhSachTaiSan() {
  // Lấy các biến và hàm cần dùng từ trạng thái chung (state/useAppState.tsx)
  const {
    query,
    setQuery,
    type,
    setType,
    status,
    setStatus,
    setModal,
    paged,
    rangeText,
    pager,
    isManager,
    filtered,
    openAsset,
  } = useApp();

  // return (...) trả về JSX: viết giống HTML nhưng dùng className thay cho class,
  // và {...} để chèn biến / biểu thức JavaScript. <>...</> là "Fragment": gom nhiều thẻ mà không thêm thẻ bọc.
  return (
    <>
      {/* Đường dẫn nhỏ phía trên tiêu đề */}
      <div className="breadcrumb">
        <b>Quản lý tài sản</b>
      </div>
      <section className="page-heading">
        <div className="title-side">
          <h1>Danh sách tài sản</h1>
        </div>
        <div className="heading-tools">
          {/* Ô tìm kiếm "có kiểm soát": value lấy từ biến query, gõ phím thì onChange gọi setQuery */}
          <label className="search-box">
            <BieuTuong name="search" size={19} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm theo mã hoặc tên tài sản…"
            />
            {/* query && (...): chỉ hiện nút xóa (X) khi đã gõ chữ */}
            {query && (
              <button onClick={() => setQuery("")}>
                <BieuTuong name="close" size={15} />
              </button>
            )}
          </label>
          {/* Chỉ Quản lý tài sản mới thấy nút Thêm tài sản; bấm thì mở modals/FormTaiSan.tsx */}
          {isManager && (
            <button className="button primary add-button" onClick={() => setModal({ mode: "add" })}>
              <BieuTuong name="plus" size={18} />
              Thêm tài sản
            </button>
          )}
        </div>
      </section>
      <div className="workspace asset-workspace">
        {/* CỘT BỘ LỌC BÊN TRÁI */}
        <aside className="filter-card">
          <div className="filter-header">
            <b>Bộ lọc tài sản</b>
          </div>
          <div className="filter-group">
            <label>Loại tài sản</label>
            <div className="filter-options">
              {/* .map(...) biến mỗi phần tử của mảng thành 1 nút chọn; key giúp React phân biệt từng dòng.
                  Muốn thêm loại tài sản: thêm chữ vào mảng này (và vào ràng buộc LoaiTS trong 01_schema.sql). */}
              {[
                "Tất cả",
                "Máy tính xách tay",
                "Màn hình",
                "Điện thoại",
                "Máy in",
                "Phụ kiện",
                "Máy tính bảng",
                "Máy chiếu",
              ].map((item) => (
                <label className="filter-option" key={item}>
                  <input
                    type="radio"
                    name="assetType"
                    checked={type === item}
                    onChange={() => setType(item)}
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <label>Trạng thái</label>
            <div className="filter-options">
              {[
                "Tất cả",
                "Sẵn sàng",
                "Chờ bàn giao",
                "Đang sử dụng",
                "Chờ bảo trì",
                "Đang bảo trì",
                "Ngừng sử dụng",
              ].map((item) => (
                <label className="filter-option" key={item}>
                  <input
                    type="radio"
                    name="assetStatus"
                    checked={status === item}
                    onChange={() => setStatus(item)}
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>
          </div>
        </aside>
        {/* BẢNG TÀI SẢN BÊN PHẢI */}
        <section className="table-card asset-list-card">
          <div className="table-scroll">
            <table className="asset-table">
              <thead>
                <tr>
                  <th>Mã TS</th>
                  <th>Tên tài sản</th>
                  <th>Loại</th>
                  {isManager && <th>Nhóm</th>}
                  <th>Tình trạng</th>
                  <th>Trạng thái</th>
                  <th className="action-heading" aria-label="Thao tác" />
                </tr>
              </thead>
              <tbody>
                {/* filtered = tài sản sau khi lọc (state/useAppState.tsx, mục 8);
                    paged(...) chỉ lấy 15 dòng của trang đang xem */}
                {paged("assets", filtered).map((asset) => (
                  <tr key={asset.code}>
                    <td>
                      <button className="code-link" onClick={() => openAsset(asset)}>
                        {asset.code}
                      </button>
                    </td>
                    <td>
                      <b className="asset-name-link" onClick={() => openAsset(asset)}>
                        {asset.name}
                      </b>
                    </td>
                    <td>{asset.type}</td>
                    {isManager && <td>{asset.group}</td>}
                    {/* NhanTrangThai: nhãn màu theo trạng thái (components/NhanTrangThai.tsx) */}
                    <td>
                      <NhanTrangThai value={asset.condition} />
                    </td>
                    <td>
                      <NhanTrangThai value={asset.status} />
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="mini-button view" onClick={() => openAsset(asset)}>
                          <BieuTuong name="eye" size={15} />
                          Xem
                        </button>
                        {isManager && (
                          <button
                            className="mini-button edit"
                            onClick={() => setModal({ mode: "edit", asset })}
                          >
                            <BieuTuong name="edit" size={14} />
                            Sửa
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* Không có kết quả nào thì hiện thông báo trống */}
            {!filtered.length && (
              <div className="empty-state">
                <span>
                  <BieuTuong name="search" size={24} />
                </span>
                <b>Không tìm thấy tài sản phù hợp.</b>
              </div>
            )}
          </div>
          {/* Chân bảng: "Hiển thị 1–15 trên 200 tài sản" và nút chuyển trang */}
          <footer className="table-footer">
            <p>
              Hiển thị <b>{rangeText("assets", filtered.length)}</b> trên <b>{filtered.length}</b>{" "}
              tài sản
            </p>
            {pager("assets", filtered.length)}
          </footer>
        </section>
      </div>
    </>
  );
}
