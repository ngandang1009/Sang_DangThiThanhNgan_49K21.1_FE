// Chuyển đổi giữa dòng trong database (16 bảng, khóa ngoại theo MaNV/MaTS…)
// và dữ liệu hiển thị trên giao diện (tên nhân viên, ngày dd/mm/yyyy, giá "38.900.000 đ").

import type * as DB from "./db";
import {
  dateTimeToIso,
  dateToIso,
  formatMoney,
  isoToDate,
  isoToDateTime,
  nextCode,
  parseMoney,
} from "./db";
import type {
  AppNotification,
  AppRole,
  Asset,
  AssetIcon,
  BorrowRequest,
  DamageReport,
  Employee,
  HandoverSlip,
  MaintenanceHistoryRecord,
  RecallSlip,
  ReturnRequest,
  RoleChange,
  SystemUser,
  TransferHistoryRecord,
  UsageHistoryRecord,
} from "./types";

export const NOT_ASSIGNED = "Chưa cấp phát";

export function assetIcon(type: string): AssetIcon {
  if (type === "Máy tính xách tay") return "laptop";
  if (type === "Màn hình") return "monitor";
  if (type === "Điện thoại" || type === "Máy tính bảng") return "phone";
  if (type === "Máy in") return "printer";
  return "box";
}

/** Tra cứu nhanh: MaNV <-> họ tên, MaTS -> tên tài sản, MaVT <-> tên vai trò */
export function makeContext(db: DB.Database) {
  const employeeByCode = new Map(db.NHANVIEN.map((row) => [row.MaNV, row]));
  const codeByName = new Map(db.NHANVIEN.map((row) => [row.HoTen, row.MaNV]));
  const assetByCode = new Map(db.TAISAN.map((row) => [row.MaTS, row]));
  const roleName = new Map(db.VAITRO.map((row) => [row.MaVT, row.TenVT as AppRole]));
  const roleCode = new Map(db.VAITRO.map((row) => [row.TenVT, row.MaVT]));
  return {
    nameOf: (code: string | null | undefined) =>
      code ? employeeByCode.get(code)?.HoTen || code : "",
    departmentOf: (code: string) => employeeByCode.get(code)?.PhongBan || "",
    codeOf: (name: string | null | undefined) => (name ? codeByName.get(name) || null : null),
    assetName: (code: string) => assetByCode.get(code)?.TenTS || code,
    roleName: (code: string) => roleName.get(code) || ("Nhân viên" as AppRole),
    roleCode: (name: string) => roleCode.get(name) || "VT04",
  };
}
export type Context = ReturnType<typeof makeContext>;

const nullIfEmpty = (value: string | undefined | null) => (value ? value : null);

// ---------------------------------------------------------------- TAISAN
export const assetView = (row: DB.TAISAN, ctx: Context): Asset => ({
  code: row.MaTS,
  name: row.TenTS,
  type: row.LoaiTS,
  group: row.NhomTS,
  condition: row.TinhTrang,
  status: row.TrangThai,
  location: row.ViTriLuuGiu,
  user: row.MaNVSuDung ? ctx.nameOf(row.MaNVSuDung) : NOT_ASSIGNED,
  date: isoToDate(row.NgayGhiNhan),
  price: formatMoney(Number(row.NguyenGia)),
  icon: assetIcon(row.LoaiTS),
});
export const assetRow = (view: Asset, ctx: Context): DB.TAISAN => ({
  MaTS: view.code,
  TenTS: view.name,
  LoaiTS: view.type,
  NhomTS: view.group,
  NgayGhiNhan: dateToIso(view.date),
  NguyenGia: parseMoney(view.price),
  ViTriLuuGiu: view.location,
  TinhTrang: view.condition,
  TrangThai: view.status,
  MaNVSuDung: view.user === NOT_ASSIGNED ? null : ctx.codeOf(view.user),
});

// ---------------------------------------------------------------- NHANVIEN, TAIKHOAN
export const employeeView = (row: DB.NHANVIEN): Employee => ({
  code: row.MaNV,
  name: row.HoTen,
  department: row.PhongBan,
});

