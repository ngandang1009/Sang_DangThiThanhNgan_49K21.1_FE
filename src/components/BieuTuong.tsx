// BIỂU TƯỢNG (ICON) DẠNG SVG
// Cách dùng: <BieuTuong name="search" size={18} />
// Muốn thêm icon mới: thêm tên vào IconName và thêm hình vẽ SVG vào đối tượng paths.

export type IconName =
  | "bell"
  | "search"
  | "plus"
  | "chevron"
  | "down"
  | "close"
  | "box"
  | "laptop"
  | "monitor"
  | "phone"
  | "printer"
  | "eye"
  | "edit"
  | "logout"
  | "check"
  | "info"
  | "calendar"
  | "menu"
  | "user"
  | "lock";

// Vẽ một biểu tượng SVG theo tên. Props: name (tên trong IconName), size (cỡ, mặc định 20px).
// Dùng: <BieuTuong name="search" size={18} />
export function BieuTuong({ name, size = 20 }: { name: IconName; size?: number }) {
  // paths: bảng tra "tên biểu tượng → hình vẽ SVG". Record<IconName, ...> bắt buộc mọi tên trong IconName đều có hình.
  // Thêm biểu tượng mới: thêm tên vào IconName ở trên, rồi thêm 1 dòng hình vẽ vào đây (có thể lấy từ lucide.dev).
  const paths: Record<IconName, React.ReactNode> = {
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    down: <path d="m7 10 5 5 5-5" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    box: (
      <>
        <path d="m4 7.5 8-4 8 4-8 4-8-4Z" />
        <path d="m4 7.5 8 4 8-4v9l-8 4-8-4v-9ZM12 11.5v9" />
      </>
    ),
    laptop: (
      <>
        <rect x="4" y="4" width="16" height="12" rx="2" />
        <path d="M2 20h20M9 20h6" />
      </>
    ),
    monitor: (
      <>
        <rect x="3" y="3" width="18" height="13" rx="2" />
        <path d="M8 21h8m-4-5v5" />
      </>
    ),
    phone: (
      <>
        <rect x="6" y="2" width="12" height="20" rx="3" />
        <path d="M10 5h4m-3 14h2" />
      </>
    ),
    printer: (
      <>
        <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
        <rect x="6" y="14" width="12" height="7" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
        <circle cx="12" cy="12" r="2.5" />
      </>
    ),
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
      </>
    ),
    logout: (
      <>
        <path d="M10 17l5-5-5-5m5 5H3" />
        <path d="M14 3h6a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-6" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5m0-8h.01" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M8 3v4m8-4v4M3 10h18" />
      </>
    ),
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    lock: (
      <>
        <rect x="4" y="10" width="16" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      data-icon={name}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
