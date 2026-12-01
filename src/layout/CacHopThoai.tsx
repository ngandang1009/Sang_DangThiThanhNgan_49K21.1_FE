// TẤT CẢ HỘP THOẠI (MODAL) VÀ THÔNG BÁO NHỎ (TOAST) CỦA ỨNG DỤNG
//
// Mỗi hộp thoại chỉ hiện khi biến tương ứng có giá trị, ví dụ:
//     {borrowDetail && <ChiTietYeuCauMuon ... />}
// nghĩa là: nếu borrowDetail khác null thì vẽ hộp thoại chi tiết yêu cầu mượn.
// Phần giao diện bên trong từng hộp thoại nằm trong thư mục modals/.

import { nextCode } from "../data/db";
import { assetIcon } from "../data/views";
import { HopXacNhan } from "../components/HopXacNhan";
import { BieuTuong } from "../components/BieuTuong";
import { HopNhapLyDo } from "../components/HopNhapLyDo";
import { XacNhanTiepNhanBaoTri } from "../modals/XacNhanTiepNhanBaoTri";
import { FormTaiSan } from "../modals/FormTaiSan";
import { ChiTietYeuCauMuon } from "../modals/ChiTietYeuCauMuon";
import { FormYeuCauMuon } from "../modals/FormYeuCauMuon";
import { LapPhieuBanGiao } from "../modals/LapPhieuBanGiao";
import { LapPhieuThuHoi } from "../modals/LapPhieuThuHoi";
import { FormYeuCauTra } from "../modals/FormYeuCauTra";
import { ChiTietBaoHong } from "../modals/ChiTietBaoHong";
import { FormBaoHong } from "../modals/FormBaoHong";
import { ChiTietTaiSanNhanVien } from "../modals/ChiTietTaiSanNhanVien";
import { TaiSanCuaNhanVien } from "../modals/TaiSanCuaNhanVien";
import { ChiTietPhieuBanGiao } from "../modals/ChiTietPhieuBanGiao";
import { XuLyPhieuKhongXacNhan } from "../modals/XuLyPhieuKhongXacNhan";
import { ChiTietLichSu } from "../modals/ChiTietLichSu";
import { CapNhatKetQuaBaoTri } from "../modals/CapNhatKetQuaBaoTri";
import { PhanQuyenTaiKhoan } from "../modals/PhanQuyenTaiKhoan";
import { ChiTietPhieuThuHoi } from "../modals/ChiTietPhieuThuHoi";
import { ChiTietYeuCauTra } from "../modals/ChiTietYeuCauTra";
import { useApp } from "../state/AppContext";
import { nowDisplay } from "../utils/format";