export const userView = (row: DB.TAIKHOAN, ctx: Context): SystemUser => ({
  accountId: row.MaTK,
  employeeCode: row.MaNV,
  username: row.TenDangNhap,
  fullName: ctx.nameOf(row.MaNV),
  department: ctx.departmentOf(row.MaNV),
  role: ctx.roleName(row.MaVT),
  status: row.TrangThai,
  updatedAt: row.NgayCapNhatPQ ? isoToDateTime(row.NgayCapNhatPQ, " ") : undefined,
  updatedBy: row.NguoiCapNhatPQ ? ctx.nameOf(row.NguoiCapNhatPQ) : undefined,
});
export const userRow = (view: SystemUser, ctx: Context, previous?: DB.TAIKHOAN): DB.TAIKHOAN => ({
  MaTK: view.accountId,
  MaNV: view.employeeCode,
  MaVT: ctx.roleCode(view.role),
  TenDangNhap: view.username,
  TrangThai: view.status,
  SoLanSai: previous?.SoLanSai ?? 0,
  KhoaDen: previous?.KhoaDen ?? null,
  NguoiCapNhatPQ: ctx.codeOf(view.updatedBy),
  NgayCapNhatPQ: view.updatedAt ? dateTimeToIso(view.updatedAt) : null,
});

// ---------------------------------------------------------------- LICHSUPHANQUYEN
export const roleChangeView = (row: DB.LICHSUPHANQUYEN, ctx: Context): RoleChange => ({
  code: row.MaLSPQ,
  accountId: row.MaTK,
  from: ctx.roleName(row.MaVTCu),
  to: ctx.roleName(row.MaVTMoi),
  by: ctx.nameOf(row.NguoiThucHien),
  at: isoToDateTime(row.ThoiDiem, " "),
});

// ---------------------------------------------------------------- YEUCAUMUON
export const borrowView = (row: DB.YEUCAUMUON, ctx: Context): BorrowRequest => ({
  code: row.MaYCM,
  creator: ctx.nameOf(row.MaNV),
  createdBy: ctx.nameOf(row.NguoiTao),
  assetCode: row.MaTS,
  assetName: ctx.assetName(row.MaTS),
  reason: row.LyDoMuon,
  receiveDate: isoToDate(row.NgayDKNhan),
  returnDate: isoToDate(row.NgayDKTra),
  createdDate: isoToDate(row.NgayTao),
  status: row.TrangThai,
  rejectReason: row.LyDoTuChoi ?? undefined,
  processedBy: row.NguoiXuLy ? ctx.nameOf(row.NguoiXuLy) : undefined,
  processedDate: row.NgayXuLy ? isoToDate(row.NgayXuLy) : undefined,
});
export const borrowRow = (view: BorrowRequest, ctx: Context): DB.YEUCAUMUON => ({
  MaYCM: view.code,
  MaNV: ctx.codeOf(view.creator)!,
  NguoiTao: ctx.codeOf(view.createdBy || view.creator)!,
  MaTS: view.assetCode,
  LyDoMuon: view.reason,
  NgayDKNhan: dateToIso(view.receiveDate),
  // Để trống ngày trả = sử dụng lâu dài → lưu null
  NgayDKTra: view.returnDate ? dateToIso(view.returnDate) : null,
  NgayTao: dateToIso(view.createdDate),
  TrangThai: view.status,
  NguoiXuLy: ctx.codeOf(view.processedBy),
  NgayXuLy: view.processedDate ? dateToIso(view.processedDate) : null,
  LyDoTuChoi: nullIfEmpty(view.rejectReason),
});

// ---------------------------------------------------------------- PHIEUBANGIAO (+ YEUCAUMUON)
export const slipView = (
  row: DB.PHIEUBANGIAO,
  ctx: Context,
  requests: Map<string, DB.YEUCAUMUON>,
): HandoverSlip => {
  const request = requests.get(row.MaYCM);
  return {
    code: row.MaPBG,
    requestCode: row.MaYCM,
    employee: request ? ctx.nameOf(request.MaNV) : "",
    assetCode: request?.MaTS || "",
    assetName: request ? ctx.assetName(request.MaTS) : "",
    reason: request?.LyDoMuon || "",
    receiveDate: isoToDate(request?.NgayDKNhan),
    returnDate: isoToDate(request?.NgayDKTra),
    createdDate: isoToDate(row.NgayLap),
    condition: row.TinhTrangGiao,
    status: row.TrangThai,
    rejectionReason: row.LyDoKhongXN ?? undefined,
    createdBy: ctx.nameOf(row.NguoiLap),
    confirmedAt: row.NgayXacNhan ? isoToDateTime(row.NgayXacNhan) : undefined,
    rejectedAt: row.NgayKhongXN ? isoToDateTime(row.NgayKhongXN) : undefined,
  };
};
export const slipRow = (view: HandoverSlip, ctx: Context): DB.PHIEUBANGIAO => ({
  MaPBG: view.code,
  MaYCM: view.requestCode,
  NguoiLap: ctx.codeOf(view.createdBy)!,
  NgayLap: dateToIso(view.createdDate),
  TinhTrangGiao: view.condition,
  TrangThai: view.status,
  NgayXacNhan: view.confirmedAt ? dateTimeToIso(view.confirmedAt) : null,
  LyDoKhongXN: nullIfEmpty(view.rejectionReason),
  NgayKhongXN: view.rejectedAt ? dateTimeToIso(view.rejectedAt) : null,
});

