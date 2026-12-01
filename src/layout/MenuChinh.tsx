// THANH MENU CHÍNH (màu xanh lá)
// Menu khác nhau theo vai trò: biến visibleMenus trong state/useAppState.tsx.
// Bấm một mục sẽ gọi setPage("tên-màn-hình") để đổi màn hình.

import { BieuTuong } from "../components/BieuTuong";
import { useApp } from "../state/AppContext";

export function MenuChinh() {
  // Lấy các biến và hàm cần dùng từ trạng thái chung (state/useAppState.tsx)
  const {
    page,
    setPage,
    openMenu,
    setOpenMenu,
    setListPages,
    setHandoverSection,
    setHistorySection,
    setHistorySearch,
    showToast,
    goToAssets,
    visibleMenus,
    isManager,
    isTechnician,
    borrowRequests,
    handoverSlips,
    pendingSlipRequests,
    pendingRecallRequests,
    employeeOwnedHandoverSlips,
    damageReports,
    effectiveAssets,
    openDamageAssetCodes,
  } = useApp();

  // SỐ VIỆC CẦN XỬ LÝ hiện thành chấm đỏ có số trên menu, để không bỏ sót việc:
  //   - Quản lý tài sản: yêu cầu mượn Chờ duyệt, yêu cầu chờ lập phiếu, phiếu Không xác nhận,
  //     yêu cầu chờ thu hồi, tài sản Chờ bảo trì chưa có yêu cầu báo hỏng
  //   - Nhân viên bảo trì: yêu cầu báo hỏng Chờ tiếp nhận
  //   - Nhân viên: phiếu bàn giao của mình đang Chờ xác nhận
  const todo: Record<string, number> = isManager
    ? {
        "Yêu cầu mượn tài sản": borrowRequests.filter((item) => item.status === "Chờ duyệt").length,
        "Yêu cầu chờ lập phiếu": pendingSlipRequests.length,
        "Phiếu bàn giao": handoverSlips.filter((slip) => slip.status === "Không xác nhận").length,
        "Yêu cầu chờ thu hồi": pendingRecallRequests.length,
        "Báo hỏng & bảo trì": effectiveAssets.filter(
          (asset) => asset.status === "Chờ bảo trì" && !openDamageAssetCodes.has(asset.code),
        ).length,
      }
    : isTechnician
      ? {
          "Báo hỏng & bảo trì": damageReports.filter((item) => item.status === "Chờ tiếp nhận")
            .length,
        }
      : {
          "Bàn giao tài sản": employeeOwnedHandoverSlips.filter(
            (slip) => slip.status === "Chờ xác nhận",
          ).length,
        };
  // Mục cha (có menu con) = tổng số việc của các mục con
  const countOf = (label: string, children?: string[]) =>
    (todo[label] || 0) + (children || []).reduce((sum, child) => sum + (todo[child] || 0), 0);
  const Badge = ({ value }: { value: number }) =>
    value > 0 ? <b className="nav-badge">{value > 99 ? "99+" : value}</b> : null;

  return (
    <nav className="main-nav">
      {/* visibleMenus = danh sách mục menu theo vai trò (state/useAppState.tsx mục 16):
          quản lý thấy đủ menu (layout/DanhSachMenu.ts), nhân viên / bảo trì / quản trị chỉ thấy vài mục. */}
      <div className="nav-inner">
        {visibleMenus.map((item) => {
          // active = mục menu này có đang ứng với màn hình hiện tại (page) không → tô trắng mục đó
          const active =
            (item.label === "Quản lý tài sản" && ["assets", "detail"].includes(page)) ||
            (item.label === "Nhân viên" && page === "employees") ||
            (item.label === "Quản lý yêu cầu" && ["borrows", "returns"].includes(page)) ||
            (item.label === "Quản lý bàn giao" && page === "handover") ||
            (item.label === "Quản lý thu hồi" && ["recallCreate", "recallLookup"].includes(page)) ||
            (item.label === "Báo hỏng & bảo trì" && page === "damage") ||
            (item.label === "Tra cứu lịch sử" && page === "history") ||
            (item.label === "Bàn giao tài sản" && page === "handover") ||
            (item.label === "Phân quyền người dùng" && page === "permissions");
          return (
            <div className="nav-anchor" key={item.label}>
              <button
                className={active ? "active" : ""}
                onClick={() => {
                  // BẤM MỘT MỤC MENU:
                  //   - mục không có menu con → setPage("...") đổi thẳng sang màn hình đó
                  //   - mục có menu con (children) → mở / đóng danh sách con (openMenu)
                  if (item.label === "Quản lý tài sản") goToAssets();
                  else if (item.label === "Nhân viên") {
                    setPage("employees");
                    setOpenMenu(null);
                  } else if (item.label === "Báo hỏng & bảo trì") {
                    setPage("damage");
                    setOpenMenu(null);
                  } else if (item.label === "Bàn giao tài sản") {
                    setPage("handover");
                    setOpenMenu(null);
                  } else if (item.label === "Phân quyền người dùng") {
                    setPage("permissions");
                    setListPages((pages) => ({ ...pages, users: 1 }));
                    setOpenMenu(null);
                  } else if (item.children) {
                    try {
                      setOpenMenu(openMenu === item.label ? null : item.label);
                    } catch {
                      if (item.label === "Tra cứu lịch sử")
                        showToast(
                          "Không thể mở danh mục Tra cứu lịch sử tài sản. Vui lòng thử lại.",
                        );
                    }
                  } else if (item.label === "Quản lý bàn giao") {
                    setPage("handover");
                    setOpenMenu(null);
                  } else showToast(`Màn hình “${item.label}” sẽ được thiết kế ở bước tiếp theo.`);
                }}
              >
                {item.label}
                <Badge value={countOf(item.label, item.children)} />
                {item.children && <BieuTuong name="down" size={14} />}
              </button>
              {/* DANH SÁCH CON: hiện khi mục đang được mở.
                  Bấm một mục con → chọn màn hình + mục tương ứng (ví dụ "Phiếu bàn giao" → page "handover", handoverSection "slips"). */}
              {item.children && openMenu === item.label && (
                <div className="dropdown nav-dropdown">
                  {item.children.map((child) => (
                    <button
                      key={child}
                      onClick={() => {
                        setOpenMenu(null);
                        if (child === "Yêu cầu mượn tài sản") setPage("borrows");
                        else if (child === "Yêu cầu trả tài sản") setPage("returns");
                        else if (child === "Yêu cầu chờ lập phiếu") {
                          setPage("handover");
                          setHandoverSection("pending");
                        } else if (child === "Phiếu bàn giao") {
                          setPage("handover");
                          setHandoverSection("slips");
                        } else if (child === "Yêu cầu chờ thu hồi") setPage("recallCreate");
                        else if (child === "Phiếu thu hồi") setPage("recallLookup");
                        else if (child === "Xem lịch sử bàn giao và thu hồi") {
                          setPage("history");
                          setHistorySection("transfer");
                          setHistorySearch("");
                        } else if (child === "Xem lịch sử sử dụng tài sản") {
                          setPage("history");
                          setHistorySection("usage");
                          setHistorySearch("");
                        } else if (child === "Xem lịch sử hư hỏng và bảo trì") {
                          setPage("history");
                          setHistorySection("maintenance");
                          setHistorySearch("");
                        } else showToast(`Màn hình “${child}” sẽ được thiết kế ở bước tiếp theo.`);
                      }}
                    >
                      <span>{child}</span>
                      <Badge value={todo[child] || 0} />
                      <BieuTuong name="chevron" size={14} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