export function CacHopThoai() {
  // Lấy các biến và hàm cần dùng từ trạng thái chung (state/useAppState.tsx)
  const {
    setSelectedAsset,
    roleHistoryOf,
    modal,
    setModal,
    employeePanel,
    setEmployeePanel,
    employeeAssetDetail,
    setEmployeeAssetDetail,
    currentUserCode,
    ctx,
    assets,
    employees,
    handoverSlips,
    setAssets,
    setBorrowRequests,
    addHistory,
    notify,
    codesWithRole,
    updateAsset,
    borrowFormOpen,
    setBorrowFormOpen,
    borrowDetail,
    setBorrowDetail,
    createSlipFor,
    setCreateSlipFor,
    issueSlip,
    setIssueSlip,
    viewSlip,
    setViewSlip,
    employeeRejectSlip,
    setEmployeeRejectSlip,
    confirmReceiveSlip,
    setConfirmReceiveSlip,
    returnFormOpen,
    setReturnFormOpen,
    returnDetail,
    setReturnDetail,
    recallFor,
    setRecallFor,
    recallDetail,
    setRecallDetail,
    damageAsset,
    setDamageAsset,
    damageFormOpen,
    setDamageFormOpen,
    damageDetail,
    setDamageDetail,
    acceptDamageReport,
    setAcceptDamageReport,
    updateDamageReport,
    setUpdateDamageReport,
    transferHistoryDetail,
    setTransferHistoryDetail,
    usageHistoryDetail,
    setUsageHistoryDetail,
    maintenanceHistoryDetail,
    setMaintenanceHistoryDetail,
    permissionUser,
    setPermissionUser,
    logoutConfirmOpen,
    setLogoutConfirmOpen,
    toast,
    toastTone,
    isManager,
    isTechnician,
    currentUser,
    effectiveAssets,
    availableReturnAssets,
    availableDamageAssets,
    showToast,
    completeLogout,
    saveUserPermissions,
    createBorrowRequest,
    approveBorrow,
    rejectBorrow,
    createHandover,
    updateSlip,
    createReturnRequest,
    createRecallSlip,
    createDamageReport,
    acceptDamage,
    saveMaintenanceUpdate,
  } = useApp();

  return (
    <>
      {/* Thêm / sửa tài sản. Lưu: thêm mới thì tạo mã TS kế tiếp, sửa thì cập nhật bảng TAISAN → modals/FormTaiSan.tsx */}
      {modal && (
        <FormTaiSan
          mode={modal.mode}
          asset={modal.asset}
          onClose={() => setModal(null)}
          onSave={(message, values) => {
            if (modal.mode === "edit" && modal.asset) {
              updateAsset(modal.asset.code, values);
              setSelectedAsset((current) =>
                current && current.code === modal.asset!.code ? { ...current, ...values } : current,
              );
            } else {
              setAssets((items) => [
                {
                  ...values,
                  code: nextCode(
                    "TS",
                    items.map((item) => item.code),
                  ),
                  status: values.condition === "Tốt" ? "Sẵn sàng" : "Chờ bảo trì",
                  user: "Chưa cấp phát",
                  icon: assetIcon(values.type),
                },
                ...items,
              ]);
            }
            showToast(message);
          }}
        />
      )}
      {/* Bảng bên phải: tài sản đang giao cho nhân viên (mở từ màn hình Nhân viên) → modals/TaiSanCuaNhanVien.tsx */}
      {employeePanel && (
        <TaiSanCuaNhanVien
          employee={employeePanel}
          assets={assets}
          onClose={() => setEmployeePanel(null)}
        />
      )}
      {/* Chi tiết tài sản ở giao diện nhân viên → modals/ChiTietTaiSanNhanVien.tsx */}
      {employeeAssetDetail && (
        <ChiTietTaiSanNhanVien
          asset={employeeAssetDetail}
          onClose={() => setEmployeeAssetDetail(null)}
        />
      )}
      {/* Tạo yêu cầu mượn → createBorrowRequest → modals/FormYeuCauMuon.tsx
          Quản lý tài sản được truyền thêm danh sách nhân viên để lập yêu cầu thay nhân viên */}
      {borrowFormOpen && (
        <FormYeuCauMuon
          readyAssets={effectiveAssets.filter((asset) => asset.status === "Sẵn sàng")}
          creator={currentUser}
          employees={isManager ? employees : undefined}
          onClose={() => setBorrowFormOpen(false)}
          onSubmit={createBorrowRequest}
        />
      )}
      {/* Chi tiết yêu cầu mượn, Duyệt (approveBorrow) / Từ chối (rejectBorrow) → modals/ChiTietYeuCauMuon.tsx */}
      {borrowDetail && (
        <ChiTietYeuCauMuon
          request={borrowDetail}
          isManager={isManager}
          onClose={() => setBorrowDetail(null)}
          onApprove={() => approveBorrow(borrowDetail)}
          onReject={(reason) => rejectBorrow(borrowDetail, reason)}
        />
      )}
      {/* Lập phiếu bàn giao → createHandover (BR18) → modals/LapPhieuBanGiao.tsx */}
      {createSlipFor && (
        <LapPhieuBanGiao
          request={createSlipFor}
          onClose={() => setCreateSlipFor(null)}
          onSubmit={(condition) => createHandover(createSlipFor, condition)}
        />
      )}
      {viewSlip && <ChiTietPhieuBanGiao slip={viewSlip} onClose={() => setViewSlip(null)} />}
      {/* Xử lý phiếu bị KHÔNG XÁC NHẬN: gửi lại (onResend) hoặc hủy phiếu (onCancel); cả 2 đều gửi thông báo cho nhân viên → modals/XuLyPhieuKhongXacNhan.tsx */}
      {issueSlip && (
        <XuLyPhieuKhongXacNhan
          slip={issueSlip}
          onClose={() => setIssueSlip(null)}
          onResend={(condition) => {
            updateSlip(
              issueSlip,
              {
                condition,
                status: "Chờ xác nhận",
                rejectionReason: undefined,
                rejectedAt: undefined,
              },
              "Đã gửi lại phiếu bàn giao.",
            );
            notify(
              [ctx.codeOf(issueSlip.employee)],
              `Phiếu bàn giao ${issueSlip.code} (${issueSlip.assetName}) đã được kiểm tra và gửi lại, vui lòng xác nhận nhận tài sản.`,
            );
          }}
          onCancel={(condition) => {
            // Hủy phiếu: tài sản về kho. Tình trạng Tốt → Sẵn sàng; Hư hỏng → Chờ bảo trì
            // (không cho mượn tiếp) và mở luôn form báo hỏng với tài sản chọn sẵn (UC6.4, luồng 10a).
            updateSlip(issueSlip, { condition, status: "Đã hủy" }, "Đã hủy phiếu bàn giao.");
            notify(
              [ctx.codeOf(issueSlip.employee)],
              `Phiếu bàn giao ${issueSlip.code} (${issueSlip.assetName}) đã bị hủy; yêu cầu mượn ${issueSlip.requestCode} được đóng.`,
            );
            setBorrowRequests((items) =>
              items.map((request) =>
                request.code === issueSlip.requestCode ? { ...request, status: "Đã hủy" } : request,
              ),
            );
            updateAsset(issueSlip.assetCode, {
              status: condition === "Tốt" ? "Sẵn sàng" : "Chờ bảo trì",
              condition,
            });
            if (condition === "Hư hỏng") {
              const asset = effectiveAssets.find((item) => item.code === issueSlip.assetCode);
              // Truyền trạng thái mới để form hiển thị đúng "Chờ bảo trì" (state chưa kịp cập nhật)
              if (asset) setDamageAsset({ ...asset, status: "Chờ bảo trì", condition: "Hư hỏng" });
            }
          }}
        />
      )}
      {/* Nhân viên KHÔNG XÁC NHẬN phiếu: nhập lý do → phiếu Không xác nhận, báo cho quản lý → components/HopNhapLyDo.tsx */}
      {employeeRejectSlip && (
        <HopNhapLyDo
          title="Không xác nhận nhận tài sản"
          label="Lý do không xác nhận"
          submitLabel="Gửi phản hồi"
          emptyMessage="Vui lòng nhập lý do không xác nhận."
          onClose={() => setEmployeeRejectSlip(null)}
          onSubmit={(reason) => {
            const current = handoverSlips.find((item) => item.code === employeeRejectSlip.code);
            if (!current || current.status !== "Chờ xác nhận") {
              setEmployeeRejectSlip(null);
              showToast("Phiếu bàn giao đã thay đổi trạng thái. Vui lòng tải lại thông tin.");
              return;
            }
            updateSlip(
              employeeRejectSlip,
              { status: "Không xác nhận", rejectionReason: reason, rejectedAt: nowDisplay() },
              "Đã gửi lý do không xác nhận. Vui lòng chờ quản lý tài sản kiểm tra và xử lý.",
            );
            notify(
              [ctx.codeOf(current.createdBy), ...codesWithRole("Quản lý tài sản")],
              `${currentUser} không xác nhận phiếu bàn giao ${current.code}: ${reason}`,
            );
          }}
        />
      )}
      {/* Nhân viên XÁC NHẬN ĐÃ NHẬN: phiếu Đã xác nhận, yêu cầu Hoàn tất, tài sản Đang sử dụng, ghi LICHSUTAISAN "Bàn giao" → components/HopXacNhan.tsx */}
      {confirmReceiveSlip && (
        <HopXacNhan
          title="Xác nhận đã nhận tài sản?"
          message="Bạn có chắc chắn muốn xác nhận đã nhận tài sản?"
          confirmLabel="Xác nhận"
          onClose={() => setConfirmReceiveSlip(null)}
          onConfirm={() => {
            try {
              const current = handoverSlips.find((item) => item.code === confirmReceiveSlip.code);
              if (!current || current.status !== "Chờ xác nhận") {
                setConfirmReceiveSlip(null);
                showToast("Phiếu bàn giao đã được xử lý hoặc không còn ở trạng thái chờ xác nhận.");
                return;
              }
              updateSlip(
                confirmReceiveSlip,
                { status: "Đã xác nhận", confirmedAt: nowDisplay() },
                "Xác nhận nhận tài sản thành công.",
              );
              setConfirmReceiveSlip(null);
              const holder = employees.find((item) => item.name === currentUser);
              const heldLocation = assets.find(
                (item) => item.user === currentUser && item.location !== "Kho thiết bị",
              )?.location;
              updateAsset(current.assetCode, {
                status: "Đang sử dụng",
                user: currentUser,
                location: heldLocation || holder?.department || "Kho thiết bị",
              });
              addHistory({
                MaTS: current.assetCode,
                LoaiSuKien: "Bàn giao",
                TrangThaiTruoc: "Chờ bàn giao",
                TrangThaiSau: "Đang sử dụng",
                NoiDung: `Bàn giao tài sản cho ${currentUser}.`,
                MaChungTu: current.code,
                MaNVLienQuan: currentUserCode,
                NguoiThucHien: ctx.codeOf(current.createdBy) || currentUserCode,
              });
              setBorrowRequests((items) =>
                items.map((request) =>
                  request.code === current.requestCode
                    ? { ...request, status: "Hoàn tất" }
                    : request,
                ),
              );
            } catch {
              setConfirmReceiveSlip(null);
              showToast("Không thể xác nhận nhận tài sản. Vui lòng thử lại sau.");
            }
          }}
        />
      )}
      {/* Tạo yêu cầu trả → createReturnRequest → modals/FormYeuCauTra.tsx */}
      {returnFormOpen && (
        <FormYeuCauTra
          availableAssets={availableReturnAssets}
          onBehalf={isManager}
          onClose={() => setReturnFormOpen(false)}
          onSubmit={createReturnRequest}
        />
      )}
      {/* Chi tiết yêu cầu trả → modals/ChiTietYeuCauTra.tsx */}
      {returnDetail && (
        <ChiTietYeuCauTra request={returnDetail} onClose={() => setReturnDetail(null)} />
      )}
      {/* Lập phiếu thu hồi → createRecallSlip → modals/LapPhieuThuHoi.tsx */}
      {recallFor && (
        <LapPhieuThuHoi
          request={recallFor}
          onClose={() => setRecallFor(null)}
          onSubmit={(date, condition, note) => createRecallSlip(recallFor, date, condition, note)}
        />
      )}
      {/* Chi tiết phiếu thu hồi → modals/ChiTietPhieuThuHoi.tsx */}
      {recallDetail && (
        <ChiTietPhieuThuHoi slip={recallDetail} onClose={() => setRecallDetail(null)} />
      )}
      {/* Tạo yêu cầu báo hỏng (từ nút "Tạo yêu cầu" hoặc từ một tài sản chọn sẵn) → createDamageReport → modals/FormBaoHong.tsx */}
      {(damageFormOpen || damageAsset) && (
        <FormBaoHong
          availableAssets={
            damageAsset && !availableDamageAssets.some((asset) => asset.code === damageAsset.code)
              ? [damageAsset, ...availableDamageAssets]
              : availableDamageAssets
          }
          initialAsset={damageAsset}
          onClose={() => {
            setDamageFormOpen(false);
            setDamageAsset(null);
          }}
          onSubmit={createDamageReport}
        />
      )}
      {/* Chi tiết yêu cầu báo hỏng + các lần cập nhật bảo trì → modals/ChiTietBaoHong.tsx */}
      {damageDetail && (
        <ChiTietBaoHong
          report={damageDetail}
          isTechnician={isTechnician}
          onClose={() => setDamageDetail(null)}
          onAccept={() => {
            setDamageDetail(null);
            setAcceptDamageReport(damageDetail);
          }}
          onUpdate={() => {
            setDamageDetail(null);
            setUpdateDamageReport(damageDetail);
          }}
        />
      )}
      {/* Nhân viên bảo trì tiếp nhận yêu cầu → acceptDamage → modals/XacNhanTiepNhanBaoTri.tsx */}
      {acceptDamageReport && (
        <XacNhanTiepNhanBaoTri
          report={acceptDamageReport}
          onClose={() => setAcceptDamageReport(null)}
          onConfirm={() => {
            const error = acceptDamage(acceptDamageReport);
            if (error) showToast(error);
          }}
        />
      )}
      {/* Cập nhật kết quả bảo trì → saveMaintenanceUpdate → modals/CapNhatKetQuaBaoTri.tsx */}
      {updateDamageReport && (
        <CapNhatKetQuaBaoTri
          report={updateDamageReport}
          onClose={() => setUpdateDamageReport(null)}
          onSubmit={(content, result, note) =>
            saveMaintenanceUpdate(updateDamageReport, content, result, note)
          }
        />
      )}
      {/* Chi tiết 1 bản ghi lịch sử bàn giao / thu hồi → modals/ChiTietLichSu.tsx */}
      {transferHistoryDetail && (
        <ChiTietLichSu
          section="transfer"
          record={transferHistoryDetail}
          onClose={() => setTransferHistoryDetail(null)}
        />
      )}
      {/* Chi tiết 1 bản ghi lịch sử sử dụng → modals/ChiTietLichSu.tsx */}
      {usageHistoryDetail && (
        <ChiTietLichSu
          section="usage"
          record={usageHistoryDetail}
          onClose={() => setUsageHistoryDetail(null)}
        />
      )}
      {/* Chi tiết 1 bản ghi lịch sử hư hỏng / bảo trì → modals/ChiTietLichSu.tsx */}
      {maintenanceHistoryDetail && (
        <ChiTietLichSu
          section="maintenance"
          record={maintenanceHistoryDetail}
          onClose={() => setMaintenanceHistoryDetail(null)}
        />
      )}
      {/* Phân quyền 1 tài khoản → saveUserPermissions → modals/PhanQuyenTaiKhoan.tsx */}
      {permissionUser && (
        <PhanQuyenTaiKhoan
          user={permissionUser}
          history={roleHistoryOf(permissionUser.accountId)}
          onClose={() => setPermissionUser(null)}
          onSave={saveUserPermissions}
          onError={(message) => showToast(message, "error")}
        />
      )}
      {/* Hỏi xác nhận đăng xuất → components/HopXacNhan.tsx */}
      {logoutConfirmOpen && (
        <HopXacNhan
          title="Đăng xuất"
          message="Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?"
          confirmLabel="Đăng xuất"
          onClose={() => setLogoutConfirmOpen(false)}
          onConfirm={completeLogout}
        />
      )}
      {/* TOAST: dòng thông báo nhỏ ở góc màn hình (xanh = thành công, đỏ = lỗi), tự ẩn sau vài giây */}
      {toast && (
        <div className={`toast ${toastTone === "error" ? "error" : ""}`}>
          <span>
            <BieuTuong name={toastTone === "error" ? "info" : "check"} size={15} />
          </span>
          {toast}
        </div>
      )}
    </>
  );
}
