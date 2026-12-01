// THANH PHÂN TRANG ‹ 1 2 3 ›
// Nhận vào: trang hiện tại (page), tổng số trang (totalPages), hàm đổi trang (onChange).
// Được gọi qua hàm pager(...) trong state/useAppState.tsx.

// Thanh phân trang ‹ 1 2 3 4 5 ›. Props:
//   page       – trang đang xem
//   totalPages – tổng số trang
//   onChange   – hàm gọi khi bấm sang trang khác (nhận số trang mới)
export function PhanTrang({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  // Hiện tối đa 5 nút số, cố gắng đặt trang hiện tại ở giữa.
  // Ví dụ đang ở trang 7/14 → hiện 5 6 7 8 9.
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, index) => start + index);
  return (
    <div className="pagination">
      {/* Nút lùi ‹ (bị mờ khi đang ở trang 1) */}
      <button disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ‹
      </button>
      {/* Các nút số trang; trang đang xem có lớp CSS "active" (tô màu) */}
      {pages.map((item) => (
        <button className={item === page ? "active" : ""} key={item} onClick={() => onChange(item)}>
          {item}
        </button>
      ))}
      {/* Nút tiến › (bị mờ khi đang ở trang cuối) */}
      <button disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        ›
      </button>
    </div>
  );
}