// ---------------------------------------------------------------- YEUCAUTRA
export const returnView = (row: DB.YEUCAUTRA, ctx: Context): ReturnRequest => ({
  code: row.MaYCT,
  creator: ctx.nameOf(row.MaNV),
  createdBy: ctx.nameOf(row.NguoiTao),
  assetCode: row.MaTS,
  assetName: ctx.assetName(row.MaTS),
  expectedReturnDate: isoToDate(row.NgayDKTra),
  note: row.GhiChu,
  createdDate: isoToDate(row.NgayTao),
  status: row.TrangThai,
});
export const returnRow = (view: ReturnRequest, ctx: Context): DB.YEUCAUTRA => ({
  MaYCT: view.code,
  MaNV: ctx.codeOf(view.creator)!,
  NguoiTao: ctx.codeOf(view.createdBy || view.creator)!,
  MaTS: view.assetCode,
  NgayDKTra: dateToIso(view.expectedReturnDate),
  GhiChu: view.note || "",
  NgayTao: dateToIso(view.createdDate),
  TrangThai: view.status,
});

// ---------------------------------------------------------------- PHIEUTHUHOI (+ YEUCAUTRA)
export const recallView = (
  row: DB.PHIEUTHUHOI,
  ctx: Context,
  returns: Map<string, DB.YEUCAUTRA>,
): RecallSlip => {
  const request = returns.get(row.MaYCT);
  return {
    code: row.MaPTH,
    requestCode: row.MaYCT,
    employee: request ? ctx.nameOf(request.MaNV) : "",
    assetCode: request?.MaTS || "",
    assetName: request ? ctx.assetName(request.MaTS) : "",
    expectedReturnDate: isoToDate(request?.NgayDKTra),
    actualReturnDate: isoToDate(row.NgayThuHoi),
    condition: row.TinhTrangThuHoi,
    assetStatusAfter: row.TinhTrangThuHoi === "Tốt" ? "Sẵn sàng" : "Chờ bảo trì",
    note: row.GhiChu,
    createdBy: ctx.nameOf(row.NguoiLap),
    createdAt: isoToDateTime(row.NgayLap),
  };
};
export const recallRow = (view: RecallSlip, ctx: Context): DB.PHIEUTHUHOI => ({
  MaPTH: view.code,
  MaYCT: view.requestCode,
  NguoiLap: ctx.codeOf(view.createdBy)!,
  NgayThuHoi: dateToIso(view.actualReturnDate),
  TinhTrangThuHoi: view.condition,
  GhiChu: view.note || "",
  NgayLap: dateTimeToIso(view.createdAt),
});

