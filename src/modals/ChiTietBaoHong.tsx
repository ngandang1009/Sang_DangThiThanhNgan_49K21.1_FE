// CHI TIẾT YÊU CẦU BÁO HỎNG + CÁC LẦN CẬP NHẬT BẢO TRÌ

import { useState } from "react";
import type { DamageReport } from "../data/types";
import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";

// Hộp thoại là một component nhận dữ liệu qua PROPS từ layout/CacHopThoai.tsx:
//   report – yêu cầu báo hỏng đang xem / xử lý
//   isTechnician – người dùng là Nhân viên bảo trì?
//   onClose – hàm đóng hộp thoại
//   onAccept
//   onUpdate
// Hộp thoại không tự lưu database: nó gọi hàm của cha (onSave / onSubmit / onConfirm…),
// hàm đó nằm trong state/useAppState.tsx.
export function ChiTietBaoHong({
  report,
  isTechnician = false,
  onClose,
  onAccept,
  onUpdate,
}: {
  report: DamageReport;
  isTechnician?: boolean;
  onClose: () => void;
  onAccept?: () => void;
  onUpdate?: () => void;
}) {
  // STATE riêng của hộp thoại (giá trị các ô nhập, thông báo lỗi…).
  // Chỉ tồn tại khi hộp thoại đang mở; đóng rồi mở lại sẽ về giá trị ban đầu.
  const [preview, setPreview] = useState<string | null>(null);
  // GIAO DIỆN: lớp nền mờ (modal-backdrop) phủ cả màn hình, bấm ra ngoài khung → onClose (đóng).
  // Khung hộp thoại có onMouseDown={(event) => event.stopPropagation()} để bấm bên trong không bị đóng.
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal damage-detail-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* ĐẦU HỘP THOẠI: tiêu đề + nút X đóng */}
        <div className="modal-header">
          <div>
            <span className="modal-kicker">{report.code}</span>
            <h2>Chi tiết yêu cầu báo hỏng</h2>
          </div>
          <NhanTrangThai value={report.status} />
          <button className="icon-button" onClick={onClose}>
            <BieuTuong name="close" />
          </button>
        </div>
        <div className="damage-detail-grid">
          {[
            ["Mã tài sản", report.assetCode],
            ["Tên tài sản", report.assetName],
            ["Người sử dụng hiện tại", report.currentUser || "Chưa giao"],
            ["Người tạo yêu cầu", report.creator],
            ["Thời điểm tạo", report.createdAt],
            ["Trạng thái yêu cầu", report.status],
          ].map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <b>{value}</b>
            </div>
          ))}
          {report.status !== "Chờ tiếp nhận" && (
            <>
              <div>
                <span>Người tiếp nhận</span>
                <b>{report.receivedBy}</b>
              </div>
              <div>
                <span>Thời điểm tiếp nhận</span>
                <b>{report.receivedAt}</b>
              </div>
            </>
          )}
        </div>
        <div className="damage-detail-section">
          <h3>Mô tả tình trạng hư hỏng</h3>
          <p>{report.description}</p>
        </div>
        <div className="damage-detail-section">
          <h3>Hình ảnh minh chứng</h3>
          {report.images.length ? (
            <div className="damage-evidence-grid">
              {report.images.map((image, index) => (
                <button key={`${image.slice(0, 25)}-${index}`} onClick={() => setPreview(image)}>
                  <img src={image} alt={`Ảnh minh chứng ${index + 1}`} />
                </button>
              ))}
            </div>
          ) : (
            <p>Không có hình ảnh minh chứng.</p>
          )}
        </div>
        {report.status !== "Chờ tiếp nhận" && (
          <div className="damage-detail-section">
            <h3>Các lần cập nhật kết quả</h3>
            {report.updates.length ? (
              <div className="maintenance-update-list">
                {report.updates.map((update, index) => (
                  <div key={`${update.at}-${index}`}>
                    <div>
                      <span>{update.at}</span>
                      <b>{update.technician}</b>
                      <NhanTrangThai value={update.result} />
                    </div>
                    <p>{update.content}</p>
                    <small>{update.note || "Không có ghi chú."}</small>
                  </div>
                ))}
              </div>
            ) : (
              <p>Chưa có kết quả bảo trì.</p>
            )}
          </div>
        )}
        {/* CUỐI HỘP THOẠI: các nút thao tác (Hủy / nút chính) */}
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Đóng
          </button>
          {isTechnician && report.status === "Chờ tiếp nhận" && (
            <button className="button primary" onClick={onAccept}>
              Tiếp nhận
            </button>
          )}
          {isTechnician && report.status === "Đang xử lý" && (
            <button className="button primary" onClick={onUpdate}>
              Cập nhật kết quả bảo trì
            </button>
          )}
        </div>
        {preview && (
          <div className="image-preview-backdrop" onClick={() => setPreview(null)}>
            <img src={preview} alt="Xem ảnh minh chứng" />
            <button aria-label="Đóng ảnh">
              <BieuTuong name="close" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
