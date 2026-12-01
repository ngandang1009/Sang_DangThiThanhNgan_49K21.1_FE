// KHUNG CHÍNH CỦA ỨNG DỤNG SAU KHI ĐĂNG NHẬP
//
// Bố cục:  ThanhTieuDe (tiêu đề) → MenuChinh (menu) → <main> màn hình hiện tại → CacHopThoai (hộp thoại).
// Màn hình hiện tại được chọn theo biến page, ví dụ page === "borrows" → YeuCauMuon.
// Muốn thêm màn hình mới: tạo file trong pages/, thêm 1 nhánh page === "..." ở đây và 1 mục menu.

import { ThanhTieuDe } from "./ThanhTieuDe";
import { CacHopThoai } from "./CacHopThoai";
import { MenuChinh } from "./MenuChinh";
import { ChiTietTaiSan } from "../pages/ChiTietTaiSan";
import { DanhSachTaiSan } from "../pages/DanhSachTaiSan";
import { YeuCauMuon } from "../pages/YeuCauMuon";
import { BaoHongBaoTri } from "../pages/BaoHongBaoTri";
import { DanhSachNhanVien } from "../pages/DanhSachNhanVien";
import { BanGiaoTaiSan } from "../pages/BanGiaoTaiSan";
import { TraCuuLichSu } from "../pages/TraCuuLichSu";
import { DangNhap } from "../pages/DangNhap";
import { PhanQuyenNguoiDung } from "../pages/PhanQuyenNguoiDung";
import { YeuCauChoThuHoi } from "../pages/YeuCauChoThuHoi";
import { PhieuThuHoi } from "../pages/PhieuThuHoi";
import { YeuCauTra } from "../pages/YeuCauTra";
import { useApp } from "../state/AppContext";

export function KhungUngDung() {
  // Lấy các biến cần dùng từ trạng thái chung
  const {
    page,
    selectedAsset,
    setModal,
    dataStatus,
    dataError,
    assets,
    transferHistoryRecords,
    usageHistoryRecords,
    maintenanceHistoryRecords,
    loadData,
    isAuthenticated,
    isManager,
    completeLogin,
    goToAssets,
  } = useApp();

  // Chưa đăng nhập → hiện màn hình đăng nhập; đang tải dữ liệu → hiện thông báo chờ
  if (!isAuthenticated) return <DangNhap onLogin={completeLogin} />;
  if (dataStatus !== "ready")
    return (
      <div className="data-status">
        {dataStatus === "loading" ? (
          <p>Đang tải dữ liệu từ cơ sở dữ liệu…</p>
        ) : (
          <>
            <p>Không tải được dữ liệu từ cơ sở dữ liệu.</p>
            <small>{dataError}</small>
            <button className="button primary" onClick={() => void loadData()}>
              Thử lại
            </button>
          </>
        )}
      </div>
    );

  return (
    <div className="app">
      {/* Khối "dính" trên cùng: tiêu đề + menu luôn nằm ở đầu màn hình khi cuộn lên xuống
          (CSS .app-top-bar trong index.css: position: sticky; top: 0) */}
      <div className="app-top-bar">
        <ThanhTieuDe />
        <MenuChinh />
      </div>

      {/* Chọn màn hình theo biến page (đổi bằng setPage khi bấm menu) */}
      <main>
        {page === "permissions" ? (
          <PhanQuyenNguoiDung />
        ) : page === "detail" && selectedAsset ? (
          <ChiTietTaiSan
            asset={assets.find((item) => item.code === selectedAsset.code) || selectedAsset}
            onBack={goToAssets}
            onEdit={() =>
              setModal({
                mode: "edit",
                asset: assets.find((item) => item.code === selectedAsset.code) || selectedAsset,
              })
            }
            canEdit={isManager}
            transferHistory={transferHistoryRecords}
            usageHistoryRecords={usageHistoryRecords}
            maintenanceHistoryRecords={maintenanceHistoryRecords}
          />
        ) : page === "borrows" ? (
          <YeuCauMuon />
        ) : page === "returns" ? (
          <YeuCauTra />
        ) : page === "recallCreate" ? (
          <YeuCauChoThuHoi />
        ) : page === "recallLookup" ? (
          <PhieuThuHoi />
        ) : page === "handover" ? (
          <BanGiaoTaiSan />
        ) : page === "history" ? (
          <TraCuuLichSu />
        ) : page === "damage" ? (
          <BaoHongBaoTri />
        ) : page === "employees" ? (
          <DanhSachNhanVien />
        ) : (
          <DanhSachTaiSan />
        )}
      </main>

      <CacHopThoai />
    </div>
  );
}