// ---------------------------------------------------------------- YEUCAUBAOHONG + HINHANHMINHCHUNG + KETQUABAOTRI
export function damageViews(db: DB.Database, ctx: Context): DamageReport[] {
  const imagesOf = new Map<string, DB.HINHANHMINHCHUNG[]>();
  for (const image of [...db.HINHANHMINHCHUNG].sort((a, b) => a.MaHA.localeCompare(b.MaHA)))
    imagesOf.set(image.MaYCBH, [...(imagesOf.get(image.MaYCBH) || []), image]);
  const resultsOf = new Map<string, DB.KETQUABAOTRI[]>();
  for (const result of [...db.KETQUABAOTRI].sort(
    (a, b) => a.NgayCapNhat.localeCompare(b.NgayCapNhat) || a.MaKQ.localeCompare(b.MaKQ),
  ))
    resultsOf.set(result.MaYCBH, [...(resultsOf.get(result.MaYCBH) || []), result]);
  return db.YEUCAUBAOHONG.map((row) => {
    const images = imagesOf.get(row.MaYCBH) || [];
    return {
      code: row.MaYCBH,
      assetCode: row.MaTS,
      assetName: ctx.assetName(row.MaTS),
      currentUser: row.MaNVSuDung ? ctx.nameOf(row.MaNVSuDung) : "Chưa giao",
      creator: ctx.nameOf(row.NguoiTao),
      createdAt: isoToDateTime(row.NgayTao),
      status: row.TrangThai,
      description: row.MoTaHuHong,
      images: images.map((image) => image.DuongDan || ""),
      imageIds: images.map((image) => image.MaHA),
      receivedBy: row.NguoiTiepNhan ? ctx.nameOf(row.NguoiTiepNhan) : undefined,
      receivedAt: row.NgayTiepNhan ? isoToDateTime(row.NgayTiepNhan) : undefined,
      updates: (resultsOf.get(row.MaYCBH) || []).map((result) => ({
        id: result.MaKQ,
        at: isoToDateTime(result.NgayCapNhat),
        technician: ctx.nameOf(result.NguoiCapNhat),
        result: result.KetQua,
        content: result.NoiDungXuLy,
        note: result.GhiChu,
      })),
    };
  });
}

/** Tách danh sách yêu cầu báo hỏng (giao diện) về 3 bảng. */
export function damageRows(views: DamageReport[], db: DB.Database, ctx: Context) {
  const imageCodes = db.HINHANHMINHCHUNG.map((row) => row.MaHA);
  const resultCodes = db.KETQUABAOTRI.map((row) => row.MaKQ);
  const imageById = new Map(db.HINHANHMINHCHUNG.map((row) => [row.MaHA, row]));
  const reports: DB.YEUCAUBAOHONG[] = [];
  const images: DB.HINHANHMINHCHUNG[] = [];
  const results: DB.KETQUABAOTRI[] = [];
  for (const view of views) {
    reports.push({
      MaYCBH: view.code,
      MaTS: view.assetCode,
      MaNVSuDung: view.currentUser === "Chưa giao" ? null : ctx.codeOf(view.currentUser),
      NguoiTao: ctx.codeOf(view.creator)!,
      MoTaHuHong: view.description,
      NgayTao: dateTimeToIso(view.createdAt),
      TrangThai: view.status,
      NguoiTiepNhan: ctx.codeOf(view.receivedBy),
      NgayTiepNhan: view.receivedAt ? dateTimeToIso(view.receivedAt) : null,
    });
    view.images.forEach((data, index) => {
      const existing = view.imageIds?.[index] ? imageById.get(view.imageIds[index]) : undefined;
      if (existing) {
        images.push(existing);
        return;
      }
      const id = nextCode("HA", imageCodes);
      imageCodes.push(id);
      const mime = /^data:image\/([a-z+]+)/.exec(data)?.[1] || "jpeg";
      const format = mime === "svg+xml" ? "svg" : mime === "jpg" ? "jpeg" : mime;
      images.push({
        MaHA: id,
        MaYCBH: view.code,
        TenTep: `${view.code}_anh_${index + 1}.${format === "jpeg" ? "jpg" : format}`,
        DinhDang: ["jpg", "jpeg", "png", "webp", "svg"].includes(format) ? format : "jpg",
        DungLuong: Math.max(1, Math.round((data.length * 3) / 4)),
        DuongDan: data,
      });
    });
    for (const update of view.updates) {
      const id = update.id || nextCode("KQ", resultCodes);
      if (!update.id) resultCodes.push(id);
      results.push({
        MaKQ: id,
        MaYCBH: view.code,
        NoiDungXuLy: update.content,
        KetQua: update.result,
        GhiChu: update.note || "",
        NguoiCapNhat: ctx.codeOf(update.technician)!,
        NgayCapNhat: dateTimeToIso(update.at),
      });
    }
  }
  return { reports, images, results };
}

