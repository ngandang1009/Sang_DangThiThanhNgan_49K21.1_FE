// Kiểu dữ liệu nghiệp vụ dùng chung cho giao diện, bộ sinh dữ liệu mẫu và lớp database.

export type AppRole = "Quản lý tài sản" | "Nhân viên" | "Nhân viên bảo trì" | "Quản trị hệ thống";

export type AssetIcon = "laptop" | "monitor" | "phone" | "printer" | "box";

export type Department = {
  name: string;
  parent?: string;
  level: number;
  description: string;
};

export type Asset = {
  code: string;
  name: string;
  type: string;
  group: string;
  condition: "Tốt" | "Hư hỏng";
  status:
    | "Sẵn sàng"
    | "Chờ bàn giao"
    | "Đang sử dụng"
    | "Chờ bảo trì"
    | "Đang bảo trì"
    | "Ngừng sử dụng";
  location: string;
  user: string;
  date: string;
  price: string;
  icon: AssetIcon;
};

export type Employee = {
  code: string;
  name: string;
  department: string;
};

export type SystemUser = {
  accountId: string;
  employeeCode: string;
  username: string;
  fullName: string;
  department: string;
  role: AppRole;
  status: "Hoạt động" | "Vô hiệu hóa";
  updatedAt?: string;
  updatedBy?: string;
};

// Một lần đổi vai trò của tài khoản (bảng LICHSUPHANQUYEN)
export type RoleChange = {
  code: string;
  accountId: string;
  from: AppRole;
  to: AppRole;
  by: string;
  at: string;
};

export type BorrowStatus = "Chờ duyệt" | "Đã duyệt" | "Từ chối" | "Hoàn tất" | "Đã hủy";
export type BorrowRequest = {
  code: string;
  // creator = nhân viên mượn (người nhận tài sản)
  creator: string;
  // createdBy = người lập yêu cầu; khác creator khi Quản lý tài sản lập thay
  createdBy?: string;
  assetCode: string;
  assetName: string;
  reason: string;
  receiveDate: string;
  // "" = sử dụng lâu dài (không đăng ký ngày trả)
  returnDate: string;
  createdDate: string;
  status: BorrowStatus;
  rejectReason?: string;
  processedBy?: string;
  processedDate?: string;
};

export type HandoverStatus = "Chờ xác nhận" | "Đã xác nhận" | "Không xác nhận" | "Đã hủy";
export type HandoverSlip = {
  code: string;
  requestCode: string;
  employee: string;
  assetCode: string;
  assetName: string;
  reason: string;
  receiveDate: string;
  returnDate: string;
  createdDate: string;
  condition: "Tốt" | "Hư hỏng";
  status: HandoverStatus;
  rejectionReason?: string;
  createdBy: string;
  confirmedAt?: string;
  rejectedAt?: string;
};

export type ReturnRequest = {
  code: string;
  // creator = nhân viên đang giữ tài sản cần trả
  creator: string;
  // createdBy = người lập yêu cầu; khác creator khi Quản lý tài sản lập thay
  createdBy?: string;
  assetCode: string;
  assetName: string;
  expectedReturnDate: string;
  note: string;
  createdDate: string;
  status: "Chờ thu hồi" | "Đã hoàn tất";
};

export type RecallSlip = {
  code: string;
  requestCode: string;
  employee: string;
  assetCode: string;
  assetName: string;
  expectedReturnDate: string;
  actualReturnDate: string;
  condition: "Tốt" | "Hư hỏng";
  assetStatusAfter: "Sẵn sàng" | "Chờ bảo trì";
  note: string;
  createdBy: string;
  createdAt: string;
};

export type DamageStatus = "Chờ tiếp nhận" | "Đang xử lý" | "Hoàn tất";
export type MaintenanceUpdate = {
  id?: string;
  at: string;
  technician: string;
  result: "Hoàn tất" | "Chưa hoàn tất" | "Không sửa được";
  content: string;
  note: string;
};
export type DamageReport = {
  code: string;
  assetCode: string;
  assetName: string;
  currentUser: string;
  creator: string;
  createdAt: string;
  status: DamageStatus;
  description: string;
  images: string[];
  imageIds?: string[];
  receivedBy?: string;
  receivedAt?: string;
  updates: MaintenanceUpdate[];
};

export type TransferHistoryRecord = {
  code: string;
  type: "Bàn giao" | "Thu hồi";
  assetCode: string;
  assetName: string;
  employee: string;
  occurredAt: string;
  condition: "Tốt" | "Hư hỏng";
  createdBy: string;
};

export type UsageHistoryRecord = {
  id: string;
  assetCode: string;
  assetName: string;
  employee: string;
  startedAt: string;
  endedAt?: string;
};

export type MaintenanceHistoryRecord = {
  code: string;
  assetCode: string;
  assetName: string;
  recordedAt: string;
  status: DamageStatus;
  damageContent: string;
  result?: "Hoàn tất" | "Chưa hoàn tất" | "Không sửa được";
  resolution?: string;
  technician?: string;
  updatedAt?: string;
};

export type AppNotification = {
  id: string;
  employeeCode: string;
  content: string;
  sentAt: string;
  read: boolean;
};
