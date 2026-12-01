// YÊU CẦU CHỜ THU HỒI (menu Quản lý thu hồi → Yêu cầu chờ thu hồi)
// Các yêu cầu trả chưa có phiếu thu hồi, sắp xếp ngày dự kiến trả sớm nhất lên đầu. Nút "Lập phiếu" mở modals/LapPhieuThuHoi.tsx.
//
// Màn hình lấy dữ liệu bằng useApp(); muốn sửa giao diện thì sửa phần JSX trong return (...).

import { BieuTuong } from "../components/BieuTuong";
import { NhanTrangThai } from "../components/NhanTrangThai";
import { useApp } from "../state/AppContext";

export function YeuCauChoThuHoi() {
  // Lấy các biến và hàm cần dùng từ trạng thái chung (state/useAppState.tsx)
  const {
    paged,
    rangeText,
    pager,
    setRecallFor,
    pendingRecallSearch,
    setPendingRecallSearch,
    pendingRecallRequests,
    visiblePendingRecallRequests,
  } = useApp();

  // Phần giao diện (JSX).
  // Danh sách = các yêu cầu trả ở trạng thái "Chờ thu hồi" mà CHƯA có phiếu thu hồi (pendingRecallRequests),
  // sắp xếp ngày dự kiến trả SỚM NHẤT lên đầu (việc cần làm trước nằm trên) – xem state/useAppState.tsx mục 8.
  return (
    <>
      {/* Đường dẫn: Quản lý thu hồi › Yêu cầu chờ thu hồi */}
      <div className="breadcrumb">
        <span>Quản lý thu hồi</span>
        <BieuTuong name="chevron" size={13} />
        <b>Yêu cầu chờ thu hồi</b>
      </div>
      {/* TIÊU ĐỀ + Ô TÌM KIẾM */}
      <section className="module-heading">
        <div>
          <h1>Yêu cầu chờ thu hồi</h1>
          <p>Các yêu cầu trả tài sản đang chờ thu hồi</p>
        </div>
        {/* Gõ từ khóa → setPendingRecallSearch → lọc theo mã yêu cầu, tên/mã tài sản, người trả */}
        <label className="standalone-search">
          <BieuTuong name="search" size={18} />
          <input
            value={pendingRecallSearch}
            onChange={(event) => setPendingRecallSearch(event.target.value)}
            placeholder="Tìm theo mã yêu cầu, mã/tên tài sản hoặc tên nhân viên…"
          />
          {pendingRecallSearch && (
            <button onClick={() => setPendingRecallSearch("")} aria-label="Xóa từ khóa">
              <BieuTuong name="close" size={15} />
            </button>
          )}
        </label>
      </section>
      {/* BẢNG YÊU CẦU CHỜ THU HỒI */}
      <section className="flow-card recall-create-card">
        <div className="table-scroll">
          <table className="recall-create-table">
            <thead>
              <tr>
                <th>Mã yêu cầu trả</th>
                <th>Người trả</th>
                <th>Tài sản</th>
                <th>Ngày dự kiến trả</th>
                <th>Trạng thái</th>
                <th className="action-heading" aria-label="Thao tác" />
              </tr>
            </thead>
            <tbody>
              {/* Mỗi yêu cầu → 1 dòng (15 dòng mỗi trang) */}
              {paged("pendingRecall", visiblePendingRecallRequests).map((request) => (
                <tr key={request.code}>
                  <td>
                    <b className="code-link">{request.code}</b>
                  </td>
                  <td>{request.creator}</td>
                  <td>
                    <div className="two-line-cell">
                      <b>{request.assetName}</b>
                      <span>{request.assetCode}</span>
                    </div>
                  </td>
                  <td>{request.expectedReturnDate}</td>
                  <td>
                    <NhanTrangThai value="Chờ thu hồi" />
                  </td>
                  <td>
                    {/* Nút "Lập phiếu" → setRecallFor(request) → mở hộp thoại modals/LapPhieuThuHoi.tsx.
                        Lập phiếu xong: yêu cầu thành "Đã hoàn tất", tài sản về kho và biến mất khỏi danh sách này. */}
                    <div className="row-actions">
                      <button className="mini-button edit" onClick={() => setRecallFor(request)}>
                        <BieuTuong name="edit" size={14} />
                        Lập phiếu
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {/* Bảng trống: không còn yêu cầu nào chờ thu hồi / tìm kiếm không ra kết quả */}
          {!pendingRecallRequests.length ? (
            <div className="empty-state">
              <span>
                <BieuTuong name="box" size={24} />
              </span>
              <b>Chưa có yêu cầu trả tài sản nào đang chờ thu hồi.</b>
            </div>
          ) : !visiblePendingRecallRequests.length ? (
            <div className="empty-state">
              <span>
                <BieuTuong name="search" size={24} />
              </span>
              <b>Không tìm thấy yêu cầu chờ thu hồi phù hợp.</b>
            </div>
          ) : null}
        </div>
        {/* Chân bảng: số dòng + nút chuyển trang */}
        <footer className="table-footer">
          <p>
            Hiển thị <b>{rangeText("pendingRecall", visiblePendingRecallRequests.length)}</b> trên{" "}
            <b>{visiblePendingRecallRequests.length}</b> yêu cầu
          </p>
          {pager("pendingRecall", visiblePendingRecallRequests.length)}
        </footer>
      </section>
    </>
  );
}
