// THANH TIÊU ĐỀ TRÊN CÙNG (màu xanh đậm)
// Gồm: logo, chuông thông báo (bảng THONGBAO), ảnh đại diện và menu tài khoản (Đăng xuất).

import logo from "../assets/nineplus-logo.png";
import { BieuTuong } from "../components/BieuTuong";
import { useApp } from "../state/AppContext";
import { initials } from "../utils/format";

export function ThanhTieuDe() {
  // Lấy các biến và hàm cần dùng từ trạng thái chung (state/useAppState.tsx)
  const {
    setPage,
    role,
    setRole,
    setOpenMenu,
    notificationsOpen,
    setNotificationsOpen,
    profileOpen,
    setProfileOpen,
    showAllNotifications,
    setShowAllNotifications,
    myNotifications,
    unreadNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    setDamageStatus,
    setLogoutConfirmOpen,
    isManager,
    isTechnician,
    isAdmin,
    currentUser,
    goToAssets,
  } = useApp();

  return (
    <header className="utility-header">
      {/* LOGO: bấm để về màn hình đầu tiên của vai trò (tài sản / báo hỏng / phân quyền) */}
      <button
        className="brand-block"
        onClick={() =>
          isAdmin ? setPage("permissions") : isTechnician ? setPage("damage") : goToAssets()
        }
      >
        <div className="logo-wrap">
          <img src={logo} alt="Nine Plus Solution" />
        </div>
        <div>
          <b>Nine Plus Solution</b>
          <span>Hệ thống quản lý tài sản và thiết bị</span>
        </div>
      </button>
      {/* BÊN PHẢI: chuông thông báo + tài khoản */}
      <div className="header-actions">
        {/* CHUÔNG THÔNG BÁO (bảng THONGBAO): số đỏ = số thông báo chưa đọc (unreadNotifications).
            Bấm chuông → mở/đóng danh sách (notificationsOpen). */}
        <div className="dropdown-anchor">
          <button
            className="notification-button"
            onClick={() => {
              setNotificationsOpen(!notificationsOpen);
              setProfileOpen(false);
            }}
            aria-label="Thông báo"
          >
            <BieuTuong name="bell" size={20} />
            {unreadNotifications > 0 && (
              <span>{unreadNotifications > 99 ? "99+" : unreadNotifications}</span>
            )}
          </button>
          {/* DANH SÁCH THÔNG BÁO của người đang đăng nhập (myNotifications), mới nhất lên đầu.
              "Đánh dấu đã đọc" → markAllNotificationsRead; bấm 1 thông báo → markNotificationRead (cập nhật THONGBAO.DaDoc). */}
          {notificationsOpen && (
            <div className="dropdown notification-dropdown">
              <div className="dropdown-heading">
                <b>Thông báo</b>
                <button disabled={!unreadNotifications} onClick={markAllNotificationsRead}>
                  Đánh dấu đã đọc
                </button>
              </div>
              {!myNotifications.length && (
                <p className="notification-empty">Chưa có thông báo nào.</p>
              )}
              {/* Mặc định hiện 6 thông báo; "Xem tất cả" hiện tối đa 50. Thông báo chưa đọc có chấm xanh */}
              {myNotifications.slice(0, showAllNotifications ? 50 : 6).map((notice) => (
                <button
                  className={`notification-item${notice.read ? " read" : ""}`}
                  key={notice.id}
                  onClick={() => markNotificationRead(notice.id)}
                >
                  {!notice.read && <span className="notice-dot" />}
                  <div>
                    <b>{notice.content}</b>
                    <time>{notice.sentAt}</time>
                  </div>
                </button>
              ))}
              {myNotifications.length > 6 && (
                <button
                  className="view-all-notices"
                  onClick={() => setShowAllNotifications((value) => !value)}
                >
                  {showAllNotifications ? "Thu gọn" : "Xem tất cả thông báo"}
                </button>
              )}
            </div>
          )}
        </div>
        {/* Đường kẻ dọc ngăn cách */}
        <div className="header-separator" />
        {/* TÀI KHOẢN: ảnh đại diện (chữ viết tắt họ tên), họ tên, vai trò; bấm để mở menu tài khoản */}
        <div className="dropdown-anchor">
          <button
            className="profile"
            onClick={() => {
              setProfileOpen(!profileOpen);
              setNotificationsOpen(false);
            }}
          >
            <span className="avatar">{initials(currentUser)}</span>
            <span>
              <b>{currentUser}</b>
              <small>{role}</small>
            </span>
            <BieuTuong name="down" size={15} />
          </button>
          {/* MENU TÀI KHOẢN: thông tin người dùng + nút Đăng xuất */}
          {profileOpen && (
            <div className="dropdown profile-dropdown">
              <div className="profile-card">
                <span className="avatar large">{initials(currentUser)}</span>
                <div>
                  <b>{currentUser}</b>
                  <span>
                    {isManager
                      ? "chau.pham@nineplus.vn"
                      : isTechnician
                        ? "huy.le@nineplus.vn"
                        : isAdmin
                          ? "ha.vo@nineplus.vn"
                          : "an.nguyen@nineplus.vn"}
                  </span>
                </div>
              </div>
              {/* ⚠ "XEM VỚI VAI TRÒ": phần còn sót từ bản mẫu Figma – cho phép đổi vai trò mà không cần đăng nhập lại.
                  Khi nộp sản phẩm nên xóa cả khối <div className="prototype-role-switcher">…</div> này. */}
              <div className="prototype-role-switcher">
                <span>Xem với vai trò</span>
                {(
                  [
                    "Quản lý tài sản",
                    "Nhân viên",
                    "Nhân viên bảo trì",
                    "Quản trị hệ thống",
                  ] as const
                ).map((item) => (
                  <button
                    className={role === item ? "active" : ""}
                    key={item}
                    onClick={() => {
                      setRole(item);
                      setPage(
                        item === "Nhân viên bảo trì"
                          ? "damage"
                          : item === "Quản trị hệ thống"
                            ? "permissions"
                            : "assets",
                      );
                      if (item === "Nhân viên bảo trì") setDamageStatus("Tất cả");
                      setOpenMenu(null);
                      setProfileOpen(false);
                    }}
                  >
                    {item}
                    {role === item && <BieuTuong name="check" size={15} />}
                  </button>
                ))}
              </div>
              <button
                onClick={() => {
                  setProfileOpen(false);
                  setLogoutConfirmOpen(true);
                }}
              >
                <BieuTuong name="logout" size={17} />
                Đăng xuất
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
