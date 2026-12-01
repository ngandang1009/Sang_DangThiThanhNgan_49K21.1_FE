// CHI TIẾT YÊU CẦU MƯỢN + NÚT DUYỆT / TỪ CHỐI
// Quản lý tài sản thấy nút Duyệt / Từ chối khi yêu cầu đang Chờ duyệt.

import { useState } from "react";
import type { BorrowRequest } from "../data/types";
import { HopXacNhan } from "../components/HopXacNhan";
import { BieuTuong } from "../components/BieuTuong";
import { HopNhapLyDo } from "../components/HopNhapLyDo";
import { NhanTrangThai } from "../components/NhanTrangThai";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   request – yêu cầu đang xem / xử lý
//   isManager – người dùng là Quản lý tài sản?
//   onClose – hàm đóng hộp thoại
//   onApprove – hàm Duyệt
//   onReject – hàm Từ chối (kèm lý do)
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function ChiTietYeuCauMuon({
  request,
  isManager,
  onClose,
  onApprove,
  onReject,
}: {
  request: BorrowRequest;
  isManager: boolean;
  onClose: () => void;
  onApprove: () => void;
  onReject: (reason: string) => void;
}) {
  // STATE riêng của hộp thoại (giá trị các ô nhập, thông báo lỗi…).
  // Chỉ tồn tại khi hộp thoại đang mở; đóng rồi mở lại sẽ về giá trị ban đầu.
  // action: đang mở hộp xác nhận Duyệt ("approve") hay hộp nhập lý do Từ chối ("reject"), null = không mở
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  // Các bước của quy trình mượn – vẽ thành thanh tiến trình (timeline): bước đã qua được tô màu
  const steps = [
    "Tạo yêu cầu",
    request.status === "Từ chối" ? "Từ chối" : "Duyệt yêu cầu",
    "Lập phiếu",
    "Xác nhận",
  ];
  // completed = số bước đã hoàn thành, tính theo trạng thái hiện tại của yêu cầu
  const completed =
    request.status === "Chờ duyệt"
      ? 1
      : request.status === "Đã duyệt" || request.status === "Từ chối"
        ? 2
        : request.status === "Hoàn tất"
          ? 4
          : 1;
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal borrow-detail-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <div>
            <span className="modal-kicker">{request.code}</span>
            <h2>Chi tiết yêu cầu mượn</h2>
          </div>
          <button className="icon-button" onClick={onClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        <div className="request-summary-line">
          <div>
            <b>{request.assetName}</b>
            <span>{request.assetCode}</span>
          </div>
          <NhanTrangThai value={request.status} />
        </div>
        <div className="request-detail-grid">
          <div>
            <span>Người mượn</span>
            <b>{request.creator}</b>
          </div>
          {/* Yêu cầu do Quản lý tài sản lập thay nhân viên thì ghi rõ người lập */}
          {request.createdBy && request.createdBy !== request.creator && (
            <div>
              <span>Người lập thay</span>
              <b>{request.createdBy}</b>
            </div>
          )}
          <div>
            <span>Ngày tạo</span>
            <b>{request.createdDate}</b>
          </div>
          <div>
            <span>Ngày dự kiến nhận</span>
            <b>{request.receiveDate}</b>
          </div>
          <div>
            <span>Ngày dự kiến trả</span>
            <b>{request.returnDate || "Lâu dài"}</b>
          </div>
          <div className="wide">
            <span>Lý do mượn</span>
            <b>{request.reason}</b>
          </div>
          {/* Yêu cầu bị từ chối thì hiện lý do từ chối */}
          {request.rejectReason && (
            <div className="wide rejection-box">
              <span>Lý do từ chối</span>
              <b>{request.rejectReason}</b>
            </div>
          )}
        </div>
        {/* THANH TIẾN TRÌNH: Tạo yêu cầu → Duyệt yêu cầu (hoặc Từ chối) → Lập phiếu → Xác nhận */}
        <div className="timeline">
          <h3>Tiến trình xử lý</h3>
          <div>
            {steps.map((step, index) => (
              <div className={`timeline-step ${index < completed ? "done" : ""}`} key={step}>
                <span>{index < completed ? <BieuTuong name="check" size={13} /> : index + 1}</span>
                <b>{step}</b>
              </div>
            ))}
          </div>
        </div>
        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Đóng
          </button>
          {/* Nút Từ chối / Duyệt CHỈ hiện cho Quản lý tài sản và khi yêu cầu đang Chờ duyệt.
              Bấm Duyệt → hộp xác nhận → onApprove (hàm approveBorrow, có kiểm tra BR15). */}
          {isManager && request.status === "Chờ duyệt" && (
            <>
              <button className="button danger" onClick={() => setAction("reject")}>
                Từ chối
              </button>
              <button className="button primary" onClick={() => setAction("approve")}>
                Duyệt
              </button>
            </>
          )}
        </div>
        {/* Hộp xác nhận duyệt (components/HopXacNhan.tsx) */}
        {action === "approve" && (
          <HopXacNhan
            title="Duyệt yêu cầu mượn?"
            message="Sau khi duyệt, tài sản sẽ chuyển sang trạng thái Chờ bàn giao."
            confirmLabel="Xác nhận duyệt"
            onClose={() => setAction(null)}
            onConfirm={onApprove}
          />
        )}
        {/* Hộp nhập lý do từ chối (components/HopNhapLyDo.tsx) → onReject(lyDo) */}
        {action === "reject" && (
          <HopNhapLyDo
            title="Từ chối yêu cầu mượn"
            label="Lý do từ chối"
            submitLabel="Xác nhận từ chối"
            onClose={() => setAction(null)}
            onSubmit={onReject}
          />
        )}
      </section>
    </div>
  );
}
