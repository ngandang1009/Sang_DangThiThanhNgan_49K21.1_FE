// HỘP THOẠI PHÂN QUYỀN NGƯỜI DÙNG
// Mở từ: Phân quyền người dùng → nút "Phân quyền". Đổi vai trò = đổi TAIKHOAN.MaVT
// và ghi 1 dòng vào LICHSUPHANQUYEN; phần "Lịch sử phân quyền" liệt kê các lần đổi trước đó.

import { useState } from "react";
import type { AppRole, RoleChange, SystemUser } from "../data/types";
import { BieuTuong } from "../components/BieuTuong";
import { NhanVaiTro } from "../components/NhanVaiTro";
import { NhanTrangThai } from "../components/NhanTrangThai";
import { getPermissionGroups } from "../utils/permissions";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   user – tài khoản đang phân quyền
//   history – các lần đổi vai trò của tài khoản này (mới nhất lên đầu)
//   onClose – hàm đóng hộp thoại
//   onSave – hàm lưu dữ liệu (cha truyền vào)
//   onError
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function PhanQuyenTaiKhoan({
  user,
  history,
  onClose,
  onSave,
  onError,
}: {
  user: SystemUser;
  history: RoleChange[];
  onClose: () => void;
  onSave: (user: SystemUser, role: AppRole) => string | null;
  onError: (message: string) => void;
}) {
  // STATE riêng của hộp thoại (giá trị các ô nhập, thông báo lỗi…).
  // Chỉ tồn tại khi hộp thoại đang mở; đóng rồi mở lại sẽ về giá trị ban đầu.
  const [selectedRole, setSelectedRole] = useState<AppRole | "">(user.role);
  const [roleError, setRoleError] = useState("");

  const changeRole = (value: string) => {
    const nextRole = value as AppRole | "";
    setSelectedRole(nextRole);
    setRoleError("");
  };

  // Chạy khi bấm nút chính: kiểm tra dữ liệu nhập → sai thì hiện lỗi,
  // đúng thì gọi hàm của component cha để lưu.
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setRoleError("");
    if (!selectedRole) {
      setRoleError("Vui lòng chọn vai trò cho người dùng.");
      return;
    }
    if (
      !["Nhân viên", "Quản lý tài sản", "Nhân viên bảo trì", "Quản trị hệ thống"].includes(
        selectedRole,
      )
    ) {
      onError("Thông tin phân quyền không hợp lệ. Vui lòng kiểm tra lại.");
      return;
    }
    try {
      const error = onSave(user, selectedRole);
      if (error) {
        setSelectedRole(user.role);
        onError(error);
      }
    } catch {
      onError("Không thể lưu cấu hình phân quyền. Vui lòng thử lại.");
    }
  };

  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop permission-backdrop" onMouseDown={onClose}>
      <form
        className="modal permission-modal"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={submit}
        noValidate
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <div>
            <span className="modal-kicker">UC10 · Quản lý phân quyền</span>
            <h2>Phân quyền người dùng</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Đóng">
            <BieuTuong name="close" />
          </button>
        </div>

        <div className="permission-modal-body">
          <section className="permission-section">
            <h3>Thông tin tài khoản</h3>
            <div className="account-readonly-grid">
              <div>
                <span>Mã nhân viên</span>
                <b>{user.employeeCode}</b>
              </div>
              <div>
                <span>Họ và tên</span>
                <b>{user.fullName}</b>
              </div>
              <div>
                <span>Phòng ban</span>
                <b>{user.department}</b>
              </div>
              <div>
                <span>Tên đăng nhập</span>
                <b>{user.username}</b>
              </div>
              <div>
                <span>Trạng thái tài khoản</span>
                <NhanTrangThai value={user.status} />
              </div>
              <div>
                <span>Vai trò hiện tại</span>
                <NhanVaiTro role={user.role} />
              </div>
            </div>
            <p className="permission-updated-note">
              Cập nhật phân quyền lần cuối:{" "}
              {user.updatedAt && user.updatedBy
                ? `${user.updatedBy} – ${user.updatedAt}`
                : "Chưa cập nhật"}
            </p>
          </section>

          {/* LỊCH SỬ PHÂN QUYỀN: mỗi dòng = 1 lần đổi vai trò (bảng LICHSUPHANQUYEN) */}
          <section className="permission-section">
            <h3>Lịch sử phân quyền</h3>
            {history.length ? (
              <ul className="role-history-list">
                {history.map((item) => (
                  <li key={item.code}>
                    <span>{item.at}</span>
                    <p>
                      {item.from} → <b>{item.to}</b>
                    </p>
                    <small>Thực hiện: {item.by}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="permission-empty">Tài khoản chưa từng được đổi vai trò.</p>
            )}
          </section>

          <section className="permission-section role-select-section">
            <label className={roleError ? "invalid" : ""}>
              <span>
                Vai trò <i>*</i>
              </span>
              <select value={selectedRole} onChange={(event) => changeRole(event.target.value)}>
                <option value="">-- Chọn vai trò --</option>
                <option>Nhân viên</option>
                <option>Quản lý tài sản</option>
                <option>Nhân viên bảo trì</option>
                <option>Quản trị hệ thống</option>
              </select>
              {roleError && <small className="permission-error role-error">{roleError}</small>}
            </label>
          </section>

          <section className="permission-section permission-list-section">
            <div className="permission-section-heading">
              <div>
                <h3>Quyền theo vai trò</h3>
                <p>Quyền được xác định theo vai trò, không chỉnh sửa riêng từng quyền.</p>
              </div>
            </div>
            <div className="permission-groups">
              {!selectedRole ? (
                <p className="permission-empty">Chưa chọn vai trò.</p>
              ) : (
                getPermissionGroups(selectedRole).map((group) => (
                  <section className="permission-group" key={group.title}>
                    <h4>{group.title}</h4>
                    {group.permissions.map((permission) => (
                      <div className="permission-item" key={permission}>
                        <span>
                          <BieuTuong name="check" size={11} />
                        </span>
                        <p>{permission}</p>
                      </div>
                    ))}
                  </section>
                ))
              )}
            </div>
          </section>
        </div>

        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button type="button" className="button secondary" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className="button primary">
            <BieuTuong name="check" size={16} />
            Lưu thay đổi
          </button>
        </div>
      </form>
    </div>
  );
}