export const maintenanceView = (report: DamageReport): MaintenanceHistoryRecord => {
  const last = report.updates[report.updates.length - 1];
  return {
    code: report.code,
    assetCode: report.assetCode,
    assetName: report.assetName,
    recordedAt: report.createdAt,
    status: report.status,
    damageContent: report.description,
    result: last?.result,
    resolution: last?.content,
    technician: last?.technician || report.receivedBy,
    updatedAt: last?.at || report.receivedAt,
  };
};

// ---------------------------------------------------------------- LICHSUTAISAN -> lịch sử bàn giao/thu hồi, sử dụng
export function transferViews(db: DB.Database, ctx: Context): TransferHistoryRecord[] {
  const slipCondition = new Map(db.PHIEUBANGIAO.map((row) => [row.MaPBG, row.TinhTrangGiao]));
  const recallCondition = new Map(db.PHIEUTHUHOI.map((row) => [row.MaPTH, row.TinhTrangThuHoi]));
  return db.LICHSUTAISAN.filter(
    (row) => row.LoaiSuKien === "Bàn giao" || row.LoaiSuKien === "Thu hồi",
  ).map((row) => ({
    code: row.MaChungTu,
    type: row.LoaiSuKien as "Bàn giao" | "Thu hồi",
    assetCode: row.MaTS,
    assetName: ctx.assetName(row.MaTS),
    employee: ctx.nameOf(row.MaNVLienQuan),
    occurredAt: isoToDateTime(row.ThoiDiem),
    condition:
      slipCondition.get(row.MaChungTu) ||
      recallCondition.get(row.MaChungTu) ||
      (row.TrangThaiSau === "Chờ bảo trì" ? "Hư hỏng" : "Tốt"),
    createdBy: ctx.nameOf(row.NguoiThucHien),
  }));
}

export function usageViews(db: DB.Database, ctx: Context): UsageHistoryRecord[] {
  const ordered = [...db.LICHSUTAISAN].sort((a, b) => a.ThoiDiem.localeCompare(b.ThoiDiem));
  const assets = new Map(db.TAISAN.map((row) => [row.MaTS, row]));
  const records: UsageHistoryRecord[] = [];
  ordered.forEach((row, index) => {
    if (row.LoaiSuKien !== "Bàn giao") return;
    const end = ordered
      .slice(index + 1)
      .find(
        (next) =>
          next.MaTS === row.MaTS &&
          (next.LoaiSuKien === "Thu hồi" || next.LoaiSuKien === "Bàn giao"),
      );
    const stillHolding = assets.get(row.MaTS)?.MaNVSuDung === row.MaNVLienQuan;
    records.push({
      id: row.MaLS,
      assetCode: row.MaTS,
      assetName: ctx.assetName(row.MaTS),
      employee: ctx.nameOf(row.MaNVLienQuan),
      startedAt: isoToDate(row.ThoiDiem),
      endedAt: end ? isoToDate(end.ThoiDiem) : stillHolding ? undefined : "—",
    });
  });
  return records.reverse();
}

// ---------------------------------------------------------------- THONGBAO
export const notificationView = (row: DB.THONGBAO): AppNotification => ({
  id: row.MaTB,
  employeeCode: row.MaNV,
  content: row.NoiDung,
  sentAt: isoToDateTime(row.ThoiDiemGui),
  read: row.DaDoc,
});

// ---------------------------------------------------------------- Sắp xếp danh sách
const sortKey = (display: string | undefined) =>
  display && display.includes("/") ? dateTimeToIso(display) : "";

/** Mới nhất lên đầu (theo ngày giờ), cùng ngày thì mã lớn hơn lên trước. */
export function newestFirst<T>(
  items: T[],
  date: (item: T) => string | undefined,
  code: (item: T) => string,
) {
  return [...items].sort(
    (a, b) => sortKey(date(b)).localeCompare(sortKey(date(a))) || code(b).localeCompare(code(a)),
  );
}

/** Cũ nhất / đến hạn sớm nhất lên đầu (danh sách chờ xử lý: ai đến trước xử lý trước). */
export function oldestFirst<T>(
  items: T[],
  date: (item: T) => string | undefined,
  code: (item: T) => string,
) {
  return [...items].sort(
    (a, b) => sortKey(date(a)).localeCompare(sortKey(date(b))) || code(a).localeCompare(code(b)),
  );
}

/** Theo mã tăng dần (TS000001, TS000002…). */
export const byCode = <T>(items: T[], code: (item: T) => string) =>
  [...items].sort((a, b) => code(a).localeCompare(code(b)));
