// PHÂN QUYỀN NGƯỜI DÙNG (vai trò Quản trị hệ thống)
// Danh sách tài khoản (bảng TAIKHOAN), lọc theo vai trò/trạng thái, nút "Phân quyền" mở modals/PhanQuyenTaiKhoan.tsx.
//
// Màn hình lấy dữ liệu bằng useApp(); muốn sửa giao diện thì sửa phần JSX trong return (...).

import { BieuTuong } from "../components/BieuTuong";
import { NhanVaiTro } from "../components/NhanVaiTro";
import { NhanTrangThai } from "../components/NhanTrangThai";
import { useApp } from "../state/AppContext";

export function PhanQuyenNguoiDung() {
  // Lấy các biến và hàm cần dùng từ trạng thái chung (state/useAppState.tsx)
  const {
    setPage,
    setListPages,
    systemUsers,
    rangeText,
    pager,
    setPermissionUser,
    permissionSearch,
    setPermissionSearch,
    permissionRoleFilter,
    setPermissionRoleFilter,
    permissionStatusFilter,
    setPermissionStatusFilter,
    showToast,
    filteredSystemUsers,
    visibleSystemUsers,
    pageOf,
    PAGE_SIZE,
  } = useApp();

  // Phần giao diện (JSX) – chỉ vai trò Quản trị hệ thống thấy màn hình này.
  // Danh sách tài khoản (bảng TAIKHOAN + tên nhân viên từ NHANVIEN + tên vai trò từ VAITRO),
  // lọc theo từ khóa, vai trò, trạng thái → filteredSystemUsers; trang hiện tại → visibleSystemUsers.
  return (
    <>
      {/* Đường dẫn */}
      <div className="breadcrumb">
        <button onClick={() => setPage("permissions")}>Trang chủ</button>
        <BieuTuong name="chevron" size={13} />
        <b>Phân quyền người dùng</b>
      </div>
      {/* TIÊU ĐỀ + Ô TÌM KIẾM. Mỗi lần gõ hoặc đổi bộ lọc thì đưa về trang 1:
          setListPages((pages) => ({ ...pages, users: 1 }))  – "...pages" chép các trang cũ, chỉ đổi mục users. */}
      <section className="module-heading admin-heading">
        <h1>PHÂN QUYỀN NGƯỜI DÙNG</h1>
        <label className="standalone-search permission-search">
          <BieuTuong name="search" size={18} />
          <input
            value={permissionSearch}
            onChange={(event) => {
              setPermissionSearch(event.target.value);
              setListPages((pages) => ({ ...pages, users: 1 }));
            }}
            placeholder="Tìm theo mã nhân viên, họ tên, tên đăng nhập"
            aria-label="Tìm kiếm người dùng"
          />
        </label>
      </section>
      <section className="permission-workspace">
        {/* CỘT BỘ LỌC: theo vai trò và theo trạng thái tài khoản (Hoạt động / Vô hiệu hóa) */}
        <aside className="filter-card">
          <div className="filter-header">
            <b>Bộ lọc</b>
          </div>
          <div className="filter-group">
            <label>Vai trò</label>
            <div className="filter-options">
              {[
                "Tất cả",
                "Nhân viên",
                "Quản lý tài sản",
                "Nhân viên bảo trì",
                "Quản trị hệ thống",
              ].map((item) => (
                <label className="filter-option" key={item}>
                  <input
                    type="radio"
                    name="permission-role"
                    checked={permissionRoleFilter === item}
                    onChange={() => {
                      setPermissionRoleFilter(item);
                      setListPages((pages) => ({ ...pages, users: 1 }));
                    }}
                  />
                  {item}
                </label>
              ))}
            </div>
          </div>
          <div className="filter-group last">
            <label>Trạng thái tài khoản</label>
            <div className="filter-options">
              {["Tất cả", "Hoạt động", "Vô hiệu hóa"].map((item) => (
                <label className="filter-option" key={item}>
                  <input
                    type="radio"
                    name="permission-status"
                    checked={permissionStatusFilter === item}
                    onChange={() => {
                      setPermissionStatusFilter(item);
                      setListPages((pages) => ({ ...pages, users: 1 }));
                    }}
                  />
                  {item}
                </label>
              ))}
            </div>
          </div>
        </aside>
        {/* BẢNG NGƯỜI DÙNG */}
        <section className="flow-card user-list-card">
          <div className="table-scroll">
            <table className="user-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Mã NV</th>
                  <th>Họ và tên</th>
                  <th>Tên đăng nhập</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {/* Mỗi tài khoản → 1 dòng. index = vị trí trong trang (0, 1, 2…);
                    STT = (trang - 1) × 15 + index + 1 để trang 2 bắt đầu từ 16. */}
                {visibleSystemUsers.map((user, index) => (
                  <tr key={user.username}>
                    <td>
                      {(pageOf("users", filteredSystemUsers.length) - 1) * PAGE_SIZE + index + 1}
                    </td>
                    <td>
                      <b className="username-cell">{user.employeeCode}</b>
                    </td>
                    <td>
                      <b className="user-fullname">{user.fullName}</b>
                    </td>
                    <td>{user.username}</td>
                    <td>
                      {/* Nhãn vai trò (components/NhanVaiTro.tsx) */}
                      <NhanVaiTro role={user.role} />
                    </td>
                    <td>
                      <NhanTrangThai value={user.status} />
                    </td>
                    <td>
                      {/* Nút "Phân quyền": tìm lại tài khoản mới nhất trong systemUsers rồi setPermissionUser(...)
                          → mở hộp thoại modals/PhanQuyenTaiKhoan.tsx. Lưu vai trò mới = sửa cột TAIKHOAN.MaVT trong database. */}
                      <button
                        className="mini-button edit permission-button"
                        onClick={() => {
                          const current = systemUsers.find(
                            (item) => item.username === user.username,
                          );
                          if (!current) {
                            showToast(
                              "Không tìm thấy thông tin người dùng. Vui lòng tải lại danh sách.",
                              "error",
                            );
                            return;
                          }
                          setPermissionUser(current);
                        }}
                      >
                        <BieuTuong name="edit" size={14} />
                        Phân quyền
                      </button>
                    </td>
                  </tr>
                ))}
                {/* Không có tài khoản nào phù hợp bộ lọc → 1 dòng thông báo chiếm cả 7 cột */}
                {!visibleSystemUsers.length && (
                  <tr>
                    <td colSpan={7} className="permission-no-results">
                      Không tìm thấy người dùng phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {/* Chân bảng: số dòng + nút chuyển trang */}
          <footer className="table-footer">
            <p>
              Hiển thị <b>{rangeText("users", filteredSystemUsers.length)}</b> trên{" "}
              <b>{filteredSystemUsers.length}</b> người dùng
            </p>
            {pager("users", filteredSystemUsers.length)}
          </footer>
        </section>
      </section>
    </>
  );
}
