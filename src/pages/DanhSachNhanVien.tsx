// DANH SÁCH NHÂN VIÊN (menu Nhân viên)
// Dữ liệu từ bảng NHANVIEN (đồng bộ từ hệ thống nhân sự, chỉ xem). Nút "Xem tài sản" mở modals/TaiSanCuaNhanVien.tsx.
//
// Màn hình lấy dữ liệu bằng useApp(); muốn sửa giao diện thì sửa phần JSX trong return (...).

import { BieuTuong } from "../components/BieuTuong";
import { useApp } from "../state/AppContext";

export function DanhSachNhanVien() {
  // Lấy các biến và hàm cần dùng từ trạng thái chung (state/useAppState.tsx)
  const {
    employeeQuery,
    setEmployeeQuery,
    setEmployeePanel,
    assets,
    paged,
    rangeText,
    pager,
    filteredEmployees,
  } = useApp();

  // Phần giao diện (JSX). Fragment <>...</> gom nhiều khối mà không thêm thẻ bọc ngoài.
  return (
    <>
      {/* Đường dẫn nhỏ phía trên tiêu đề */}
      <div className="breadcrumb">
        <b>Nhân viên</b>
      </div>
      {/* TIÊU ĐỀ + Ô TÌM KIẾM */}
      <section className="module-heading">
        <div>
          <h1>Danh sách nhân viên</h1>
          <p>Tra cứu nhân viên và tài sản đang được giao</p>
        </div>
        {/* Ô tìm kiếm "có kiểm soát": gõ chữ → setEmployeeQuery(...) → danh sách lọc lại.
            Danh sách đã lọc là filteredEmployees (tính trong state/useAppState.tsx, tìm theo mã hoặc họ tên). */}
        <label className="standalone-search">
          <BieuTuong name="search" size={18} />
          <input
            value={employeeQuery}
            onChange={(event) => setEmployeeQuery(event.target.value)}
            placeholder="Tìm theo mã hoặc họ tên nhân viên"
          />
          {/* Nút xóa (X) chỉ hiện khi đã gõ chữ */}
          {employeeQuery && (
            <button onClick={() => setEmployeeQuery("")}>
              <BieuTuong name="close" size={15} />
            </button>
          )}
        </label>
      </section>
      {/* BẢNG NHÂN VIÊN (dữ liệu bảng NHANVIEN: MaNV, HoTen, PhongBan) */}
      <section className="employee-table-card">
        <div className="table-scroll">
          <table className="employee-table">
            {/* Dòng tiêu đề cột. Muốn thêm cột: thêm <th> ở đây và <td> tương ứng trong mỗi dòng bên dưới */}
            <thead>
              <tr>
                <th>Mã NV</th>
                <th>Họ và tên</th>
                <th>Phòng ban</th>
                <th>Số tài sản đang giữ</th>
                <th className="action-heading" aria-label="Thao tác" />
              </tr>
            </thead>
            <tbody>
              {/* Mỗi nhân viên → 1 dòng <tr>. paged(...) chỉ lấy 15 nhân viên của trang đang xem.
                  Dùng { ... return (...) } thay vì ( ... ) vì cần tính thêm biến count trước khi vẽ dòng. */}
              {paged("employees", filteredEmployees).map((employee) => {
                // Đếm số tài sản nhân viên này đang giữ (tài sản có người sử dụng = tên nhân viên)
                const count = assets.filter((asset) => asset.user === employee.name).length;
                return (
                  <tr key={employee.code}>
                    <td>
                      <b>{employee.code}</b>
                    </td>
                    <td>
                      <b>{employee.name}</b>
                    </td>
                    <td>{employee.department}</td>
                    <td>
                      <span className="asset-count">{count} tài sản</span>
                    </td>
                    <td>
                      {/* Nút "Xem tài sản": setEmployeePanel(employee) → mở bảng bên phải modals/TaiSanCuaNhanVien.tsx */}
                      <div className="row-actions">
                        <button
                          className="mini-button view"
                          onClick={() => setEmployeePanel(employee)}
                        >
                          <BieuTuong name="eye" size={15} />
                          Xem tài sản
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {/* Không tìm thấy nhân viên nào → hiện thông báo trống */}
          {!filteredEmployees.length && (
            <div className="empty-state">
              <BieuTuong name="search" size={25} />
              <b>Không tìm thấy nhân viên phù hợp.</b>
            </div>
          )}
        </div>
        {/* Chân bảng: "Hiển thị 1–15 trên 200 nhân viên" + nút chuyển trang */}
        <footer className="table-footer">
          <p>
            Hiển thị <b>{rangeText("employees", filteredEmployees.length)}</b> trên{" "}
            <b>{filteredEmployees.length}</b> nhân viên
          </p>
          {pager("employees", filteredEmployees.length)}
        </footer>
      </section>
    </>
  );
}
