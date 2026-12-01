// TRẠNG THÁI VÀ XỬ LÝ NGHIỆP VỤ CỦA TOÀN BỘ ỨNG DỤNG
//
// Đây là "bộ não" của web: giữ dữ liệu, trạng thái màn hình và các hàm xử lý nghiệp vụ
// (duyệt, lập phiếu, thu hồi, báo hỏng, phân quyền...). Các màn hình trong thư mục pages/
// chỉ lo hiển thị và gọi các hàm ở đây.
//
// Khái niệm React dùng trong file:
//   - useState(giáTrịĐầu): tạo một biến trạng thái; đổi bằng hàm setXxx(...) thì giao diện vẽ lại.
//   - useMemo(() => ..., [phụThuộc]): tính lại kết quả chỉ khi phụ thuộc thay đổi (đỡ tính lặp).
//   - useEffect(() => ..., []): chạy 1 lần khi mở web (ở đây: tải dữ liệu từ database).
//   - useRef: giữ một giá trị không làm vẽ lại giao diện khi thay đổi.
//
// Hàm useAppState() trả về một đối tượng chứa tất cả biến và hàm; App.tsx đưa đối tượng này
// vào AppContext để mọi màn hình lấy ra bằng useApp().
//
// MỤC LỤC (Ctrl+F gõ "// 12." để nhảy tới mục 12).
//   1. Trạng thái chung giao diện           9. Toast, đăng nhập, đăng xuất
//   2. Dữ liệu từ database (16 bảng)        10. Phân quyền: saveUserPermissions, roleHistoryOf
//   3. Hàm ghi dữ liệu setXxx                11. Tài sản: openAsset
//   4. addHistory, notify                    12. Yêu cầu mượn: createBorrowRequest, approveBorrow, rejectBorrow
//   5. Tải dữ liệu khi mở web                13. Phiếu bàn giao: createHandover, updateSlip
//   6. Phân trang                            14. Yêu cầu trả, thu hồi: createReturnRequest, createRecallSlip
//   7. Trạng thái riêng từng màn hình        15. Báo hỏng & bảo trì: createDamageReport, acceptDamage,
//   8. Danh sách sau khi lọc / tìm kiếm          saveMaintenanceUpdate
//                                            16. Lịch sử, menu theo vai trò, danh sách người dùng

import { useEffect, useMemo, useRef, useState } from "react";
import { isDatabaseConnected, loadAll, useDatabase } from "../data/store";
import { nextCode, nowIso, todayIso } from "../data/db";
import {
  assetRow,
  assetView,
  byCode,
  borrowRow,
  borrowView,
  damageRows,
  damageViews,
  employeeView,
  maintenanceView,
  makeContext,
  newestFirst,
  notificationView,
  oldestFirst,
  recallRow,
  recallView,
  returnRow,
  returnView,
  roleChangeView,
  slipRow,
  slipView,
  transferViews,
  usageViews,
  userRow,
  userView,
} from "../data/views";
import type { LICHSUTAISAN as DBLICHSUTAISAN } from "../data/db";
import type {
  AppRole,
  Asset,
  BorrowRequest,
  DamageReport,
  Employee,
  HandoverSlip,
  MaintenanceHistoryRecord,
  MaintenanceUpdate,
  RecallSlip,
  ReturnRequest,
  RoleChange,
  SystemUser,
  TransferHistoryRecord,
  UsageHistoryRecord,
} from "../data/types";
import { PhanTrang } from "../components/PhanTrang";
import { menus } from "../layout/DanhSachMenu";
import { formatInputDate, nowDisplay, toInputDate, todayDisplay } from "../utils/format";

export function useAppState() {
  // ============================================================================================
  // 1. TRẠNG THÁI CHUNG CỦA GIAO DIỆN
  // page: màn hình đang mở; role: vai trò người đăng nhập; các biến ...Open: dropdown/hộp thoại đang mở.
  // Mỗi dòng có dạng  const [giaTri, setGiaTri] = useState(giaTriBanDau);
  // ============================================================================================
  const [page, setPage] = useState<
    | "assets"
    | "employees"
    | "detail"
    | "borrows"
    | "handover"
    | "returns"
    | "recallCreate"
    | "recallLookup"
    | "damage"
    | "history"
    | "permissions"
  >("permissions");
  const [role, setRole] = useState<AppRole>("Quản trị hệ thống");
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("Tất cả");
  const [status, setStatus] = useState("Tất cả");
  const [employeeQuery, setEmployeeQuery] = useState("");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [modal, setModal] = useState<{ mode: "edit" | "add"; asset?: Asset } | null>(null);
  const [employeePanel, setEmployeePanel] = useState<Employee | null>(null);
  const [employeeAssetDetail, setEmployeeAssetDetail] = useState<Asset | null>(null);

  // ============================================================================================
  // 2. DỮ LIỆU TỪ DATABASE (16 bảng)
  // database.db giữ nguyên dòng của các bảng; bên dưới dùng useMemo để "dịch" sang dữ liệu hiển thị
  // (tên nhân viên thay cho MaNV, ngày dd/mm/yyyy, giá có dấu chấm) và sắp xếp danh sách.
  // ============================================================================================
  // ---- Dữ liệu 16 bảng trong database. Giao diện dùng các danh sách đã "dịch" (tên, ngày dd/mm/yyyy);
  // các hàm set... chuyển ngược về dòng của bảng và tự lưu xuống database.
  const saveErrorRef = useRef<(message: string) => void>(() => {});
  const database = useDatabase((message) => saveErrorRef.current(message));
  const { db } = database;
  const [dataStatus, setDataStatus] = useState<"loading" | "ready" | "error">("loading");
  const [dataError, setDataError] = useState("");
  const [currentUserName, setCurrentUserName] = useState("");
  const [currentUserCode, setCurrentUserCode] = useState("");
  const [listPages, setListPages] = useState<Record<string, number>>({});
  const [showAllNotifications, setShowAllNotifications] = useState(false);

  const ctx = useMemo(() => makeContext(db), [db]);
  const liveCtx = () => makeContext(database.ref.current);
  // Quy tắc sắp xếp: danh mục (tài sản, nhân viên, tài khoản) theo mã tăng dần;
  // yêu cầu, phiếu, lịch sử: mới nhất lên đầu; danh sách chờ xử lý: đến hạn sớm nhất lên đầu.
  const assets = useMemo(
    () =>
      byCode(
        db.TAISAN.map((row) => assetView(row, ctx)),
        (item) => item.code,
      ),
    [db, ctx],
  );
  const employees = useMemo(() => byCode(db.NHANVIEN.map(employeeView), (item) => item.code), [db]);
  const systemUsers = useMemo(
    () =>
      byCode(
        db.TAIKHOAN.map((row) => userView(row, ctx)),
        (item) => item.employeeCode,
      ),
    [db, ctx],
  );
  // Lịch sử phân quyền (LICHSUPHANQUYEN), mới nhất lên đầu
  const roleChanges = useMemo(
    () =>
      [...db.LICHSUPHANQUYEN]
        .sort((left, right) => right.ThoiDiem.localeCompare(left.ThoiDiem))
        .map((row) => roleChangeView(row, ctx)),
    [db, ctx],
  );
  const roleHistoryOf = (accountId: string): RoleChange[] =>
    roleChanges.filter((item) => item.accountId === accountId);
  const borrowRequests = useMemo(
    () =>
      newestFirst(
        db.YEUCAUMUON.map((row) => borrowView(row, ctx)),
        (item) => item.createdDate,
        (item) => item.code,
      ),
    [db, ctx],
  );
  const handoverSlips = useMemo(() => {
    const requests = new Map(db.YEUCAUMUON.map((row) => [row.MaYCM, row]));
    return newestFirst(
      db.PHIEUBANGIAO.map((row) => slipView(row, ctx, requests)),
      (item) => item.createdDate,
      (item) => item.code,
    );
  }, [db, ctx]);
  const returnRequests = useMemo(
    () =>
      newestFirst(
        db.YEUCAUTRA.map((row) => returnView(row, ctx)),
        (item) => item.createdDate,
        (item) => item.code,
      ),
    [db, ctx],
  );
  const recallSlips = useMemo(() => {
    const returns = new Map(db.YEUCAUTRA.map((row) => [row.MaYCT, row]));
    return newestFirst(
      db.PHIEUTHUHOI.map((row) => recallView(row, ctx, returns)),
      (item) => item.createdAt,
      (item) => item.code,
    );
  }, [db, ctx]);
  const damageReports = useMemo(
    () =>
      newestFirst(
        damageViews(db, ctx),
        (item) => item.createdAt,
        (item) => item.code,
      ),
    [db, ctx],
  );
  const transferHistoryRecords = useMemo(
    () =>
      newestFirst(
        transferViews(db, ctx),
        (item) => item.occurredAt,
        (item) => item.code,
      ),
    [db, ctx],
  );
  const usageHistoryRecords = useMemo(
    () =>
      newestFirst(
        usageViews(db, ctx),
        (item) => item.startedAt,
        (item) => item.id,
      ),
    [db, ctx],
  );
  const maintenanceHistoryRecords = useMemo(
    () => damageReports.map(maintenanceView),
    [damageReports],
  );
  const myNotifications = useMemo(
    () =>
      db.THONGBAO.filter((row) => row.MaNV === currentUserCode)
        .sort((a, b) => b.ThoiDiemGui.localeCompare(a.ThoiDiemGui))
        .map(notificationView),
    [db, currentUserCode],
  );
  const unreadNotifications = myNotifications.filter((notice) => !notice.read).length;

  // ============================================================================================
  // 3. CÁC HÀM GHI DỮ LIỆU (setAssets, setBorrowRequests, ...)
  // Cách dùng giống setState: setBorrowRequests((ds) => [yeuCauMoi, ...ds]).
  // Bên trong: đổi dữ liệu hiển thị ngược về dòng của bảng rồi database.update(...) tự lưu lên Supabase.
  // ============================================================================================
  type Setter<T> = (updater: T[] | ((current: T[]) => T[])) => void;
  const apply = <T,>(updater: T[] | ((current: T[]) => T[]), current: T[]) =>
    typeof updater === "function" ? updater(current) : updater;
  const setAssets: Setter<Asset> = (updater) => {
    const c = liveCtx();
    const next = apply(
      updater,
      database.ref.current.TAISAN.map((row) => assetView(row, c)),
    );
    database.update(
      "TAISAN",
      next.map((view) => assetRow(view, c)),
    );
  };
  const setSystemUsers: Setter<SystemUser> = (updater) => {
    const c = liveCtx();
    const previous = new Map(database.ref.current.TAIKHOAN.map((row) => [row.MaTK, row]));
    const next = apply(
      updater,
      database.ref.current.TAIKHOAN.map((row) => userView(row, c)),
    );
    database.update(
      "TAIKHOAN",
      next.map((view) => userRow(view, c, previous.get(view.accountId))),
      "Không thể lưu cấu hình phân quyền. Vui lòng thử lại.",
    );
  };
  const setBorrowRequests: Setter<BorrowRequest> = (updater) => {
    const c = liveCtx();
    const next = apply(
      updater,
      database.ref.current.YEUCAUMUON.map((row) => borrowView(row, c)),
    );
    database.update(
      "YEUCAUMUON",
      next.map((view) => borrowRow(view, c)),
    );
  };
  const setHandoverSlips: Setter<HandoverSlip> = (updater) => {
    const c = liveCtx();
    const requests = new Map(database.ref.current.YEUCAUMUON.map((row) => [row.MaYCM, row]));
    const next = apply(
      updater,
      database.ref.current.PHIEUBANGIAO.map((row) => slipView(row, c, requests)),
    );
    database.update(
      "PHIEUBANGIAO",
      next.map((view) => slipRow(view, c)),
      "Không thể lưu phiếu bàn giao. Vui lòng thử lại.",
    );
  };
  const setReturnRequests: Setter<ReturnRequest> = (updater) => {
    const c = liveCtx();
    const next = apply(
      updater,
      database.ref.current.YEUCAUTRA.map((row) => returnView(row, c)),
    );
    database.update(
      "YEUCAUTRA",
      next.map((view) => returnRow(view, c)),
    );
  };
  const setRecallSlips: Setter<RecallSlip> = (updater) => {
    const c = liveCtx();
    const returns = new Map(database.ref.current.YEUCAUTRA.map((row) => [row.MaYCT, row]));
    const next = apply(
      updater,
      database.ref.current.PHIEUTHUHOI.map((row) => recallView(row, c, returns)),
    );
    database.update(
      "PHIEUTHUHOI",
      next.map((view) => recallRow(view, c)),
    );
  };
  const setDamageReports: Setter<DamageReport> = (updater) => {
    const c = liveCtx();
    const next = apply(updater, damageViews(database.ref.current, c));
    const rows = damageRows(next, database.ref.current, c);
    database.update("YEUCAUBAOHONG", rows.reports);
    database.update("HINHANHMINHCHUNG", rows.images);
    database.update("KETQUABAOTRI", rows.results);
  };

  // ============================================================================================
  // 4. GHI LỊCH SỬ TÀI SẢN VÀ GỬI THÔNG BÁO
  // addHistory(...) thêm 1 dòng LICHSUTAISAN; notify([maNV...], noiDung) thêm dòng THONGBAO.
  // ============================================================================================
  /** Ghi một sự kiện vào LICHSUTAISAN. */
  const addHistory = ({
    NguoiThucHien,
    ...event
  }: Omit<DBLICHSUTAISAN, "MaLS" | "ThoiDiem" | "NguoiThucHien"> & { NguoiThucHien?: string }) =>
    database.update("LICHSUTAISAN", (rows) => [
      {
        MaLS: nextCode(
          "LS",
          rows.map((row) => row.MaLS),
        ),
        ThoiDiem: nowIso(),
        NguoiThucHien: NguoiThucHien || currentUserCode,
        ...event,
      },
      ...rows,
    ]);

  /** Gửi thông báo (ghi vào THONGBAO) cho danh sách mã nhân viên. */
  const notify = (employeeCodes: Array<string | null | undefined>, content: string) => {
    const targets = [...new Set(employeeCodes.filter((code): code is string => !!code))];
    if (!targets.length) return;
    database.update("THONGBAO", (rows) => {
      const codes = rows.map((row) => row.MaTB);
      const created = targets.map((MaNV) => {
        const MaTB = nextCode("TB", codes);
        codes.push(MaTB);
        return { MaTB, MaNV, NoiDung: content, ThoiDiemGui: nowIso(), DaDoc: false };
      });
      return [...created, ...rows];
    });
  };
  const codesWithRole = (roleName: AppRole) => {
    const roleCode = ctx.roleCode(roleName);
    return database.ref.current.TAIKHOAN.filter(
      (row) => row.MaVT === roleCode && row.TrangThai === "Hoạt động",
    ).map((row) => row.MaNV);
  };
  const markNotificationRead = (id: string) =>
    database.update("THONGBAO", (rows) =>
      rows.map((row) => (row.MaTB === id && !row.DaDoc ? { ...row, DaDoc: true } : row)),
    );
  const markAllNotificationsRead = () =>
    database.update("THONGBAO", (rows) =>
      rows.map((row) =>
        row.MaNV === currentUserCode && !row.DaDoc ? { ...row, DaDoc: true } : row,
      ),
    );

  // ============================================================================================
  // 5. TẢI DỮ LIỆU KHI MỞ WEB
  // useEffect(..., []) chạy một lần khi mở trang: đọc 16 bảng từ Supabase (hoặc dữ liệu mẫu).
  // ============================================================================================
  const loadData = async () => {
    setDataStatus("loading");
    try {
      database.reset(await loadAll());
      setDataStatus("ready");
    } catch (error) {
      setDataError(error instanceof Error ? error.message : String(error));
      setDataStatus("error");
    }
  };

  // Tải lại dữ liệu "êm" (không hiện màn hình chờ): dùng khi đăng nhập và khi lưu bị lỗi,
  // để giao diện luôn khớp với database (kể cả thay đổi của người dùng khác).
  const resyncData = async () => {
    if (!isDatabaseConnected) return;
    try {
      database.reset(await loadAll());
    } catch {
      // giữ nguyên dữ liệu đang có nếu không tải được
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateAsset = (code: string, changes: Partial<Asset>) =>
    setAssets((items) =>
      items.map((item) => (item.code === code ? { ...item, ...changes } : item)),
    );

  // ============================================================================================
  // 6. PHÂN TRANG (15 dòng mỗi trang)
  // paged("ten", ds) lấy các dòng của trang hiện tại; rangeText hiện "1–15"; pager vẽ nút ‹ 1 2 3 ›.
  // ============================================================================================
  /** Phân trang thật: 15 dòng mỗi trang. */
  const PAGE_SIZE = 15;
  const pageOf = (key: string, total: number) =>
    Math.min(listPages[key] || 1, Math.max(1, Math.ceil(total / PAGE_SIZE)));
  const paged = <T,>(key: string, items: T[]) => {
    const page = pageOf(key, items.length);
    return items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  };
  const rangeText = (key: string, total: number) => {
    if (!total) return "0";
    const page = pageOf(key, total);
    return `${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)}`;
  };
  const pager = (key: string, total: number) => (
    <PhanTrang
      page={pageOf(key, total)}
      totalPages={Math.max(1, Math.ceil(total / PAGE_SIZE))}
      onChange={(page) => setListPages((pages) => ({ ...pages, [key]: page }))}
    />
  );

  // ============================================================================================
  // 7. TRẠNG THÁI RIÊNG CỦA TỪNG MÀN HÌNH
  // Ô tìm kiếm, bộ lọc, khoảng ngày và hộp thoại đang mở của từng màn hình
  // (yêu cầu mượn, bàn giao, trả/thu hồi, báo hỏng, lịch sử, phân quyền).
  // ============================================================================================
  const [borrowTab, setBorrowTab] = useState("Tất cả");
  const [borrowKeyword, setBorrowKeyword] = useState("");
  const [borrowFromDate, setBorrowFromDate] = useState("");
  const [borrowToDate, setBorrowToDate] = useState("");
  const [borrowLoadError] = useState(false);
  const [borrowFormOpen, setBorrowFormOpen] = useState(false);
  const [borrowDetail, setBorrowDetail] = useState<BorrowRequest | null>(null);
  const [createSlipFor, setCreateSlipFor] = useState<BorrowRequest | null>(null);
  const [issueSlip, setIssueSlip] = useState<HandoverSlip | null>(null);
  const [viewSlip, setViewSlip] = useState<HandoverSlip | null>(null);
  const [employeeRejectSlip, setEmployeeRejectSlip] = useState<HandoverSlip | null>(null);
  const [confirmReceiveSlip, setConfirmReceiveSlip] = useState<HandoverSlip | null>(null);
  const [handoverSearch, setHandoverSearch] = useState("");
  const [handoverSection, setHandoverSection] = useState<"pending" | "slips">("pending");
  const [handoverStatus, setHandoverStatus] = useState("Tất cả");
  const [handoverFrom, setHandoverFrom] = useState("");
  const [handoverTo, setHandoverTo] = useState("");
  const [returnSearch, setReturnSearch] = useState("");
  const [returnStatus, setReturnStatus] = useState("Tất cả");
  const [returnFormOpen, setReturnFormOpen] = useState(false);
  const [returnDetail, setReturnDetail] = useState<ReturnRequest | null>(null);
  const [recallFor, setRecallFor] = useState<ReturnRequest | null>(null);
  const [pendingRecallSearch, setPendingRecallSearch] = useState("");
  const [recallSearch, setRecallSearch] = useState("");
  const [recallFrom, setRecallFrom] = useState("");
  const [recallTo, setRecallTo] = useState("");
  const [recallLoadError] = useState(false);
  const [recallDetail, setRecallDetail] = useState<RecallSlip | null>(null);
  const [damageAsset, setDamageAsset] = useState<Asset | null>(null);
  const [damageFormOpen, setDamageFormOpen] = useState(false);
  const [damageDetail, setDamageDetail] = useState<DamageReport | null>(null);
  const [acceptDamageReport, setAcceptDamageReport] = useState<DamageReport | null>(null);
  const [updateDamageReport, setUpdateDamageReport] = useState<DamageReport | null>(null);
  const [damageSearch, setDamageSearch] = useState("");
  const [damageStatus, setDamageStatus] = useState("Tất cả");
  const [damageLoadError] = useState(false);
  const [damageSearchError] = useState(false);
  const [historySection, setHistorySection] = useState<"transfer" | "usage" | "maintenance">(
    "transfer",
  );
  const [historySearch, setHistorySearch] = useState("");
  const [historyType, setHistoryType] = useState("Tất cả");
  const [historyStatus, setHistoryStatus] = useState("Tất cả");
  const [historyFrom, setHistoryFrom] = useState("");
  const [historyTo, setHistoryTo] = useState("");
  const [historySearchError] = useState(false);
  const [historyListLoadError] = useState(false);
  const [transferHistoryDetail, setTransferHistoryDetail] = useState<TransferHistoryRecord | null>(
    null,
  );
  const [usageHistoryDetail, setUsageHistoryDetail] = useState<UsageHistoryRecord | null>(null);
  const [maintenanceHistoryDetail, setMaintenanceHistoryDetail] =
    useState<MaintenanceHistoryRecord | null>(null);
  const [permissionUser, setPermissionUser] = useState<SystemUser | null>(null);
  const [permissionSearch, setPermissionSearch] = useState("");
  const [permissionRoleFilter, setPermissionRoleFilter] = useState("Tất cả");
  const [permissionStatusFilter, setPermissionStatusFilter] = useState("Tất cả");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState<"success" | "error">("success");

  // ============================================================================================
  // 8. DANH SÁCH SAU KHI LỌC / TÌM KIẾM (dùng để hiển thị trên các màn hình)
  // Ví dụ: visibleBorrowRequests = yêu cầu mượn đã lọc theo trạng thái, từ khóa và ngày.
  // isManager / isTechnician / isAdmin cho biết vai trò để ẩn/hiện chức năng.
  // ============================================================================================
  const isManager = role === "Quản lý tài sản";
  const isTechnician = role === "Nhân viên bảo trì";
  const isAdmin = role === "Quản trị hệ thống";
  const currentUser = currentUserName;
  const effectiveAssets = assets;

  const filtered = useMemo(
    () =>
      effectiveAssets.filter((asset) => {
        const matchesQuery = `${asset.code} ${asset.name}`
          .toLowerCase()
          .includes(query.toLowerCase());
        return (
          matchesQuery &&
          (type === "Tất cả" || asset.type === type) &&
          (status === "Tất cả" || asset.status === status)
        );
      }),
    [query, type, status, assets],
  );

  const filteredEmployees = useMemo(
    () =>
      employees.filter((employee) =>
        `${employee.code} ${employee.name}`.toLowerCase().includes(employeeQuery.toLowerCase()),
      ),
    [employeeQuery, employees],
  );

  const availableBorrowRequests = borrowRequests.filter(
    (request) => isManager || request.creator === currentUser,
  );
  const borrowKeywordInvalid = !!borrowKeyword && !/^[\p{L}\p{N}\s._-]+$/u.test(borrowKeyword);
  const borrowDateInvalid = !!borrowFromDate && !!borrowToDate && borrowFromDate > borrowToDate;
  const visibleBorrowRequests = availableBorrowRequests.filter((request) => {
    const matchesStatus = borrowTab === "Tất cả" || request.status === borrowTab;
    const normalizedKeyword = borrowKeyword.trim().toLowerCase();
    const matchesKeyword =
      borrowKeywordInvalid ||
      !normalizedKeyword ||
      `${request.code} ${request.assetCode} ${request.assetName} ${request.creator}`
        .toLowerCase()
        .includes(normalizedKeyword);
    const createdDate = toInputDate(request.createdDate);
    const matchesDate =
      borrowDateInvalid ||
      ((!borrowFromDate || createdDate >= borrowFromDate) &&
        (!borrowToDate || createdDate <= borrowToDate));
    return matchesStatus && matchesKeyword && matchesDate;
  });
  const requestCodesWithSlip = new Set(handoverSlips.map((slip) => slip.requestCode));
  const pendingSlipRequests = oldestFirst(
    borrowRequests.filter(
      (request) => request.status === "Đã duyệt" && !requestCodesWithSlip.has(request.code),
    ),
    (request) => request.receiveDate,
    (request) => request.code,
  );
  const normalizedHandoverSearch = handoverSearch.trim().toLowerCase();
  const visiblePendingSlipRequests = pendingSlipRequests.filter((request) =>
    `${request.code} ${request.assetCode} ${request.assetName} ${request.creator}`
      .toLowerCase()
      .includes(normalizedHandoverSearch),
  );
  const handoverDateInvalid = !!handoverFrom && !!handoverTo && handoverFrom > handoverTo;
  const visibleSlips = handoverSlips.filter((slip) => {
    const matchesSearch = `${slip.code} ${slip.assetCode} ${slip.assetName} ${slip.employee}`
      .toLowerCase()
      .includes(normalizedHandoverSearch);
    const matchesStatus = handoverStatus === "Tất cả" || slip.status === handoverStatus;
    const isoDate = toInputDate(slip.createdDate);
    return (
      matchesSearch &&
      matchesStatus &&
      (handoverDateInvalid ||
        ((!handoverFrom || isoDate >= handoverFrom) && (!handoverTo || isoDate <= handoverTo)))
    );
  });
  const employeeOwnedHandoverSlips = handoverSlips.filter((slip) => slip.employee === currentUser);
  const employeeHandoverSlips = employeeOwnedHandoverSlips
    .filter((slip) => handoverStatus === "Tất cả" || slip.status === handoverStatus)
    .sort((left, right) => {
      if (left.status === "Chờ xác nhận" && right.status !== "Chờ xác nhận") return -1;
      if (left.status !== "Chờ xác nhận" && right.status === "Chờ xác nhận") return 1;
      return 0;
    });
  const pendingReturnAssetCodes = new Set(
    returnRequests
      .filter((request) => request.status === "Chờ thu hồi")
      .map((request) => request.assetCode),
  );
  // Nhân viên: tài sản mình đang giữ. Quản lý tài sản: mọi tài sản đang giao cho nhân viên
  // (để lập yêu cầu trả thay khi nhân viên nghỉ việc, chuyển bộ phận…).
  const availableReturnAssets = effectiveAssets.filter(
    (asset) =>
      (isManager ? asset.user !== "Chưa cấp phát" : asset.user === currentUser) &&
      asset.status === "Đang sử dụng" &&
      !pendingReturnAssetCodes.has(asset.code),
  );
  const normalizedReturnSearch = returnSearch.trim().toLowerCase();
  const availableReturnRequests = returnRequests.filter(
    (request) => isManager || request.creator === currentUser,
  );
  const visibleReturnRequests = availableReturnRequests.filter((request) => {
    if (!isManager) return true;
    const matchesSearch =
      `${request.code} ${request.creator} ${request.assetCode} ${request.assetName}`
        .toLowerCase()
        .includes(normalizedReturnSearch);
    return matchesSearch && (returnStatus === "Tất cả" || request.status === returnStatus);
  });
  const requestCodesWithRecall = new Set(recallSlips.map((slip) => slip.requestCode));
  const pendingRecallRequests = oldestFirst(
    returnRequests.filter(
      (request) => request.status === "Chờ thu hồi" && !requestCodesWithRecall.has(request.code),
    ),
    (request) => request.expectedReturnDate,
    (request) => request.code,
  );
  const normalizedPendingRecallSearch = pendingRecallSearch.trim().toLowerCase();
  const visiblePendingRecallRequests = pendingRecallRequests.filter((request) =>
    `${request.code} ${request.creator} ${request.assetCode} ${request.assetName}`
      .toLowerCase()
      .includes(normalizedPendingRecallSearch),
  );
  const recallKeywordInvalid = !!recallSearch && !/^[\p{L}\p{N}\s._-]+$/u.test(recallSearch);
  const recallDateInvalid = !!recallFrom && !!recallTo && recallFrom > recallTo;
  const normalizedRecallSearch = recallSearch.trim().toLowerCase();
  const visibleRecallSlips = recallSlips.filter((slip) => {
    const matchesSearch =
      recallKeywordInvalid ||
      `${slip.code} ${slip.assetCode} ${slip.assetName} ${slip.employee}`
        .toLowerCase()
        .includes(normalizedRecallSearch);
    const createdDate = toInputDate(slip.createdAt.split(" · ")[0]);
    const matchesDate =
      recallDateInvalid ||
      ((!recallFrom || createdDate >= recallFrom) && (!recallTo || createdDate <= recallTo));
    return matchesSearch && matchesDate;
  });
  const openDamageAssetCodes = new Set(
    damageReports
      .filter((report) => report.status === "Chờ tiếp nhận" || report.status === "Đang xử lý")
      .map((report) => report.assetCode),
  );
  const availableDamageAssets = effectiveAssets.filter(
    (asset) =>
      ["Sẵn sàng", "Đang sử dụng", "Chờ bảo trì"].includes(asset.status) &&
      !openDamageAssetCodes.has(asset.code),
  );
  const damageKeywordInvalid = !!damageSearch && !/^[\p{L}\p{N}\s._-]+$/u.test(damageSearch);
  const normalizedDamageSearch = damageSearch.trim().toLowerCase();
  const visibleDamageReports = damageReports.filter((report) => {
    const matchesSearch =
      damageKeywordInvalid ||
      `${report.code} ${report.assetCode} ${report.assetName}`
        .toLowerCase()
        .includes(normalizedDamageSearch);
    return matchesSearch && (damageStatus === "Tất cả" || report.status === damageStatus);
  });
  const historyKeywordInvalid = !!historySearch && !/^[\p{L}\p{N}\s._-]+$/u.test(historySearch);
  const historyDateInvalid = !!historyFrom && !!historyTo && historyFrom > historyTo;
  const normalizedHistorySearch = historySearch.trim().toLowerCase();
  const matchesHistoryDate = (displayDate: string) => {
    if (historyDateInvalid) return true;
    const inputDate = toInputDate(displayDate.split(" · ")[0]);
    return (!historyFrom || inputDate >= historyFrom) && (!historyTo || inputDate <= historyTo);
  };
  const visibleTransferHistory = transferHistoryRecords.filter((record) => {
    const matchesSearch =
      historyKeywordInvalid ||
      `${record.code} ${record.assetCode} ${record.assetName}`
        .toLowerCase()
        .includes(normalizedHistorySearch);
    return (
      matchesSearch &&
      (historyType === "Tất cả" || record.type === historyType) &&
      matchesHistoryDate(record.occurredAt)
    );
  });
  const visibleUsageHistory = usageHistoryRecords.filter((record) => {
    const matchesSearch =
      historyKeywordInvalid ||
      `${record.assetCode} ${record.assetName} ${record.employee}`
        .toLowerCase()
        .includes(normalizedHistorySearch);
    return matchesSearch && matchesHistoryDate(record.startedAt);
  });
  const visibleMaintenanceHistory = maintenanceHistoryRecords.filter((record) => {
    const matchesSearch =
      historyKeywordInvalid ||
      `${record.code} ${record.assetCode} ${record.assetName}`
        .toLowerCase()
        .includes(normalizedHistorySearch);
    return (
      matchesSearch &&
      (historyStatus === "Tất cả" || record.status === historyStatus) &&
      matchesHistoryDate(record.recordedAt)
    );
  });

  const historyTotal =
    historySection === "transfer"
      ? visibleTransferHistory.length
      : historySection === "usage"
        ? visibleUsageHistory.length
        : visibleMaintenanceHistory.length;

  // ============================================================================================
  // 9. THÔNG BÁO NHỎ (TOAST), ĐĂNG NHẬP, ĐĂNG XUẤT
  // ============================================================================================
  // Hiện dòng thông báo nhỏ ở góc màn hình trong 2,3 giây (tone "error" = màu đỏ).
  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast(message);
    setToastTone(tone);
    setModal(null);
    window.setTimeout(() => setToast(""), 2300);
  };
  // Lưu xuống database bị lỗi: báo đỏ và tải lại dữ liệu thật để màn hình không hiện thay đổi chưa được lưu
  saveErrorRef.current = (message: string) => {
    setToast(message);
    setToastTone("error");
    window.setTimeout(() => setToast(""), 5000);
    void resyncData();
  };

  // Gọi sau khi đăng nhập thành công: lưu người dùng, chọn màn hình đầu tiên theo vai trò.
  const completeLogin = (accountRole: AppRole, fullName: string, employeeCode: string) => {
    setCurrentUserName(fullName);
    setCurrentUserCode(employeeCode);
    setShowAllNotifications(false);
    setRole(accountRole);
    setPage(
      accountRole === "Nhân viên bảo trì"
        ? "damage"
        : accountRole === "Quản trị hệ thống"
          ? "permissions"
          : "assets",
    );
    if (accountRole === "Nhân viên bảo trì") setDamageStatus("Tất cả");
    setOpenMenu(null);
    setProfileOpen(false);
    setNotificationsOpen(false);
    setIsAuthenticated(true);
    void resyncData(); // lấy dữ liệu mới nhất cho người vừa đăng nhập
  };

  // Đăng xuất: đóng các menu và quay về màn hình đăng nhập.
  const completeLogout = () => {
    try {
      const sessionEnded = true;
      if (!sessionEnded) {
        showToast("Đăng xuất không thành công. Vui lòng thử lại.", "error");
        return;
      }
      setLogoutConfirmOpen(false);
      setProfileOpen(false);
      setNotificationsOpen(false);
      try {
        setIsAuthenticated(false);
      } catch {
        showToast("Không thể chuyển đến màn hình đăng nhập. Vui lòng tải lại trang.", "error");
      }
    } catch {
      showToast("Không thể đăng xuất. Vui lòng thử lại.", "error");
    }
  };

  // ============================================================================================
  // 10. PHÂN QUYỀN NGƯỜI DÙNG (đổi vai trò = đổi TAIKHOAN.MaVT)
  // ============================================================================================
  // Lưu vai trò mới cho tài khoản; trả về chuỗi lỗi hoặc null nếu thành công.
  const saveUserPermissions = (user: SystemUser, nextRole: AppRole): string | null => {
    const current = systemUsers.find((item) => item.username === user.username);
    if (!current) return "Không tìm thấy thông tin người dùng. Vui lòng tải lại danh sách.";
    try {
      // Đổi sang vai trò khác thì ghi thêm 1 dòng LICHSUPHANQUYEN (ai đổi, từ vai trò nào sang vai trò nào, lúc nào)
      if (current.role !== nextRole)
        database.update("LICHSUPHANQUYEN", (rows) => [
          {
            MaLSPQ: nextCode(
              "PQ",
              rows.map((row) => row.MaLSPQ),
            ),
            MaTK: current.accountId,
            MaVTCu: ctx.roleCode(current.role),
            MaVTMoi: ctx.roleCode(nextRole),
            NguoiThucHien: currentUserCode,
            ThoiDiem: nowIso(),
          },
          ...rows,
        ]);
      setSystemUsers((items) =>
        items.map((item) =>
          item.username === user.username
            ? {
                ...item,
                role: nextRole,
                updatedAt: nowDisplay().replace(" · ", " "),
                updatedBy: currentUser,
              }
            : item,
        ),
      );
      setPermissionUser(null);
      showToast("Cập nhật phân quyền người dùng thành công.");
      return null;
    } catch {
      return "Không thể lưu cấu hình phân quyền. Vui lòng thử lại.";
    }
  };

  // ============================================================================================
  // 11. TÀI SẢN
  // ============================================================================================
  const goToAssets = () => {
    setPage("assets");
    setQuery("");
    setOpenMenu(null);
  };

  // Bấm "Xem" tài sản: quản lý mở trang chi tiết, nhân viên mở hộp thoại.
  const openAsset = (asset: Asset) => {
    try {
      if (isManager) {
        setSelectedAsset(asset);
        setPage("detail");
      } else setEmployeeAssetDetail(asset);
    } catch {
      showToast("Không thể tải thông tin tài sản. Vui lòng thử lại.");
    }
  };

  // ============================================================================================
  // 12. YÊU CẦU MƯỢN: tạo → duyệt (BR15) / từ chối
  // ============================================================================================
  // Tạo yêu cầu mượn (Chờ duyệt) và báo cho các Quản lý tài sản.
  // Quản lý tài sản lập THAY nhân viên (request.creator khác người đang đăng nhập):
  // yêu cầu được duyệt ngay (Đã duyệt), tài sản chuyển Chờ bàn giao, báo cho nhân viên mượn.
  const createBorrowRequest = (
    request: Omit<BorrowRequest, "code" | "createdDate" | "status">,
  ): string | null => {
    try {
      const asset = effectiveAssets.find((item) => item.code === request.assetCode);
      if (!asset) return "Tài sản không tồn tại hoặc không hợp lệ. Vui lòng chọn tài sản khác.";
      if (asset.status !== "Sẵn sàng")
        return "Tài sản hiện không sẵn sàng để cho mượn. Vui lòng chọn tài sản khác.";
      const onBehalf = isManager && request.creator !== currentUser;
      const code = nextCode(
        "YM",
        borrowRequests.map((item) => item.code),
      );
      setBorrowRequests((items) => [
        onBehalf
          ? {
              ...request,
              code,
              createdBy: currentUser,
              createdDate: todayDisplay(),
              status: "Đã duyệt",
              processedBy: currentUser,
              processedDate: todayDisplay(),
            }
          : {
              ...request,
              code,
              createdBy: currentUser,
              createdDate: todayDisplay(),
              status: "Chờ duyệt",
            },
        ...items,
      ]);
      if (onBehalf) {
        updateAsset(request.assetCode, { status: "Chờ bàn giao" });
        notify(
          [ctx.codeOf(request.creator)],
          `${currentUser} đã lập yêu cầu mượn ${code} – ${asset.name} cho bạn; tài sản đang chờ bàn giao.`,
        );
      } else
        notify(
          codesWithRole("Quản lý tài sản"),
          `${request.creator} gửi yêu cầu mượn ${code} – ${asset.name}.`,
        );
      setBorrowFormOpen(false);
      showToast(
        onBehalf
          ? "Tạo yêu cầu mượn thay nhân viên thành công. Yêu cầu đã được duyệt."
          : "Tạo yêu cầu mượn tài sản thành công.",
      );
      return null;
    } catch {
      return "Không thể tạo yêu cầu mượn tài sản. Vui lòng thử lại sau.";
    }
  };

  // Duyệt yêu cầu mượn. BR15: kiểm tra lại tài sản ngay lúc duyệt.
  const approveBorrow = (request: BorrowRequest) => {
    // BR15: kiểm tra lại tài sản ngay lúc duyệt
    const asset = assets.find((item) => item.code === request.assetCode);
    const current = borrowRequests.find((item) => item.code === request.code);
    const approvedElsewhere = borrowRequests.some(
      (item) =>
        item.code !== request.code &&
        item.assetCode === request.assetCode &&
        item.status === "Đã duyệt",
    );
    if (!current || current.status !== "Chờ duyệt") {
      setBorrowDetail(null);
      showToast("Yêu cầu mượn đã được xử lý. Vui lòng tải lại danh sách.", "error");
      return;
    }
    if (!asset || asset.status !== "Sẵn sàng" || approvedElsewhere) {
      setBorrowDetail(null);
      showToast(
        "Không thể duyệt: tài sản không còn sẵn sàng hoặc đã thuộc một yêu cầu mượn khác đã được duyệt.",
        "error",
      );
      return;
    }
    setBorrowRequests((items) =>
      items.map((item) =>
        item.code === request.code
          ? { ...item, status: "Đã duyệt", processedBy: currentUser, processedDate: todayDisplay() }
          : item,
      ),
    );
    updateAsset(request.assetCode, { status: "Chờ bàn giao" });
    notify(
      [ctx.codeOf(request.creator)],
      `Yêu cầu mượn ${request.code} (${request.assetName}) đã được duyệt.`,
    );
    setBorrowDetail(null);
    showToast("Duyệt yêu cầu mượn thành công.");
  };

  // Từ chối yêu cầu mượn kèm lý do và báo cho người mượn.
  const rejectBorrow = (request: BorrowRequest, reason: string) => {
    setBorrowRequests((items) =>
      items.map((item) =>
        item.code === request.code
          ? {
              ...item,
              status: "Từ chối",
              rejectReason: reason,
              processedBy: currentUser,
              processedDate: todayDisplay(),
            }
          : item,
      ),
    );
    notify(
      [ctx.codeOf(request.creator)],
      `Yêu cầu mượn ${request.code} (${request.assetName}) bị từ chối: ${reason}`,
    );
    setBorrowDetail(null);
    showToast("Đã từ chối yêu cầu mượn.");
  };

  // ============================================================================================
  // 13. PHIẾU BÀN GIAO: lập phiếu (BR18), cập nhật trạng thái phiếu
  // Phần xác nhận / không xác nhận / gửi lại / hủy phiếu nằm trong layout/CacHopThoai.tsx.
  // ============================================================================================
  // Lập phiếu bàn giao từ yêu cầu Đã duyệt. BR18: mỗi yêu cầu chỉ 1 phiếu.
  const createHandover = (request: BorrowRequest, condition: "Tốt" | "Hư hỏng") => {
    // BR18: mỗi yêu cầu mượn chỉ được lập một phiếu bàn giao
    if (handoverSlips.some((item) => item.requestCode === request.code)) {
      setCreateSlipFor(null);
      showToast("Yêu cầu mượn này đã được lập phiếu bàn giao.", "error");
      return;
    }
    const slip: HandoverSlip = {
      code: nextCode(
        "BG",
        handoverSlips.map((item) => item.code),
      ),
      requestCode: request.code,
      employee: request.creator,
      assetCode: request.assetCode,
      assetName: request.assetName,
      reason: request.reason,
      receiveDate: request.receiveDate,
      returnDate: request.returnDate,
      createdDate: todayDisplay(),
      condition,
      status: "Chờ xác nhận",
      createdBy: currentUser,
    };
    setHandoverSlips((items) => [slip, ...items]);
    notify(
      [ctx.codeOf(request.creator)],
      `Phiếu bàn giao ${slip.code} cho ${request.assetName} đã được lập, vui lòng xác nhận nhận tài sản.`,
    );
    setCreateSlipFor(null);
    showToast("Lập phiếu bàn giao thành công.");
  };

  // Cập nhật một phiếu bàn giao (đổi trạng thái, lý do...) rồi đóng hộp thoại.
  const updateSlip = (slip: HandoverSlip, changes: Partial<HandoverSlip>, message: string) => {
    setHandoverSlips((items) =>
      items.map((item) => (item.code === slip.code ? { ...item, ...changes } : item)),
    );
    setIssueSlip(null);
    setEmployeeRejectSlip(null);
    showToast(message);
  };

  // ============================================================================================
  // 14. YÊU CẦU TRẢ VÀ PHIẾU THU HỒI
  // ============================================================================================
  // Nhân viên tạo yêu cầu trả cho tài sản đang giữ.
  // Quản lý tài sản tạo THAY nhân viên đang giữ tài sản (nghỉ việc, chuyển bộ phận…): báo cho nhân viên đó.
  const createReturnRequest = (
    assetCode: string,
    expectedDate: string,
    note: string,
  ): string | null => {
    if (
      returnRequests.some((item) => item.assetCode === assetCode && item.status === "Chờ thu hồi")
    )
      return "Tài sản này đã có yêu cầu trả đang chờ xử lý.";
    try {
      const asset = effectiveAssets.find((item) => item.code === assetCode);
      const onBehalf = isManager && !!asset && asset.user !== currentUser;
      if (
        !asset ||
        asset.status !== "Đang sử dụng" ||
        asset.user === "Chưa cấp phát" ||
        (!onBehalf && asset.user !== currentUser)
      )
        return "Tài sản đã thay đổi trạng thái. Vui lòng tải lại danh sách và kiểm tra lại.";
      const today = todayIso(); /* ngày hôm nay theo giờ máy (không dùng giờ UTC) */
      const request: ReturnRequest = {
        code: nextCode(
          "YT",
          returnRequests.map((item) => item.code),
        ),
        creator: asset.user,
        createdBy: currentUser,
        assetCode: asset.code,
        assetName: asset.name,
        expectedReturnDate: formatInputDate(expectedDate),
        note,
        createdDate: formatInputDate(today),
        status: "Chờ thu hồi",
      };
      setReturnRequests((items) => [request, ...items]);
      if (onBehalf)
        notify(
          [ctx.codeOf(asset.user)],
          `${currentUser} đã lập yêu cầu trả ${request.code} – ${asset.name} thay bạn${note ? ` (${note})` : ""}.`,
        );
      setReturnFormOpen(false);
      showToast(
        onBehalf
          ? "Tạo yêu cầu trả thay nhân viên thành công."
          : "Tạo yêu cầu trả tài sản thành công.",
      );
      return null;
    } catch {
      return "Không thể tạo yêu cầu trả tài sản. Vui lòng thử lại.";
    }
  };

  // Lập phiếu thu hồi: tài sản về kho, ghi lịch sử "Thu hồi".
  const createRecallSlip = (
    request: ReturnRequest,
    actualDate: string,
    condition: "Tốt" | "Hư hỏng",
    note: string,
  ): string | null => {
    const current = returnRequests.find((item) => item.code === request.code);
    if (
      !current ||
      current.status !== "Chờ thu hồi" ||
      recallSlips.some((item) => item.requestCode === request.code)
    )
      return "Yêu cầu trả tài sản này đã được lập phiếu thu hồi hoặc không còn ở trạng thái Chờ thu hồi.";
    try {
      const assetStatusAfter = condition === "Tốt" ? "Sẵn sàng" : "Chờ bảo trì";
      const slip: RecallSlip = {
        code: nextCode(
          "TH",
          recallSlips.map((item) => item.code),
        ),
        requestCode: request.code,
        employee: request.creator,
        assetCode: request.assetCode,
        assetName: request.assetName,
        expectedReturnDate: request.expectedReturnDate,
        actualReturnDate: formatInputDate(actualDate),
        condition,
        assetStatusAfter,
        note,
        createdBy: currentUser,
        createdAt: nowDisplay(),
      };
      setRecallSlips((items) => [slip, ...items]);
      addHistory({
        MaTS: slip.assetCode,
        LoaiSuKien: "Thu hồi",
        TrangThaiTruoc: "Đang sử dụng",
        TrangThaiSau: assetStatusAfter,
        NoiDung: `Thu hồi tài sản từ ${slip.employee}, tình trạng ${condition.toLowerCase()}.`,
        MaChungTu: slip.code,
        MaNVLienQuan: ctx.codeOf(slip.employee),
      });
      setReturnRequests((items) =>
        items.map((item) =>
          item.code === request.code ? { ...item, status: "Đã hoàn tất" } : item,
        ),
      );
      updateAsset(request.assetCode, {
        status: assetStatusAfter,
        condition,
        user: "Chưa cấp phát",
        location: "Kho thiết bị",
      });
      setRecallFor(null);
      // Thu hồi tài sản Hư hỏng → mở luôn form báo hỏng, tài sản chọn sẵn (giống hủy phiếu bàn giao Hư hỏng)
      if (condition === "Hư hỏng") {
        const asset = effectiveAssets.find((item) => item.code === request.assetCode);
        if (asset)
          setDamageAsset({
            ...asset,
            status: "Chờ bảo trì",
            condition: "Hư hỏng",
            user: "Chưa cấp phát",
            location: "Kho thiết bị",
          });
      }
      showToast("Lập phiếu thu hồi thành công.");
      return null;
    } catch {
      return "Không thể lập phiếu thu hồi. Vui lòng thử lại.";
    }
  };

  // ============================================================================================
  // 15. BÁO HỎNG & BẢO TRÌ: tạo yêu cầu → tiếp nhận → cập nhật kết quả
  // ============================================================================================
  const openDamageForm = (asset?: Asset | null) => {
    try {
      if (asset) setDamageAsset(asset);
      else setDamageFormOpen(true);
    } catch {
      showToast("Không thể tải biểu mẫu báo hỏng tài sản. Vui lòng thử lại.");
    }
  };

  // Tạo yêu cầu báo hỏng: tài sản Chờ bảo trì, ghi lịch sử, báo cho nhân viên bảo trì.
  const createDamageReport = (
    asset: Asset,
    description: string,
    images: string[],
  ): string | null => {
    try {
      const currentAsset = effectiveAssets.find((item) => item.code === asset.code);
      const hasOpenReport = damageReports.some(
        (report) =>
          report.assetCode === asset.code &&
          (report.status === "Chờ tiếp nhận" || report.status === "Đang xử lý"),
      );
      if (
        !currentAsset ||
        hasOpenReport ||
        !["Sẵn sàng", "Đang sử dụng", "Chờ bảo trì"].includes(currentAsset.status)
      )
        return "Không thể tạo yêu cầu báo hỏng tài sản. Vui lòng thử lại.";
      const report: DamageReport = {
        code: nextCode(
          "BH",
          damageReports.map((item) => item.code),
        ),
        assetCode: currentAsset.code,
        assetName: currentAsset.name,
        currentUser: currentAsset.user === "Chưa cấp phát" ? "Chưa giao" : currentAsset.user,
        creator: currentUser,
        createdAt: nowDisplay(),
        status: "Chờ tiếp nhận",
        description,
        images,
        updates: [],
      };
      setDamageReports((items) => [report, ...items]);
      updateAsset(asset.code, { status: "Chờ bảo trì", condition: "Hư hỏng" });
      addHistory({
        MaTS: currentAsset.code,
        LoaiSuKien: "Báo hỏng",
        TrangThaiTruoc: currentAsset.status,
        TrangThaiSau: "Chờ bảo trì",
        NoiDung: `Báo hỏng: ${description}`,
        MaChungTu: report.code,
        MaNVLienQuan: ctx.codeOf(report.currentUser),
      });
      notify(
        codesWithRole("Nhân viên bảo trì"),
        `Yêu cầu báo hỏng ${report.code} – ${currentAsset.name} (${currentAsset.code}) đang chờ tiếp nhận.`,
      );
      setDamageFormOpen(false);
      setDamageAsset(null);
      showToast("Tạo yêu cầu báo hỏng tài sản thành công.");
      return null;
    } catch {
      return "Không thể tạo yêu cầu báo hỏng tài sản. Vui lòng thử lại.";
    }
  };

  const openDamageDetail = (report: DamageReport) => {
    try {
      const current = damageReports.find((item) => item.code === report.code);
      if (!current) {
        showToast("Không tìm thấy yêu cầu báo hỏng. Vui lòng tải lại danh sách.");
        return;
      }
      setDamageDetail(current);
    } catch {
      showToast(
        isTechnician
          ? "Không thể tải thông tin yêu cầu báo hỏng. Vui lòng thử lại."
          : "Không thể tải thông tin chi tiết yêu cầu báo hỏng. Vui lòng thử lại.",
      );
    }
  };

  // Nhân viên bảo trì tiếp nhận yêu cầu: tài sản Đang bảo trì.
  const acceptDamage = (report: DamageReport) => {
    try {
      const current = damageReports.find((item) => item.code === report.code);
      if (!current || current.status !== "Chờ tiếp nhận") {
        setAcceptDamageReport(null);
        return "Yêu cầu đã được tiếp nhận hoặc không còn ở trạng thái Chờ tiếp nhận. Vui lòng tải lại danh sách.";
      }
      const accepted: DamageReport = {
        ...current,
        status: "Đang xử lý",
        receivedBy: currentUser,
        receivedAt: nowDisplay(),
      };
      setDamageReports((items) =>
        items.map((item) => (item.code === report.code ? accepted : item)),
      );
      const assetBefore = assets.find((item) => item.code === report.assetCode)?.status;
      updateAsset(report.assetCode, { status: "Đang bảo trì" });
      addHistory({
        MaTS: report.assetCode,
        LoaiSuKien: "Tiếp nhận bảo trì",
        TrangThaiTruoc: assetBefore || null,
        TrangThaiSau: "Đang bảo trì",
        NoiDung: `Tiếp nhận yêu cầu bảo trì ${report.code}.`,
        MaChungTu: report.code,
        MaNVLienQuan: ctx.codeOf(report.currentUser),
      });
      setAcceptDamageReport(null);
      setDamageDetail(null);
      showToast("Tiếp nhận yêu cầu bảo trì thành công.");
      return null;
    } catch {
      setAcceptDamageReport(null);
      return "Không thể tiếp nhận yêu cầu bảo trì. Vui lòng thử lại.";
    }
  };

  // Cập nhật kết quả bảo trì (1 dòng KETQUABAOTRI). Hoàn tất thì tài sản về Tốt.
  const saveMaintenanceUpdate = (
    report: DamageReport,
    content: string,
    result: "Hoàn tất" | "Chưa hoàn tất" | "Không sửa được",
    note: string,
  ): string | null => {
    try {
      const current = damageReports.find((item) => item.code === report.code);
      if (!current || current.status !== "Đang xử lý")
        return "Yêu cầu bảo trì đã được xử lý hoặc không còn ở trạng thái Đang xử lý. Vui lòng tải lại danh sách.";
      const update: MaintenanceUpdate = {
        at: nowDisplay(),
        technician: currentUser,
        result,
        content,
        note,
      };
      const updated: DamageReport = {
        ...current,
        // "Hoàn tất" và "Không sửa được" đều kết thúc yêu cầu; "Chưa hoàn tất" giữ Đang xử lý
        status: result === "Chưa hoàn tất" ? "Đang xử lý" : "Hoàn tất",
        updates: [...current.updates, update],
      };
      setDamageReports((items) =>
        items.map((item) => (item.code === report.code ? updated : item)),
      );
      if (result === "Hoàn tất") {
        const asset = assets.find((item) => item.code === report.assetCode);
        const holder = asset?.user;
        const nextStatus = holder && holder !== "Chưa cấp phát" ? "Đang sử dụng" : "Sẵn sàng";
        updateAsset(report.assetCode, { status: nextStatus, condition: "Tốt" });
        addHistory({
          MaTS: report.assetCode,
          LoaiSuKien: "Hoàn tất bảo trì",
          TrangThaiTruoc: asset?.status || null,
          TrangThaiSau: nextStatus,
          NoiDung: content,
          MaChungTu: report.code,
          MaNVLienQuan: ctx.codeOf(report.currentUser),
        });
      }
      // Không sửa được: tài sản Ngừng sử dụng (giữ Hư hỏng), bỏ người đang giữ, về kho;
      // ghi lịch sử và báo cho Quản lý tài sản + người đang giữ để xử lý tiếp (thanh lý, thay thế…)
      if (result === "Không sửa được") {
        const asset = assets.find((item) => item.code === report.assetCode);
        const holder = asset?.user && asset.user !== "Chưa cấp phát" ? asset.user : undefined;
        updateAsset(report.assetCode, {
          status: "Ngừng sử dụng",
          condition: "Hư hỏng",
          user: "Chưa cấp phát",
          location: "Kho thiết bị",
        });
        addHistory({
          MaTS: report.assetCode,
          LoaiSuKien: "Ngừng sử dụng",
          TrangThaiTruoc: asset?.status || null,
          TrangThaiSau: "Ngừng sử dụng",
          NoiDung: `Không sửa được: ${content}`,
          MaChungTu: report.code,
          MaNVLienQuan: ctx.codeOf(holder),
        });
        notify(
          [...codesWithRole("Quản lý tài sản"), ctx.codeOf(holder)],
          `Tài sản ${report.assetName} (${report.assetCode}) không sửa được, đã chuyển sang Ngừng sử dụng (yêu cầu ${report.code}).`,
        );
      }
      setUpdateDamageReport(null);
      setDamageDetail(null);
      showToast("Cập nhật kết quả bảo trì thành công.");
      return null;
    } catch {
      return "Không thể lưu kết quả bảo trì. Vui lòng thử lại.";
    }
  };

  // ============================================================================================
  // 16. LỊCH SỬ, MENU THEO VAI TRÒ, DANH SÁCH NGƯỜI DÙNG
  // ============================================================================================
  const openUsageHistoryDetail = (record: UsageHistoryRecord) => {
    const current = usageHistoryRecords.find((item) => item.id === record.id);
    if (!current) {
      showToast("Không tìm thấy bản ghi lịch sử. Vui lòng tải lại danh sách.");
      return;
    }
    setUsageHistoryDetail(current);
  };

  const visibleMenus = isAdmin
    ? [{ label: "Phân quyền người dùng" }]
    : isManager
      ? menus
      : isTechnician
        ? [
            { label: "Báo hỏng & bảo trì" },
            {
              label: "Tra cứu lịch sử",
              children: ["Xem lịch sử hư hỏng và bảo trì"],
            },
          ]
        : [
            { label: "Quản lý tài sản" },
            {
              label: "Quản lý yêu cầu",
              children: ["Yêu cầu mượn tài sản", "Yêu cầu trả tài sản"],
            },
            { label: "Bàn giao tài sản" },
          ];
  const normalizedPermissionSearch = permissionSearch.trim().toLowerCase();
  const filteredSystemUsers = systemUsers.filter((user) => {
    const matchesSearch = `${user.employeeCode} ${user.fullName} ${user.username}`
      .toLowerCase()
      .includes(normalizedPermissionSearch);
    return (
      matchesSearch &&
      (permissionRoleFilter === "Tất cả" || user.role === permissionRoleFilter) &&
      (permissionStatusFilter === "Tất cả" || user.status === permissionStatusFilter)
    );
  });
  const visibleSystemUsers = paged("users", filteredSystemUsers);

  // Trả về tất cả biến trạng thái và hàm xử lý để các màn hình dùng
  return {
    page,
    setPage,
    role,
    setRole,
    selectedAsset,
    setSelectedAsset,
    query,
    setQuery,
    type,
    setType,
    status,
    setStatus,
    employeeQuery,
    setEmployeeQuery,
    openMenu,
    setOpenMenu,
    notificationsOpen,
    setNotificationsOpen,
    profileOpen,
    setProfileOpen,
    modal,
    setModal,
    employeePanel,
    setEmployeePanel,
    employeeAssetDetail,
    setEmployeeAssetDetail,
    saveErrorRef,
    database,
    db,
    dataStatus,
    setDataStatus,
    dataError,
    setDataError,
    currentUserName,
    setCurrentUserName,
    currentUserCode,
    setCurrentUserCode,
    listPages,
    setListPages,
    showAllNotifications,
    setShowAllNotifications,
    ctx,
    liveCtx,
    assets,
    employees,
    systemUsers,
    borrowRequests,
    handoverSlips,
    returnRequests,
    recallSlips,
    damageReports,
    transferHistoryRecords,
    usageHistoryRecords,
    maintenanceHistoryRecords,
    myNotifications,
    unreadNotifications,
    apply,
    setAssets,
    setSystemUsers,
    setBorrowRequests,
    setHandoverSlips,
    setReturnRequests,
    setRecallSlips,
    setDamageReports,
    addHistory,
    notify,
    codesWithRole,
    markNotificationRead,
    markAllNotificationsRead,
    loadData,
    updateAsset,
    PAGE_SIZE,
    pageOf,
    paged,
    rangeText,
    pager,
    borrowTab,
    setBorrowTab,
    borrowKeyword,
    setBorrowKeyword,
    borrowFromDate,
    setBorrowFromDate,
    borrowToDate,
    setBorrowToDate,
    borrowLoadError,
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
    handoverSearch,
    setHandoverSearch,
    handoverSection,
    setHandoverSection,
    handoverStatus,
    setHandoverStatus,
    handoverFrom,
    setHandoverFrom,
    handoverTo,
    setHandoverTo,
    returnSearch,
    setReturnSearch,
    returnStatus,
    setReturnStatus,
    returnFormOpen,
    setReturnFormOpen,
    returnDetail,
    setReturnDetail,
    recallFor,
    setRecallFor,
    pendingRecallSearch,
    setPendingRecallSearch,
    recallSearch,
    setRecallSearch,
    recallFrom,
    setRecallFrom,
    recallTo,
    setRecallTo,
    recallLoadError,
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
    damageSearch,
    setDamageSearch,
    damageStatus,
    setDamageStatus,
    damageLoadError,
    damageSearchError,
    historySection,
    setHistorySection,
    historySearch,
    setHistorySearch,
    historyType,
    setHistoryType,
    historyStatus,
    setHistoryStatus,
    historyFrom,
    setHistoryFrom,
    historyTo,
    setHistoryTo,
    historySearchError,
    historyListLoadError,
    transferHistoryDetail,
    setTransferHistoryDetail,
    usageHistoryDetail,
    setUsageHistoryDetail,
    maintenanceHistoryDetail,
    setMaintenanceHistoryDetail,
    permissionUser,
    setPermissionUser,
    permissionSearch,
    setPermissionSearch,
    permissionRoleFilter,
    setPermissionRoleFilter,
    permissionStatusFilter,
    setPermissionStatusFilter,
    isAuthenticated,
    setIsAuthenticated,
    logoutConfirmOpen,
    setLogoutConfirmOpen,
    toast,
    setToast,
    toastTone,
    setToastTone,
    isManager,
    isTechnician,
    isAdmin,
    currentUser,
    effectiveAssets,
    filtered,
    filteredEmployees,
    availableBorrowRequests,
    borrowKeywordInvalid,
    borrowDateInvalid,
    visibleBorrowRequests,
    requestCodesWithSlip,
    pendingSlipRequests,
    normalizedHandoverSearch,
    visiblePendingSlipRequests,
    handoverDateInvalid,
    visibleSlips,
    employeeOwnedHandoverSlips,
    employeeHandoverSlips,
    pendingReturnAssetCodes,
    availableReturnAssets,
    normalizedReturnSearch,
    availableReturnRequests,
    visibleReturnRequests,
    requestCodesWithRecall,
    pendingRecallRequests,
    normalizedPendingRecallSearch,
    visiblePendingRecallRequests,
    recallKeywordInvalid,
    recallDateInvalid,
    normalizedRecallSearch,
    visibleRecallSlips,
    openDamageAssetCodes,
    availableDamageAssets,
    damageKeywordInvalid,
    normalizedDamageSearch,
    visibleDamageReports,
    historyKeywordInvalid,
    historyDateInvalid,
    normalizedHistorySearch,
    matchesHistoryDate,
    visibleTransferHistory,
    visibleUsageHistory,
    visibleMaintenanceHistory,
    historyTotal,
    showToast,
    completeLogin,
    completeLogout,
    saveUserPermissions,
    roleHistoryOf,
    goToAssets,
    openAsset,
    createBorrowRequest,
    approveBorrow,
    rejectBorrow,
    createHandover,
    updateSlip,
    createReturnRequest,
    createRecallSlip,
    openDamageForm,
    createDamageReport,
    openDamageDetail,
    acceptDamage,
    saveMaintenanceUpdate,
    openUsageHistoryDetail,
    visibleMenus,
    normalizedPermissionSearch,
    filteredSystemUsers,
    visibleSystemUsers,
  };
}

export type AppState = ReturnType<typeof useAppState>;
