// Sinh dữ liệu mẫu "thật" cho hệ thống quản lý tài sản NinePlus.
// Chạy: node scripts/generate-seed.ts
// Kết quả:
//   - src/data/seed.json      : dữ liệu dùng khi web chưa kết nối database
//   - supabase/02_seed.sql    : câu lệnh INSERT để nạp vào database (16 bảng theo ERD)
//
// Dữ liệu được tạo bằng cách mô phỏng hoạt động hằng ngày của công ty từ 02/01/2024 đến 20/11/2026
// (mượn -> duyệt -> bàn giao -> sử dụng -> trả -> thu hồi, báo hỏng -> bảo trì),
// nên các bảng khớp nhau: tài sản đang ở trạng thái nào thì có phiếu tương ứng.
// Mỗi bảng nghiệp vụ lấy 500 dòng mới nhất (lịch sử, thông báo: 1000; ảnh minh chứng: 200).

import fs from "node:fs";
import path from "node:path";
import type { AppRole, Asset, Department } from "../src/data/types.ts";
import type * as DB from "../src/data/db.ts";
import { formatMoney } from "../src/data/db.ts";

type Employee = {
  code: string;
  name: string;
  department: string;
  team?: string;
  position: string;
  email: string;
  phone?: string;
  joinedDate?: string;
};
const assetIcon = (_type: string) => "box" as const;

const ROWS_PER_TABLE = 500;
const ROWS_LOG = 1000; // LICHSUTAISAN, THONGBAO
const ROWS_IMAGES = 200; // ảnh base64 nặng, giữ ít để file SQL không quá lớn
const ASSET_SCALE = 1.5; // nhân số lượng mỗi mẫu tài sản (200 → khoảng 300 tài sản)
// Cuối kỳ mô phỏng (20 ngày làm việc cuối) tăng hoạt động để có nhiều phiếu đang xử lý
const root = path.resolve(import.meta.dirname, "..");

// ---------------------------------------------------------------- Ngẫu nhiên có hạt giống (lặp lại được)
let seed = 20261120;
function random() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
const chance = (p: number) => random() < p;
function weighted<T>(items: Array<[T, number]>): T {
  const total = items.reduce((sum, [, w]) => sum + w, 0);
  let r = random() * total;
  for (const [item, w] of items) {
    r -= w;
    if (r <= 0) return item;
  }
  return items[items.length - 1][0];
}
function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

// ---------------------------------------------------------------- Lịch làm việc
const pad = (n: number) => String(n).padStart(2, "0");
type Day = { y: number; m: number; d: number };
const workdays: Day[] = [];
for (let t = Date.UTC(2024, 0, 2); t <= Date.UTC(2026, 10, 20); t += 86400000) {
  const date = new Date(t);
  const weekday = date.getUTCDay();
  if (weekday === 0 || weekday === 6) continue;
  workdays.push({ y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() });
}
const LAST_DAY = workdays.length - 1;
// Hai tuần cuối: việc tồn đọng nhiều hơn (để danh sách chờ xử lý có dữ liệu khi demo)
const lateDelay = (day: number, min: number, max: number) =>
  day >= LAST_DAY - 12 ? int(min, 16) : int(min, max);
// Cuối kỳ: một phần việc chưa được xử lý tới hết ngày mô phỏng → còn ở trạng thái đang chờ
const pendingDelay = (day: number, min: number, max: number, p = 0.5) =>
  day >= LAST_DAY - 20 && chance(p) ? 999 : lateDelay(day, min, max);
function calendarAdd(day: number, calendarDays: number): Day {
  const base = workdays[Math.min(day, LAST_DAY)];
  const date = new Date(Date.UTC(base.y, base.m - 1, base.d + calendarDays));
  return { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() };
}
const fmtDay = (day: Day) => `${pad(day.d)}/${pad(day.m)}/${day.y}`;
const dateOf = (day: number) => fmtDay(workdays[day]);
function timeBetween(fromHour = 8, toHour = 17) {
  return `${pad(int(fromHour, toHour))}:${pad(pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]))}`;
}
const stamp = (day: number, time = timeBetween()) => `${dateOf(day)} · ${time}`;
function dayFromCalendar(target: Day) {
  const key = target.y * 10000 + target.m * 100 + target.d;
  const index = workdays.findIndex((day) => day.y * 10000 + day.m * 100 + day.d >= key);
  return index === -1 ? Number.POSITIVE_INFINITY : index;
}

// ---------------------------------------------------------------- Cơ cấu tổ chức NinePlus
const BGD = "Ban Giám đốc";
const HCNS = "Phòng Hành chính - Nhân sự";
const TCKT = "Phòng Tài chính - Kế toán";
const KDTT = "Phòng Kinh doanh & Tiếp thị";
const KT = "Phòng Kỹ thuật & Phát triển phần mềm";
const BA = "Nhóm Phân tích nghiệp vụ & Quản lý sản phẩm (BA/Product)";
const DEV = "Nhóm Lập trình (Frontend, Backend, Mobile)";
const QA = "Nhóm Đảm bảo chất lượng phần mềm (QA/QC)";

const departments: Department[] = [
  {
    name: BGD,
    level: 0,
    description: "Hoạch định chiến lược và điều hành tổng thể hoạt động của công ty.",
  },
  {
    name: HCNS,
    parent: BGD,
    level: 1,
    description:
      "Tuyển dụng, đào tạo, tiền lương - phúc lợi, hành chính văn phòng và quản lý tài sản, thiết bị.",
  },
  {
    name: TCKT,
    parent: BGD,
    level: 1,
    description: "Kế toán, thanh toán, công nợ, thuế và quản trị tài chính của công ty.",
  },
  {
    name: KDTT,
    parent: BGD,
    level: 1,
    description: "Tìm kiếm khách hàng, tư vấn giải pháp, tiếp thị và chăm sóc khách hàng.",
  },
  {
    name: KT,
    parent: BGD,
    level: 1,
    description:
      "Hạt nhân chuyên môn, chịu trách nhiệm trực tiếp về toàn bộ vòng đời sản phẩm phần mềm.",
  },
  {
    name: BA,
    parent: KT,
    level: 2,
    description: "Khảo sát, phân tích nghiệp vụ, quản lý yêu cầu và định hướng sản phẩm.",
  },
  {
    name: DEV,
    parent: KT,
    level: 2,
    description: "Phát triển Frontend, Backend, Mobile và vận hành hạ tầng triển khai (DevOps).",
  },
  {
    name: QA,
    parent: KT,
    level: 2,
    description: "Kiểm thử, kiểm soát và đảm bảo chất lượng phần mềm trước khi chuyển giao.",
  },
];

// [phòng ban, nhóm, chức danh, số người]
const staffing: Array<[string, string | undefined, string, number]> = [
  [BGD, undefined, "Tổng Giám đốc", 1],
  [BGD, undefined, "Phó Tổng Giám đốc", 1],
  [BGD, undefined, "Giám đốc Công nghệ (CTO)", 1],
  [BGD, undefined, "Giám đốc Kinh doanh", 1],
  [HCNS, undefined, "Trưởng phòng Hành chính - Nhân sự", 1],
  [HCNS, undefined, "Phó phòng Hành chính - Nhân sự", 1],
  [HCNS, undefined, "Chuyên viên tuyển dụng", 3],
  [HCNS, undefined, "Chuyên viên tiền lương & phúc lợi", 2],
  [HCNS, undefined, "Chuyên viên đào tạo", 1],
  [HCNS, undefined, "Chuyên viên hành chính", 2],
  [HCNS, undefined, "Chuyên viên quản lý tài sản", 2],
  [HCNS, undefined, "Kỹ thuật viên bảo trì thiết bị", 3],
  [TCKT, undefined, "Kế toán trưởng", 1],
  [TCKT, undefined, "Kế toán tổng hợp", 2],
  [TCKT, undefined, "Kế toán thanh toán", 2],
  [TCKT, undefined, "Kế toán công nợ", 2],
  [TCKT, undefined, "Kế toán thuế", 1],
  [TCKT, undefined, "Thủ quỹ", 1],
  [TCKT, undefined, "Chuyên viên phân tích tài chính", 1],
  [KDTT, undefined, "Trưởng phòng Kinh doanh & Tiếp thị", 1],
  [KDTT, undefined, "Phó phòng Kinh doanh & Tiếp thị", 1],
  [KDTT, undefined, "Chuyên viên kinh doanh", 16],
  [KDTT, undefined, "Chuyên viên tư vấn giải pháp (Presales)", 5],
  [KDTT, undefined, "Chuyên viên Marketing", 5],
  [KDTT, undefined, "Chuyên viên nội dung (Content)", 3],
  [KDTT, undefined, "Chuyên viên chăm sóc khách hàng", 4],
  [KDTT, undefined, "Chuyên viên thiết kế đồ họa", 1],
  [KT, undefined, "Trưởng phòng Kỹ thuật & Phát triển phần mềm", 1],
  [KT, BA, "Trưởng nhóm BA/Product", 1],
  [KT, BA, "Product Owner", 3],
  [KT, BA, "Chuyên viên phân tích nghiệp vụ (BA)", 13],
  [KT, BA, "Chuyên viên thiết kế UI/UX", 5],
  [KT, DEV, "Trưởng nhóm Lập trình", 1],
  [KT, DEV, "Tech Lead Frontend", 1],
  [KT, DEV, "Tech Lead Backend", 1],
  [KT, DEV, "Tech Lead Mobile", 1],
  [KT, DEV, "Lập trình viên Frontend", 22],
  [KT, DEV, "Lập trình viên Backend", 28],
  [KT, DEV, "Lập trình viên Mobile", 16],
  [KT, DEV, "Lập trình viên Fullstack", 4],
  [KT, DEV, "Kỹ sư DevOps", 4],
  [KT, QA, "Trưởng nhóm QA/QC", 1],
  [KT, QA, "Kỹ sư kiểm thử", 18],
  [KT, QA, "Kỹ sư kiểm thử tự động", 10],
  [KT, QA, "Kỹ sư kiểm thử hiệu năng", 1],
  [KT, QA, "Chuyên viên đảm bảo quy trình (QA)", 4],
];

// Những người cố định dùng cho các tài khoản đăng nhập mẫu.
const fixedPeople: Array<{ name: string; position: string; female: boolean }> = [
  { name: "Nguyễn Văn An", position: "Lập trình viên Backend", female: false },
  { name: "Trần Thị Bình", position: "Kỹ sư kiểm thử", female: true },
  { name: "Phạm Minh Châu", position: "Chuyên viên quản lý tài sản", female: true },
  { name: "Lê Quốc Huy", position: "Kỹ thuật viên bảo trì thiết bị", female: false },
  { name: "Phạm Văn Lộc", position: "Kỹ thuật viên bảo trì thiết bị", female: false },
  { name: "Võ Thanh Hà", position: "Kỹ sư DevOps", female: true },
];

const surnames: Array<[string, number]> = [
  ["Nguyễn", 30],
  ["Trần", 12],
  ["Lê", 10],
  ["Phạm", 8],
  ["Hoàng", 5],
  ["Huỳnh", 4],
  ["Phan", 4],
  ["Vũ", 4],
  ["Võ", 4],
  ["Đặng", 3],
  ["Bùi", 3],
  ["Đỗ", 3],
  ["Hồ", 2],
  ["Ngô", 2],
  ["Dương", 2],
  ["Lý", 1],
  ["Đinh", 1],
  ["Trương", 1],
  ["Mai", 1],
  ["Tạ", 1],
];
const maleMiddle = [
  "Văn",
  "Minh",
  "Quốc",
  "Đức",
  "Hoàng",
  "Thanh",
  "Gia",
  "Tuấn",
  "Hữu",
  "Công",
  "Nhật",
  "Trọng",
  "Anh",
  "Quang",
  "Thành",
  "Duy",
];
const maleGiven = [
  "An",
  "Bảo",
  "Cường",
  "Dũng",
  "Đạt",
  "Hải",
  "Hiếu",
  "Hùng",
  "Huy",
  "Khang",
  "Khoa",
  "Kiên",
  "Long",
  "Lâm",
  "Lộc",
  "Minh",
  "Nam",
  "Nghĩa",
  "Phát",
  "Phong",
  "Phúc",
  "Quân",
  "Sơn",
  "Tài",
  "Thắng",
  "Thịnh",
  "Toàn",
  "Trung",
  "Tú",
  "Tuấn",
  "Việt",
  "Vinh",
  "Khôi",
  "Tâm",
  "Hưng",
  "Thái",
  "Đông",
  "Khải",
  "Tiến",
  "Hiển",
];
const femaleMiddle = [
  "Thị",
  "Ngọc",
  "Thu",
  "Thanh",
  "Minh",
  "Phương",
  "Hoài",
  "Khánh",
  "Mai",
  "Bảo",
  "Diệu",
  "Thùy",
  "Hồng",
  "Kim",
  "Mỹ",
  "Quỳnh",
];
const femaleGiven = [
  "Anh",
  "Châu",
  "Chi",
  "Dung",
  "Giang",
  "Hà",
  "Hạnh",
  "Hằng",
  "Hân",
  "Hoa",
  "Hương",
  "Lan",
  "Linh",
  "Loan",
  "Mai",
  "My",
  "Nga",
  "Ngân",
  "Nhung",
  "Oanh",
  "Phương",
  "Quyên",
  "Thảo",
  "Trang",
  "Trinh",
  "Uyên",
  "Vân",
  "Vy",
  "Yến",
  "Ngọc",
  "Thư",
  "Nhi",
  "Hiền",
  "Diệp",
];

const plain = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

const usedNames = new Set(fixedPeople.map((person) => person.name));
function newName(female: boolean) {
  for (;;) {
    const name = `${weighted(surnames)} ${pick(female ? femaleMiddle : maleMiddle)} ${pick(
      female ? femaleGiven : maleGiven,
    )}`;
    if (!usedNames.has(name)) {
      usedNames.add(name);
      return name;
    }
  }
}

const phonePrefixes = [
  "090",
  "091",
  "093",
  "094",
  "096",
  "097",
  "098",
  "032",
  "033",
  "035",
  "038",
  "070",
  "077",
  "081",
  "083",
  "086",
  "088",
];
const usedPhones = new Set<string>();
function newPhone() {
  for (;;) {
    const phone = `${pick(phonePrefixes)}${String(int(0, 9999999)).padStart(7, "0")}`;
    if (!usedPhones.has(phone)) {
      usedPhones.add(phone);
      return phone;
    }
  }
}

type Person = Employee & { joined: number; location: string };
const people: Person[] = [];
const fixedQueue = [...fixedPeople];
let devCount = 0;
for (const [department, team, position, count] of staffing) {
  for (let i = 0; i < count; i++) {
    const fixedIndex = fixedQueue.findIndex((person) => person.position === position);
    const fixed = fixedIndex >= 0 ? fixedQueue.splice(fixedIndex, 1)[0] : undefined;
    const technical = department === KT;
    const female = fixed
      ? fixed.female
      : chance(technical ? 0.3 : department === TCKT || department === HCNS ? 0.75 : 0.5);
    const name = fixed ? fixed.name : newName(female);
    const leader = /Giám đốc|Trưởng|Phó phòng|Kế toán trưởng|Lead/.test(position);
    const joinedYear =
      department === BGD
        ? int(2015, 2017)
        : leader
          ? int(2016, 2021)
          : weighted([
              [2018, 1],
              [2019, 2],
              [2020, 3],
              [2021, 4],
              [2022, 5],
              [2023, 5],
              [2024, 5],
              [2025, 4],
              [2026, 2],
            ] as Array<[number, number]>);
    const joinedMonth = joinedYear === 2026 ? int(1, 9) : int(1, 12);
    const location =
      department === BGD
        ? "Tầng 6 · Khu A"
        : department === HCNS
          ? "Tầng 2 · Khu A"
          : department === TCKT
            ? "Tầng 2 · Khu B"
            : department === KDTT
              ? "Tầng 3 · Khu A"
              : team === DEV
                ? devCount++ % 2
                  ? "Tầng 4 · Khu B"
                  : "Tầng 4 · Khu A"
                : team === QA
                  ? "Tầng 5 · Khu A"
                  : "Tầng 3 · Khu B";
    people.push({
      code: "",
      name,
      department,
      team,
      position,
      email: "",
      phone: newPhone(),
      joinedDate: `${pad(int(1, 28))}/${pad(joinedMonth)}/${joinedYear}`,
      joined: joinedYear * 10000 + joinedMonth * 100,
      location,
    });
  }
}
if (people.length !== 200 || fixedQueue.length) throw new Error("Sai số lượng nhân sự");

// Mã nhân viên theo thứ tự vào công ty, email và tên đăng nhập không dấu.
people.sort((a, b) => a.joined - b.joined || a.name.localeCompare(b.name, "vi"));
const usedEmails = new Set<string>();
const usedUsernames = new Set<string>();
people.forEach((person, index) => {
  person.code = `NV${String(index + 1).padStart(6, "0")}`;
  const parts = plain(person.name).split(" ");
  const given = parts[parts.length - 1];
  const surname = parts[0];
  let email = `${given}.${surname}@nineplus.vn`;
  for (let n = 2; usedEmails.has(email); n++) email = `${given}.${surname}${n}@nineplus.vn`;
  usedEmails.add(email);
  person.email = email;
});
const personByName = new Map(people.map((person) => [person.name, person]));

// ---------------------------------------------------------------- Vai trò và tài khoản
const managers = [
  "Phạm Minh Châu",
  people.find((p) => p.position === "Chuyên viên quản lý tài sản" && p.name !== "Phạm Minh Châu")!
    .name,
];
const technicians = [
  "Lê Quốc Huy",
  "Phạm Văn Lộc",
  people.find(
    (p) =>
      p.position === "Kỹ thuật viên bảo trì thiết bị" &&
      !["Lê Quốc Huy", "Phạm Văn Lộc"].includes(p.name),
  )!.name,
];
const admins = [
  "Võ Thanh Hà",
  people.find((p) => p.position === "Kỹ sư DevOps" && p.name !== "Võ Thanh Hà")!.name,
];
const roleOf = (name: string): AppRole =>
  managers.includes(name)
    ? "Quản lý tài sản"
    : technicians.includes(name)
      ? "Nhân viên bảo trì"
      : admins.includes(name)
        ? "Quản trị hệ thống"
        : "Nhân viên";
const manager = () =>
  weighted([
    [managers[0], 65],
    [managers[1], 35],
  ]);
const technician = () =>
  weighted([
    [technicians[0], 45],
    [technicians[1], 35],
    [technicians[2], 20],
  ]);

// ---------------------------------------------------------------- Danh mục tài sản (200 tài sản)
type Model = { name: string; type: string; group: string; price: number; count: number };
const IT = "Thiết bị CNTT";
const MOBILE = "Thiết bị di động";
const OFFICE = "Thiết bị văn phòng";
const models: Model[] = [
  {
    name: "Dell Latitude 5440",
    type: "Máy tính xách tay",
    group: IT,
    price: 22_490_000,
    count: 12,
  },
  { name: "Dell Latitude 7440", type: "Máy tính xách tay", group: IT, price: 32_990_000, count: 5 },
  {
    name: "Lenovo ThinkPad E14 Gen 5",
    type: "Máy tính xách tay",
    group: IT,
    price: 18_990_000,
    count: 10,
  },
  {
    name: "Lenovo ThinkPad T14 Gen 4",
    type: "Máy tính xách tay",
    group: IT,
    price: 29_490_000,
    count: 8,
  },
  {
    name: "Lenovo ThinkPad X1 Carbon Gen 11",
    type: "Máy tính xách tay",
    group: IT,
    price: 42_990_000,
    count: 3,
  },
  {
    name: "MacBook Pro 14 inch M3",
    type: "Máy tính xách tay",
    group: IT,
    price: 38_990_000,
    count: 8,
  },
  {
    name: "MacBook Air 13 inch M2",
    type: "Máy tính xách tay",
    group: IT,
    price: 24_990_000,
    count: 7,
  },
  {
    name: "MacBook Pro 16 inch M2",
    type: "Máy tính xách tay",
    group: IT,
    price: 58_990_000,
    count: 3,
  },
  {
    name: "HP EliteBook 840 G10",
    type: "Máy tính xách tay",
    group: IT,
    price: 31_490_000,
    count: 6,
  },
  { name: "HP ProBook 450 G10", type: "Máy tính xách tay", group: IT, price: 19_490_000, count: 6 },
  { name: "ASUS ExpertBook B5", type: "Máy tính xách tay", group: IT, price: 21_990_000, count: 2 },
  { name: "Màn hình Dell U2723QE", type: "Màn hình", group: IT, price: 13_490_000, count: 8 },
  { name: "Màn hình Dell P2423", type: "Màn hình", group: IT, price: 5_290_000, count: 10 },
  { name: "Màn hình Dell P2722H", type: "Màn hình", group: IT, price: 6_190_000, count: 10 },
  { name: "Màn hình LG 27UL550-W", type: "Màn hình", group: IT, price: 7_490_000, count: 6 },
  {
    name: "Màn hình Samsung ViewFinity S8 27 inch",
    type: "Màn hình",
    group: IT,
    price: 9_990_000,
    count: 4,
  },
  { name: "Màn hình ASUS ProArt PA278QV", type: "Màn hình", group: IT, price: 8_990_000, count: 4 },
  {
    name: "Màn hình LG UltraWide 34WP65C",
    type: "Màn hình",
    group: IT,
    price: 8_290_000,
    count: 6,
  },
  { name: "iPhone 15 128GB", type: "Điện thoại", group: MOBILE, price: 19_990_000, count: 4 },
  { name: "iPhone 14 128GB", type: "Điện thoại", group: MOBILE, price: 16_990_000, count: 3 },
  { name: "iPhone 13 128GB", type: "Điện thoại", group: MOBILE, price: 13_990_000, count: 2 },
  {
    name: "Samsung Galaxy S23 256GB",
    type: "Điện thoại",
    group: MOBILE,
    price: 18_990_000,
    count: 3,
  },
  { name: "Samsung Galaxy A54 5G", type: "Điện thoại", group: MOBILE, price: 8_990_000, count: 3 },
  { name: "Google Pixel 8 128GB", type: "Điện thoại", group: MOBILE, price: 16_490_000, count: 2 },
  { name: "Xiaomi Redmi Note 13", type: "Điện thoại", group: MOBILE, price: 5_490_000, count: 2 },
  { name: "OPPO Reno11 F 5G", type: "Điện thoại", group: MOBILE, price: 8_990_000, count: 1 },
  {
    name: "iPad Air 5 WiFi 64GB",
    type: "Máy tính bảng",
    group: MOBILE,
    price: 14_990_000,
    count: 4,
  },
  {
    name: "iPad Gen 10 WiFi 64GB",
    type: "Máy tính bảng",
    group: MOBILE,
    price: 10_990_000,
    count: 3,
  },
  {
    name: "iPad Pro 11 inch M2",
    type: "Máy tính bảng",
    group: MOBILE,
    price: 23_990_000,
    count: 2,
  },
  {
    name: "Samsung Galaxy Tab S9 FE",
    type: "Máy tính bảng",
    group: MOBILE,
    price: 9_990_000,
    count: 3,
  },
  { name: "Máy in Canon LBP6230DN", type: "Máy in", group: OFFICE, price: 4_290_000, count: 3 },
  { name: "Máy in Brother HL-L2321D", type: "Máy in", group: OFFICE, price: 2_990_000, count: 2 },
  {
    name: "Máy in HP LaserJet Pro M404dn",
    type: "Máy in",
    group: OFFICE,
    price: 7_490_000,
    count: 2,
  },
  { name: "Máy in Epson EcoTank L3250", type: "Máy in", group: OFFICE, price: 4_090_000, count: 1 },
  {
    name: "Máy photocopy Canon imageRUNNER 2425",
    type: "Máy in",
    group: OFFICE,
    price: 32_900_000,
    count: 1,
  },
  {
    name: "Máy in màu HP Color LaserJet Pro M255dw",
    type: "Máy in",
    group: OFFICE,
    price: 9_290_000,
    count: 1,
  },
  { name: "Máy chiếu Epson EB-E01", type: "Máy chiếu", group: OFFICE, price: 9_800_000, count: 3 },
  { name: "Máy chiếu Epson EB-X51", type: "Máy chiếu", group: OFFICE, price: 12_990_000, count: 2 },
  {
    name: "Máy chiếu ViewSonic PA503S",
    type: "Máy chiếu",
    group: OFFICE,
    price: 8_490_000,
    count: 2,
  },
  { name: "Máy chiếu BenQ MX560", type: "Máy chiếu", group: OFFICE, price: 11_490_000, count: 1 },
  { name: "Bàn phím Logitech MX Keys", type: "Phụ kiện", group: IT, price: 2_590_000, count: 6 },
  { name: "Chuột Logitech MX Master 3S", type: "Phụ kiện", group: IT, price: 2_490_000, count: 6 },
  { name: "Tai nghe Sony WH-1000XM5", type: "Phụ kiện", group: IT, price: 7_990_000, count: 3 },
  { name: "Tai nghe Jabra Evolve2 65", type: "Phụ kiện", group: IT, price: 5_490_000, count: 4 },
  { name: "Webcam Logitech C920 HD Pro", type: "Phụ kiện", group: IT, price: 1_890_000, count: 3 },
  { name: "Dock Dell WD19S", type: "Phụ kiện", group: IT, price: 5_490_000, count: 4 },
  { name: "Loa hội nghị Jabra Speak 510", type: "Phụ kiện", group: IT, price: 3_290_000, count: 3 },
  {
    name: "Ổ cứng di động Samsung T7 1TB",
    type: "Phụ kiện",
    group: IT,
    price: 2_790_000,
    count: 3,
  },
];

const printerSpots = [
  "Phòng Hành chính - Nhân sự",
  "Phòng Tài chính - Kế toán",
  "Tầng 3 · Khu A",
  "Tầng 3 · Khu B",
  "Tầng 4 · Khu A",
  "Tầng 4 · Khu B",
  "Tầng 5 · Khu A",
  "Phòng Ban Giám đốc",
  "Tầng 2 · Khu A",
  "Tầng 2 · Khu B",
];
const meetingRooms = [
  "Phòng họp Mộc Lan",
  "Phòng họp Hoa Sen",
  "Phòng họp Lan Hồ Điệp",
  "Phòng họp Hoa Đào",
  "Phòng họp Cúc Họa Mi",
];

type SimAsset = Asset & {
  bought: Day;
  reserved: boolean;
  holderType?: string;
  homeLocation: string;
};
const assetList: SimAsset[] = [];
for (const model of models) {
  for (let i = 0; i < Math.round(model.count * ASSET_SCALE); i++) {
    const old = chance(0.72);
    const bought: Day = old
      ? { y: int(2021, 2023), m: int(1, 12), d: int(1, 28) }
      : { y: int(2024, 2026), m: int(1, 12), d: int(1, 28) };
    if (bought.y === 2021 && bought.m < 8) bought.m = int(8, 12);
    if (bought.y === 2026 && bought.m > 9) bought.m = int(1, 9);
    const price = Math.round((model.price * (0.94 + random() * 0.1)) / 10_000) * 10_000;
    assetList.push({
      code: "",
      name: model.name,
      type: model.type,
      group: model.group,
      condition: "Tốt",
      status: "Sẵn sàng",
      location: "Kho thiết bị",
      user: "Chưa cấp phát",
      date: fmtDay(bought),
      price: formatMoney(price),
      icon: assetIcon(model.type),
      bought,
      reserved: false,
      homeLocation: "Kho thiết bị",
    });
  }
}
assetList.sort(
  (a, b) =>
    a.bought.y * 10000 +
    a.bought.m * 100 +
    a.bought.d -
    (b.bought.y * 10000 + b.bought.m * 100 + b.bought.d),
);
let printerIndex = 0;
let projectorIndex = 0;
assetList.forEach((asset, index) => {
  asset.code = `TS${String(index + 1).padStart(6, "0")}`;
  if (asset.type === "Máy in")
    asset.homeLocation = printerSpots[printerIndex++ % printerSpots.length];
  if (asset.type === "Máy chiếu")
    asset.homeLocation = meetingRooms[projectorIndex++ % meetingRooms.length];
  asset.location = asset.homeLocation;
});
if (assetList.length < 250) throw new Error("Sai số lượng tài sản");
const availableFrom = (asset: SimAsset) => dayFromCalendar(asset.bought);

// ---------------------------------------------------------------- Nội dung thực tế
const projects = [
  "hệ thống ngân hàng số NP-Banking",
  "ứng dụng thương mại điện tử NP-Shop",
  "phần mềm quản lý bệnh viện NP-Hospital",
  "nền tảng tuyển dụng NP-Career",
  "hệ thống ERP cho khách hàng sản xuất",
  "ứng dụng đặt lịch khám NP-Care",
  "cổng thanh toán NP-Pay",
  "hệ thống quản lý bán lẻ NP-Retail",
  "ứng dụng giao hàng NP-Express",
  "hệ thống CRM nội bộ",
];
function borrowReason(asset: SimAsset, person: Person) {
  const project = pick(projects);
  switch (asset.type) {
    case "Máy tính xách tay":
      return pick([
        `Nhân sự mới nhận việc, cần máy tính để làm việc tại ${person.team || person.department}.`,
        `Phục vụ phát triển dự án ${project}.`,
        `Máy tính cũ đã hết khấu hao, cấu hình không đáp ứng công việc hiện tại.`,
        `Làm việc tại văn phòng khách hàng cho dự án ${project}.`,
        `Cần máy cấu hình cao để build và chạy môi trường kiểm thử dự án ${project}.`,
      ]);
    case "Màn hình":
      return pick([
        "Bổ sung màn hình thứ hai để lập trình và xem tài liệu song song.",
        `Phục vụ thiết kế giao diện và đối chiếu bản vẽ cho dự án ${project}.`,
        "Màn hình hiện tại bị hỏng, cần màn hình thay thế trong thời gian chờ sửa.",
        "Theo dõi dashboard giám sát hệ thống và báo cáo số liệu.",
      ]);
    case "Điện thoại":
    case "Máy tính bảng":
      return pick([
        `Kiểm thử ứng dụng mobile dự án ${project} trên thiết bị thật.`,
        `Kiểm thử giao diện responsive và thao tác cảm ứng cho dự án ${project}.`,
        "Kiểm tra tương thích ứng dụng trên nhiều phiên bản hệ điều hành.",
        `Demo sản phẩm ${project} cho khách hàng.`,
      ]);
    case "Máy chiếu":
      return pick([
        `Trình bày giải pháp ${project} tại văn phòng khách hàng.`,
        "Tổ chức buổi đào tạo nội bộ cho nhân sự mới.",
        `Họp nghiệm thu giai đoạn dự án ${project} với khách hàng.`,
        "Tổ chức hội thảo giới thiệu sản phẩm.",
      ]);
    default:
      return pick([
        "Hỗ trợ thao tác nhanh, giảm mỏi tay khi làm việc nhiều giờ.",
        "Phục vụ họp trực tuyến với khách hàng và đối tác.",
        "Kết nối nhiều màn hình và thiết bị ngoại vi với máy tính xách tay.",
        `Lưu trữ, sao lưu dữ liệu kiểm thử dự án ${project}.`,
        "Thiết bị cũ bị hỏng, cần thiết bị thay thế.",
      ]);
  }
}
const rejectReasons = [
  "Tài sản đã được đăng ký cho kế hoạch sử dụng khác.",
  "Nhân viên đang được cấp phát thiết bị cùng loại, chưa phát sinh nhu cầu bổ sung.",
  "Yêu cầu chưa có xác nhận của trưởng bộ phận.",
  "Thời gian mượn vượt quá quy định, đề nghị lập lại yêu cầu với thời hạn phù hợp.",
  "Tài sản đã được lên kế hoạch điều chuyển cho dự án ưu tiên.",
];
const handoverRejectReasons = [
  "Thiếu bộ sạc đi kèm thiết bị.",
  "Thiết bị bị trầy xước nhiều ở mặt dưới, đề nghị kiểm tra lại tình trạng.",
  "Cấu hình thiết bị không đúng với yêu cầu đã đăng ký.",
  "Màn hình có điểm chết, đề nghị đổi thiết bị khác.",
  "Thời gian bàn giao không phù hợp, nhân viên đang công tác.",
];
const returnNotes = [
  "Trả tài sản sau khi hoàn tất dự án.",
  "Tài sản không còn nhu cầu sử dụng.",
  "Nghỉ việc, hoàn trả tài sản theo quy định.",
  "Đã được cấp thiết bị mới, hoàn trả thiết bị cũ.",
  "Chuyển công tác sang bộ phận khác, hoàn trả thiết bị.",
  "Hết thời hạn mượn theo yêu cầu.",
];
const recallGoodNotes = [
  "Đã kiểm tra và nhận đủ phụ kiện.",
  "Thiết bị hoạt động bình thường, đã vệ sinh và nhập kho.",
  "Đủ sạc, túi chống sốc; đã xóa dữ liệu cá nhân.",
  "Đã kiểm tra ngoại quan và chức năng, nhập kho.",
];
const recallBadNotes = [
  "Thiết bị cần được kiểm tra và bảo trì.",
  "Phát hiện lỗi khi kiểm tra, chuyển bộ phận bảo trì.",
  "Thiếu phụ kiện và có dấu hiệu hư hỏng, cần bảo trì.",
];
type Fault = { description: string; partial: string; fix: string };
const faults: Record<string, Fault[]> = {
  "Máy tính xách tay": [
    {
      description: "Pin chai, máy chỉ dùng được khoảng 40 phút khi không cắm sạc.",
      partial:
        "Đã kiểm tra, pin còn 52% dung lượng. Đã đặt pin thay thế, chờ nhà cung cấp giao hàng.",
      fix: "Đã thay pin mới chính hãng, kiểm tra sạc xả ổn định.",
    },
    {
      description: "Bàn phím bị liệt một số phím (E, R, Enter).",
      partial: "Đã vệ sinh bàn phím nhưng chưa khắc phục, đặt bàn phím thay thế.",
      fix: "Đã thay bàn phím mới, kiểm tra toàn bộ phím hoạt động tốt.",
    },
    {
      description: "Máy không nhận sạc, đèn sạc không sáng.",
      partial: "Đã thử adapter khác, xác định lỗi cổng sạc trên bo mạch.",
      fix: "Đã thay cổng sạc và adapter, máy nhận sạc bình thường.",
    },
    {
      description: "Màn hình xuất hiện sọc ngang và chớp nháy khi mở góc lớn.",
      partial: "Xác định lỗi cáp màn hình, đang chờ linh kiện.",
      fix: "Đã thay cáp màn hình, hiển thị ổn định.",
    },
    {
      description: "Máy nóng bất thường, quạt kêu to và tự tắt khi chạy nặng.",
      partial: "Đã vệ sinh quạt, nhiệt độ còn cao, cần thay keo tản nhiệt.",
      fix: "Đã vệ sinh quạt, thay keo tản nhiệt; nhiệt độ hoạt động ổn định.",
    },
    {
      description: "Máy khởi động chậm, thường xuyên treo khi mở nhiều ứng dụng.",
      partial: "Kiểm tra ổ cứng có bad sector, đã sao lưu dữ liệu.",
      fix: "Đã thay ổ SSD mới và cài lại hệ điều hành.",
    },
  ],
  "Màn hình": [
    {
      description: "Màn hình chập chờn, mất tín hiệu khi kết nối qua cổng HDMI.",
      partial: "Đã thay cáp HDMI nhưng vẫn lỗi, kiểm tra bo mạch xử lý tín hiệu.",
      fix: "Đã thay bo mạch tín hiệu, kết nối HDMI và DisplayPort ổn định.",
    },
    {
      description: "Màn hình xuất hiện nhiều điểm chết ở góc phải.",
      partial: "Đã gửi hãng kiểm tra theo chế độ bảo hành.",
      fix: "Hãng đã thay tấm nền theo bảo hành.",
    },
    {
      description: "Màn hình không lên nguồn.",
      partial: "Xác định lỗi bộ nguồn, chờ linh kiện thay thế.",
      fix: "Đã thay bộ nguồn, màn hình hoạt động bình thường.",
    },
  ],
  "Điện thoại": [
    {
      description: "Vỡ kính màn hình cảm ứng do rơi.",
      partial: "Đã báo giá thay màn hình, chờ phê duyệt chi phí.",
      fix: "Đã thay cụm màn hình chính hãng, cảm ứng hoạt động tốt.",
    },
    {
      description: "Pin phồng, mặt lưng bị hở.",
      partial: "Đã tháo pin để đảm bảo an toàn, chờ pin thay thế.",
      fix: "Đã thay pin mới, kiểm tra an toàn.",
    },
    {
      description: "Máy không nhận sạc, cổng sạc lỏng.",
      partial: "Đã vệ sinh cổng sạc, chưa khắc phục.",
      fix: "Đã thay cụm chân sạc.",
    },
  ],
  "Máy tính bảng": [
    {
      description: "Cảm ứng không nhận ở một vùng màn hình.",
      partial: "Đã gửi trung tâm bảo hành kiểm tra.",
      fix: "Trung tâm bảo hành đã thay màn hình cảm ứng.",
    },
    {
      description: "Máy sạc rất chậm và nhanh hết pin.",
      partial: "Đã thử bộ sạc khác, xác định lỗi pin.",
      fix: "Đã thay pin, sạc và xả ổn định.",
    },
  ],
  "Máy in": [
    {
      description: "Máy in kẹt giấy liên tục ở khay nạp.",
      partial: "Đã vệ sinh đường dẫn giấy, cần thay bánh xe kéo giấy.",
      fix: "Đã thay bánh xe kéo giấy, in thử 100 trang không kẹt.",
    },
    {
      description: "Bản in bị mờ, lem mực theo vệt dọc.",
      partial: "Đã thay hộp mực, vẫn còn vệt, kiểm tra trống từ.",
      fix: "Đã thay trống từ và hộp mực, bản in rõ nét.",
    },
    {
      description: "Máy in báo lỗi và không nhận lệnh in qua mạng LAN.",
      partial: "Đã cấu hình lại địa chỉ IP, kiểm tra card mạng.",
      fix: "Đã cập nhật firmware và cấu hình lại mạng, in qua LAN bình thường.",
    },
  ],
  "Máy chiếu": [
    {
      description: "Bóng đèn yếu, hình chiếu mờ và ngả vàng.",
      partial: "Đã đặt bóng đèn thay thế.",
      fix: "Đã thay bóng đèn mới, độ sáng đạt chuẩn.",
    },
    {
      description: "Quạt kêu to, máy tự tắt sau khoảng 15 phút.",
      partial: "Đã vệ sinh lọc gió, quạt vẫn kêu, cần thay quạt.",
      fix: "Đã thay quạt tản nhiệt và vệ sinh lọc gió.",
    },
    {
      description: "Không nhận tín hiệu từ cổng HDMI.",
      partial: "Đã kiểm tra cáp và cổng, xác định lỗi cổng HDMI.",
      fix: "Đã thay cổng HDMI, nhận tín hiệu ổn định.",
    },
  ],
  "Phụ kiện": [
    {
      description: "Chuột/bàn phím mất kết nối không dây liên tục.",
      partial: "Đã thay pin và bộ thu, vẫn chập chờn.",
      fix: "Đã thay bộ thu Unifying và cập nhật firmware.",
    },
    {
      description: "Tai nghe mất âm thanh một bên.",
      partial: "Đã gửi hãng kiểm tra theo bảo hành.",
      fix: "Hãng đã sửa và trả lại thiết bị hoạt động bình thường.",
    },
    {
      description: "Thiết bị không được máy tính nhận khi cắm cổng USB-C.",
      partial: "Đã thử trên nhiều máy, xác định lỗi cáp và cổng.",
      fix: "Đã thay cáp kết nối, thiết bị hoạt động bình thường.",
    },
  ],
};
const maintenanceNotes = [
  "Đã bàn giao lại sau khi kiểm tra.",
  "Đã chạy thử 2 giờ, hoạt động ổn định.",
  "Linh kiện thay thế được bảo hành 6 tháng.",
  "Chi phí sửa chữa đã chuyển Phòng Tài chính - Kế toán.",
  "",
];

// ---------------------------------------------------------------- Kết quả mô phỏng (dạng tên người, đổi sang MaNV khi xuất)
type SimRequest = {
  code: string;
  creator: string; // nhân viên mượn
  createdBy?: string; // Quản lý tài sản lập thay (nếu có)
  asset: SimAsset;
  reason: string;
  receiveDay: number;
  returnDate: Day;
  createdDay: number;
  status: DB.YEUCAUMUON["TrangThai"];
  processedBy?: string;
  processedDay?: number;
  rejectReason?: string;
};
type SimSlip = {
  code: string;
  request: SimRequest;
  createdBy: string;
  createdDay: number;
  condition: "Tốt" | "Hư hỏng";
  status: DB.PHIEUBANGIAO["TrangThai"];
  confirmedAt?: string;
  rejectReason?: string;
  rejectedAt?: string;
};
type SimReturn = {
  code: string;
  creator: string; // nhân viên trả
  createdBy?: string; // Quản lý tài sản lập thay (nếu có)
  asset: SimAsset;
  expectedDay: number;
  note: string;
  createdDay: number;
  status: DB.YEUCAUTRA["TrangThai"];
};
type SimRecall = {
  code: string;
  request: SimReturn;
  createdBy: string;
  actualDay: number;
  condition: "Tốt" | "Hư hỏng";
  note: string;
  createdAt: string;
};
type SimDamage = {
  code: string;
  asset: SimAsset;
  holder?: string;
  creator: string;
  description: string;
  createdAt: string;
  status: DB.YEUCAUBAOHONG["TrangThai"];
  receivedBy?: string;
  receivedAt?: string;
};
type SimResult = {
  code: string;
  damage: SimDamage;
  content: string;
  result: "Hoàn tất" | "Chưa hoàn tất" | "Không sửa được";
  note: string;
  by: string;
  at: string;
};
type SimImage = { code: string; damage: SimDamage; fileName: string; size: number; data: string };
type SimEvent = {
  code: string;
  asset: SimAsset;
  type: DB.LICHSUTAISAN["LoaiSuKien"];
  before: string | null;
  after: string;
  content: string;
  doc: string;
  related?: string;
  by: string;
  at: string;
};
type SimNotice = { code: string; to: string; content: string; at: string; day: number };

const requests: SimRequest[] = [];
const slips: SimSlip[] = [];
const returns: SimReturn[] = [];
const recalls: SimRecall[] = [];
const damages: SimDamage[] = [];
const results: SimResult[] = [];
const images: SimImage[] = [];
const events: SimEvent[] = [];
const notices: SimNotice[] = [];
const counters: Record<string, number> = {};
const code = (prefix: string) => {
  counters[prefix] = (counters[prefix] || 0) + 1;
  return `${prefix}${String(counters[prefix]).padStart(6, "0")}`;
};
function logEvent(event: Omit<SimEvent, "code">) {
  events.push({ code: code("LS"), ...event });
}
function notify(to: string | string[], content: string, day: number, at: string) {
  for (const person of Array.isArray(to) ? to : [to])
    notices.push({ code: code("TB"), to: person, content, at, day });
}

// Ảnh minh chứng: ảnh minh họa dạng SVG nhỏ (đại diện cho ảnh chụp thực tế)
function evidenceImage(assetName: string, index: number) {
  const colors = ["#dfe7e2", "#e4e1d8", "#d9e2ea"];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200"><rect width="320" height="200" fill="${colors[index % 3]}"/><rect x="110" y="55" width="100" height="70" rx="10" fill="none" stroke="#5d6f64" stroke-width="6"/><circle cx="160" cy="90" r="20" fill="none" stroke="#5d6f64" stroke-width="6"/><text x="160" y="160" font-family="Arial" font-size="13" fill="#3d4b43" text-anchor="middle">${assetName}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// ---------------------------------------------------------------- Mô phỏng theo ngày
type Event = { day: number; seq: number; run: (day: number) => void };
let queue: Event[] = [];
let seq = 0;
const schedule = (day: number, run: (day: number) => void) => {
  if (day <= LAST_DAY) queue.push({ day, seq: seq++, run });
};
const holdings = new Map<string, SimAsset[]>();
const borrowable = (asset: SimAsset) => asset.type !== "Máy in";
const loanLimit = (type: string) => (type === "Màn hình" ? 2 : 1);
const requesterWeight = (person: Person, asset: SimAsset) => {
  if (person.name === "Nguyễn Văn An")
    return asset.type === "Máy tính xách tay" || asset.type === "Màn hình" ? 40 : 8;
  if (managers.includes(person.name) || technicians.includes(person.name)) return 0.2;
  if (asset.type === "Điện thoại" || asset.type === "Máy tính bảng")
    return person.position.includes("Mobile") || person.team === QA ? 4 : person.team ? 1 : 0.3;
  if (asset.type === "Máy chiếu") return person.department === KDTT || person.team === BA ? 3 : 0.4;
  if (asset.type === "Màn hình") return person.department === KT ? 2 : 0.8;
  return 1;
};

function createDamage(asset: SimAsset, day: number, creatorName: string) {
  const fault = pick(faults[asset.type] || faults["Phụ kiện"]);
  const damage: SimDamage = {
    code: code("BH"),
    asset,
    holder: asset.user === "Chưa cấp phát" ? undefined : asset.user,
    creator: creatorName,
    description: fault.description,
    createdAt: stamp(day),
    status: "Chờ tiếp nhận",
  };
  damages.push(damage);
  const imageCount = weighted([
    [0, 25],
    [1, 50],
    [2, 25],
  ] as Array<[number, number]>);
  for (let i = 0; i < imageCount; i++) {
    const [d, m, y] = damage.createdAt.split(" · ")[0].split("/");
    const time = damage.createdAt.split(" · ")[1].replace(":", "");
    images.push({
      code: code("HA"),
      damage,
      fileName: `IMG_${y}${m}${d}_${time}${i + 1}.jpg`,
      size: int(350_000, 3_400_000),
      data: evidenceImage(asset.name, images.length),
    });
  }
  logEvent({
    asset,
    type: "Báo hỏng",
    before: asset.status,
    after: "Chờ bảo trì",
    content: `Báo hỏng: ${fault.description}`,
    doc: damage.code,
    related: damage.holder,
    by: creatorName,
    at: damage.createdAt,
  });
  notify(
    technicians,
    `Yêu cầu báo hỏng ${damage.code} – ${asset.name} (${asset.code}) đang chờ tiếp nhận.`,
    day,
    damage.createdAt,
  );
  asset.status = "Chờ bảo trì";
  asset.condition = "Hư hỏng";
  const finish = (finishDay: number) => {
    const at = stamp(finishDay, timeBetween(13, 17));
    // Khoảng 4% tài sản không sửa được → Ngừng sử dụng, bỏ người sử dụng, về kho
    if (chance(0.04)) {
      results.push({
        code: code("KQ"),
        damage,
        content: `${fault.partial} Linh kiện hỏng nặng, chi phí sửa vượt giá trị còn lại, không thể sửa chữa.`,
        result: "Không sửa được",
        note: "Đề xuất thanh lý / thay thế.",
        by: damage.receivedBy!,
        at,
      });
      damage.status = "Hoàn tất";
      const holder = asset.user === "Chưa cấp phát" ? undefined : asset.user;
      logEvent({
        asset,
        type: "Ngừng sử dụng",
        before: asset.status,
        after: "Ngừng sử dụng",
        content: `Không sửa được (${damage.code}), tài sản ngừng sử dụng.`,
        doc: damage.code,
        related: holder,
        by: damage.receivedBy!,
        at,
      });
      if (holder) {
        holdings.set(holder, (holdings.get(holder) || []).filter((item) => item !== asset));
        notify(holder, `Tài sản ${asset.name} (${asset.code}) không sửa được và đã ngừng sử dụng.`, finishDay, at);
      }
      notify(managers, `${asset.name} (${asset.code}) không sửa được, đã chuyển Ngừng sử dụng.`, finishDay, at);
      asset.status = "Ngừng sử dụng";
      asset.user = "Chưa cấp phát";
      asset.location = asset.homeLocation;
      return;
    }
    results.push({
      code: code("KQ"),
      damage,
      content: fault.fix,
      result: "Hoàn tất",
      note: pick(maintenanceNotes),
      by: damage.receivedBy!,
      at,
    });
    damage.status = "Hoàn tất";
    asset.condition = "Tốt";
    const after = asset.user === "Chưa cấp phát" ? "Sẵn sàng" : "Đang sử dụng";
    logEvent({
      asset,
      type: "Hoàn tất bảo trì",
      before: asset.status,
      after,
      content: fault.fix,
      doc: damage.code,
      related: damage.holder,
      by: damage.receivedBy!,
      at,
    });
    asset.status = after;
  };
  schedule(day + pendingDelay(day, 0, 2, 0.45), (acceptDay) => {
    damage.status = "Đang xử lý";
    damage.receivedBy = technician();
    damage.receivedAt = stamp(acceptDay, timeBetween(8, 11));
    logEvent({
      asset,
      type: "Tiếp nhận bảo trì",
      before: asset.status,
      after: "Đang bảo trì",
      content: `Tiếp nhận yêu cầu bảo trì ${damage.code}.`,
      doc: damage.code,
      related: damage.holder,
      by: damage.receivedBy,
      at: damage.receivedAt,
    });
    asset.status = "Đang bảo trì";
    if (chance(0.3)) {
      schedule(acceptDay + int(1, 3), (partialDay) => {
        results.push({
          code: code("KQ"),
          damage,
          content: fault.partial,
          result: "Chưa hoàn tất",
          note: "",
          by: damage.receivedBy!,
          at: stamp(partialDay, timeBetween(9, 16)),
        });
        schedule(partialDay + int(2, 7), finish);
      });
    } else schedule(acceptDay + (acceptDay >= LAST_DAY - 15 ? int(2, 30) : int(2, 8)), finish);
  });
}

function scheduleReturn(asset: SimAsset, holder: Person, plannedDay: number) {
  schedule(plannedDay, function attempt(day) {
    if (asset.user !== holder.name) return;
    // Mỗi tài sản tối đa 1 yêu cầu trả đang Chờ thu hồi (BR20)
    if (returns.some((item) => item.asset === asset && item.status === "Chờ thu hồi")) return;
    if (asset.status !== "Đang sử dụng") {
      schedule(day + 5, attempt);
      return;
    }
    // Khoảng 8% yêu cầu trả do Quản lý tài sản lập thay (nhân viên nghỉ việc / chuyển bộ phận)
    const behalfReason = chance(0.08)
      ? pick(["Nhân viên nghỉ việc", "Nhân viên chuyển bộ phận"])
      : undefined;
    const request: SimReturn = {
      code: code("YT"),
      creator: holder.name,
      createdBy: behalfReason ? manager() : undefined,
      asset,
      expectedDay: Math.min(day + int(1, 4), LAST_DAY),
      note: behalfReason ? `${behalfReason}: thu hồi tài sản đang giữ.` : pick(returnNotes),
      createdDay: day,
      status: "Chờ thu hồi",
    };
    returns.push(request);
    const recall = (recallDay: number) => {
      if (asset.status !== "Đang sử dụng" || asset.user !== holder.name) {
        if (asset.user === holder.name) schedule(recallDay + 3, recall);
        return;
      }
      const damaged = chance(0.08);
      const createdBy = manager();
      const slip: SimRecall = {
        code: code("TH"),
        request,
        createdBy,
        actualDay: recallDay,
        condition: damaged ? "Hư hỏng" : "Tốt",
        note: pick(damaged ? recallBadNotes : recallGoodNotes),
        createdAt: stamp(recallDay),
      };
      recalls.push(slip);
      request.status = "Đã hoàn tất";
      logEvent({
        asset,
        type: "Thu hồi",
        before: "Đang sử dụng",
        after: damaged ? "Chờ bảo trì" : "Sẵn sàng",
        content: `Thu hồi tài sản từ ${holder.name}, tình trạng ${slip.condition.toLowerCase()}.`,
        doc: slip.code,
        related: holder.name,
        by: createdBy,
        at: slip.createdAt,
      });
      holdings.set(
        holder.name,
        (holdings.get(holder.name) || []).filter((item) => item !== asset),
      );
      asset.user = "Chưa cấp phát";
      asset.location = asset.homeLocation;
      asset.status = "Sẵn sàng";
      if (damaged) createDamage(asset, recallDay, createdBy);
    };
    schedule(day + (day >= LAST_DAY - 22 ? int(3, 40) : int(1, 4)), recall);
  });
}

function createBorrow(asset: SimAsset, person: Person, day: number) {
  asset.reserved = true;
  const receiveDay = Math.min(day + int(1, 3), LAST_DAY);
  const loanDays =
    asset.type === "Máy chiếu"
      ? int(1, 10)
      : asset.type === "Máy tính bảng" || asset.type === "Điện thoại"
        ? int(30, 180)
        : int(90, 365);
  // Khoảng 15% yêu cầu mượn do Quản lý tài sản lập thay (cấp phát nhân viên mới, giao lâu dài) → duyệt ngay
  const byManager = chance(0.15) ? manager() : undefined;
  const request: SimRequest = {
    code: code("YM"),
    creator: person.name,
    createdBy: byManager,
    asset,
    reason: borrowReason(asset, person),
    receiveDay,
    returnDate: calendarAdd(receiveDay, loanDays),
    createdDay: day,
    status: "Chờ duyệt",
  };
  requests.push(request);
  if (!byManager)
    notify(
      managers,
      `${person.name} gửi yêu cầu mượn ${request.code} – ${asset.name}.`,
      day,
      stamp(day),
    );
  // Cuối kỳ: ~45% yêu cầu chưa được xử lý → còn Chờ duyệt
  const reviewDelay = byManager ? 0 : day >= LAST_DAY - 20 && chance(0.45) ? 99 : lateDelay(day, 0, 2);
  schedule(day + reviewDelay, (reviewDay) => {
    if (!byManager && chance(0.05)) {
      request.status = "Đã hủy";
      asset.reserved = false;
      return;
    }
    const reviewer = byManager ?? manager();
    request.processedBy = reviewer;
    request.processedDay = reviewDay;
    if ((!byManager && chance(0.08)) || asset.status !== "Sẵn sàng") {
      request.status = "Từ chối";
      request.rejectReason = pick(rejectReasons);
      asset.reserved = false;
      notify(
        person.name,
        `Yêu cầu mượn ${request.code} bị từ chối: ${request.rejectReason}`,
        reviewDay,
        stamp(reviewDay),
      );
      return;
    }
    request.status = "Đã duyệt";
    asset.status = "Chờ bàn giao";
    notify(
      person.name,
      `Yêu cầu mượn ${request.code} (${asset.name}) đã được duyệt.`,
      reviewDay,
      stamp(reviewDay),
    );
    schedule(reviewDay + (reviewDay >= LAST_DAY - 22 ? (chance(0.5) ? int(0, 3) : int(3, 40)) : int(0, 1)), (slipDay) => {
      const slip: SimSlip = {
        code: code("BG"),
        request,
        createdBy: reviewer,
        createdDay: slipDay,
        condition: "Tốt",
        status: "Chờ xác nhận",
      };
      slips.push(slip);
      notify(
        person.name,
        `Phiếu bàn giao ${slip.code} cho ${asset.name} đã được lập, vui lòng xác nhận nhận tài sản.`,
        slipDay,
        stamp(slipDay),
      );
      const respond = (responseDay: number, allowReject: boolean) => {
        if (allowReject && chance(responseDay >= LAST_DAY - 20 ? 0.5 : 0.12)) {
          slip.status = "Không xác nhận";
          slip.rejectReason = pick(handoverRejectReasons);
          slip.rejectedAt = stamp(responseDay);
          notify(
            managers,
            `${person.name} không xác nhận phiếu bàn giao ${slip.code}: ${slip.rejectReason}`,
            responseDay,
            slip.rejectedAt,
          );
          // Cuối kỳ: quản lý chưa kịp xử lý → phiếu còn Không xác nhận
          schedule(responseDay + (responseDay >= LAST_DAY - 25 ? int(1, 40) : int(1, 2)), (handleDay) => {
            if (chance(0.6)) {
              slip.status = "Chờ xác nhận";
              slip.rejectReason = undefined;
              slip.rejectedAt = undefined;
              schedule(handleDay + int(0, 2), (day2) => respond(day2, false));
            } else {
              slip.status = "Đã hủy";
              request.status = "Đã hủy";
              asset.status = "Sẵn sàng";
              asset.reserved = false;
            }
          });
          return;
        }
        slip.status = "Đã xác nhận";
        slip.confirmedAt = stamp(responseDay);
        request.status = "Hoàn tất";
        logEvent({
          asset,
          type: "Bàn giao",
          before: "Chờ bàn giao",
          after: "Đang sử dụng",
          content: `Bàn giao tài sản cho ${person.name}.`,
          doc: slip.code,
          related: person.name,
          by: slip.createdBy,
          at: slip.confirmedAt,
        });
        asset.status = "Đang sử dụng";
        asset.reserved = false;
        asset.user = person.name;
        asset.location = person.location;
        holdings.set(person.name, [...(holdings.get(person.name) || []), asset]);
        const plannedReturn = dayFromCalendar(calendarAdd(receiveDay, loanDays));
        const returnDay = chance(0.2)
          ? int(responseDay + 1, Math.max(responseDay + 2, plannedReturn))
          : plannedReturn - int(0, 4);
        scheduleReturn(asset, person, Math.max(returnDay, responseDay + 1));
      };
      schedule(slipDay + pendingDelay(slipDay, 0, 2, 0.4), (responseDay) => respond(responseDay, true));
    });
  });
}

for (let day = 0; day <= LAST_DAY; day++) {
  for (;;) {
    const due = queue
      .filter((event) => event.day <= day)
      .sort((a, b) => a.day - b.day || a.seq - b.seq);
    if (!due.length) break;
    queue = queue.filter((event) => event.day > day);
    for (const event of due) event.run(day);
  }
  const ready = assetList.filter(
    (asset) =>
      borrowable(asset) &&
      asset.status === "Sẵn sàng" &&
      asset.condition === "Tốt" &&
      !asset.reserved &&
      availableFrom(asset) <= day,
  );
  for (const asset of ready) {
    const boost = day >= LAST_DAY - 20 ? 3 : 1;
    if (!chance((asset.type === "Máy chiếu" ? 0.05 : 0.014) * boost)) continue;
    const candidates = people
      .filter(
        (person) =>
          (holdings.get(person.name) || []).filter((item) => item.type === asset.type).length <
          loanLimit(asset.type),
      )
      .map((person): [Person, number] => [person, requesterWeight(person, asset)]);
    if (!candidates.length) continue;
    createBorrow(asset, weighted(candidates), day);
  }
  for (const asset of assetList) {
    if (availableFrom(asset) > day || asset.reserved) continue;
    const rate =
      asset.status === "Đang sử dụng"
        ? 0.0042
        : asset.status === "Sẵn sàng"
          ? asset.type === "Máy in"
            ? 0.004
            : asset.type === "Máy chiếu"
              ? 0.002
              : 0.001
          : 0;
    if (rate && chance(rate * (day >= LAST_DAY - 20 ? 3 : 1))) createDamage(asset, day, manager());
    // Cuối kỳ: thêm yêu cầu trả sớm (nhân viên chủ động trả) để có yêu cầu Chờ thu hồi
    if (day >= LAST_DAY - 20 && asset.status === "Đang sử dụng" && asset.user !== "Chưa cấp phát" && chance(0.006)) {
      const holder = personByName.get(asset.user);
      if (holder) scheduleReturn(asset, holder, day);
    }
  }
}

// ---------------------------------------------------------------- Đổi sang dòng database
const codeOf = (name: string | undefined | null) => (name ? personByName.get(name)!.code : null);
const isoDay = (day: number) => {
  const d = workdays[day];
  return `${d.y}-${pad(d.m)}-${pad(d.d)}`;
};
const isoCal = (d: Day) => `${d.y}-${pad(d.m)}-${pad(d.d)}`;
const isoStamp = (display: string) => {
  const [date, time] = display.split(" · ");
  const [d, m, y] = date.split("/");
  return `${y}-${m}-${d}T${time}:00`;
};
const latest = <T extends { code: string }>(items: T[]) =>
  [...items].sort((a, b) => b.code.localeCompare(a.code)).slice(0, ROWS_PER_TABLE);
const withParents = <T extends { code: string }>(base: T[], extra: T[]) => {
  const codes = new Set(base.map((item) => item.code));
  return [...base, ...extra.filter((item) => !codes.has(item.code))].sort((a, b) =>
    b.code.localeCompare(a.code),
  );
};

// Bảng con lấy 200 dòng mới nhất; bảng cha thêm các dòng được bảng con tham chiếu (khóa ngoại).
const keptSlips = latest(slips);
const keptRecalls = latest(recalls);
const keptImages = [...images].sort((a, b) => b.code.localeCompare(a.code)).slice(0, ROWS_IMAGES);
const keptResults = latest(results);
const keptRequests = withParents(
  latest(requests),
  keptSlips.map((slip) => slip.request),
);
const keptReturns = withParents(
  latest(returns),
  keptRecalls.map((slip) => slip.request),
);
const keptDamages = withParents(latest(damages), [
  ...keptImages.map((image) => image.damage),
  ...keptResults.map((result) => result.damage),
]);
const keptEvents = [...events]
  .sort((a, b) => isoStamp(b.at).localeCompare(isoStamp(a.at)) || b.code.localeCompare(a.code))
  .slice(0, ROWS_LOG);
// Thông báo: giữ 10 thông báo gần nhất của mỗi tài khoản mẫu để demo, phần còn lại là mới nhất
const byTime = (a: SimNotice, b: SimNotice) =>
  isoStamp(b.at).localeCompare(isoStamp(a.at)) || b.code.localeCompare(a.code);
const demoNotices = ["Nguyễn Văn An", "Phạm Minh Châu", "Lê Quốc Huy"].flatMap((name) =>
  notices
    .filter((notice) => notice.to === name)
    .sort(byTime)
    .slice(0, 10),
);
const keptNotices = [
  ...demoNotices,
  ...[...notices].sort(byTime).filter((notice) => !demoNotices.includes(notice)),
]
  .slice(0, ROWS_LOG)
  .sort(byTime);

// Vai trò, quyền (khớp màn hình phân quyền)
const roleCodes: Record<AppRole, string> = {
  "Quản trị hệ thống": "VT01",
  "Quản lý tài sản": "VT02",
  "Nhân viên bảo trì": "VT03",
  "Nhân viên": "VT04",
};
const permissionsByRole: Record<AppRole, string[]> = {
  "Nhân viên": [
    "Đăng nhập",
    "Đăng xuất",
    "Xem danh sách tài sản",
    "Tìm kiếm và lọc tài sản",
    "Xem chi tiết tài sản",
    "Tạo yêu cầu mượn tài sản",
    "Xem danh sách yêu cầu mượn",
    "Xem chi tiết yêu cầu mượn",
    "Tra cứu yêu cầu mượn",
    "Xác nhận nhận tài sản",
    "Tạo yêu cầu trả tài sản",
  ],
  "Quản lý tài sản": [
    "Đăng nhập",
    "Đăng xuất",
    "Thêm tài sản",
    "Xem danh sách tài sản",
    "Tìm kiếm và lọc tài sản",
    "Xem chi tiết tài sản",
    "Cập nhật thông tin tài sản",
    "Xem danh sách nhân viên",
    "Tìm kiếm nhân viên",
    "Xem tài sản đang được giao cho nhân viên",
    "Tạo yêu cầu mượn tài sản",
    "Tạo yêu cầu mượn thay nhân viên",
    "Xem danh sách yêu cầu mượn",
    "Xem chi tiết yêu cầu mượn",
    "Xử lý yêu cầu mượn tài sản",
    "Tra cứu yêu cầu mượn",
    "Lập phiếu bàn giao",
    "Tra cứu phiếu bàn giao",
    "Xử lý phiếu không xác nhận",
    "Tạo yêu cầu trả tài sản",
    "Tạo yêu cầu trả thay nhân viên",
    "Lập phiếu thu hồi",
    "Tra cứu phiếu thu hồi",
    "Tạo yêu cầu báo hỏng tài sản",
    "Xem danh sách yêu cầu báo hỏng",
    "Xem chi tiết yêu cầu báo hỏng",
    "Xem lịch sử bàn giao và thu hồi",
    "Xem lịch sử sử dụng tài sản",
    "Xem lịch sử hư hỏng và bảo trì",
  ],
  "Nhân viên bảo trì": [
    "Đăng nhập",
    "Đăng xuất",
    "Xem danh sách yêu cầu báo hỏng",
    "Xem chi tiết yêu cầu báo hỏng",
    "Tiếp nhận yêu cầu bảo trì",
    "Cập nhật kết quả bảo trì",
    "Xem lịch sử hư hỏng và bảo trì",
  ],
  "Quản trị hệ thống": [
    "Đăng nhập",
    "Đăng xuất",
    "Phân quyền người dùng",
    "Xem lịch sử phân quyền",
  ],
};
const allPermissions = [...new Set(Object.values(permissionsByRole).flat())];
const permissionCode = (name: string) =>
  `Q${String(allPermissions.indexOf(name) + 1).padStart(2, "0")}`;

const holders = new Set(assetList.map((asset) => asset.user));
const keepActive = new Set([
  "Nguyễn Văn An",
  "Trần Thị Bình",
  ...managers,
  ...technicians,
  ...admins,
]);
const disabled = new Set(
  shuffle(
    people.filter(
      (person) =>
        !holders.has(person.name) && !keepActive.has(person.name) && person.department !== BGD,
    ),
  )
    .slice(0, 6)
    .map((person) => person.name),
);
const demoUsernames: Record<string, string> = {
  "Nguyễn Văn An": "nguyenvanan",
  "Phạm Minh Châu": "phamminhchau",
  "Lê Quốc Huy": "lequochuy",
  "Võ Thanh Hà": "vothanhha",
};
for (const username of Object.values(demoUsernames)) usedUsernames.add(username);
const teamLabel: Record<string, string> = {
  [BA]: "Nhóm BA/Product",
  [DEV]: "Nhóm Lập trình",
  [QA]: "Nhóm QA/QC",
};

const db: DB.Database & { TAIKHOAN: Array<DB.TAIKHOAN & { MatKhau?: string }> } = {
  NHANVIEN: [...people]
    .sort((a, b) => b.code.localeCompare(a.code))
    .map((person) => ({
      MaNV: person.code,
      HoTen: person.name,
      PhongBan: person.team
        ? `${person.department} – ${teamLabel[person.team]}`
        : person.department,
    })),
  VAITRO: (Object.entries(roleCodes) as Array<[AppRole, string]>).map(([TenVT, MaVT]) => ({
    MaVT,
    TenVT,
  })),
  QUYEN: allPermissions.map((TenQuyen) => ({ MaQuyen: permissionCode(TenQuyen), TenQuyen })),
  VAITRO_QUYEN: (Object.entries(permissionsByRole) as Array<[AppRole, string[]]>).flatMap(
    ([role, list]) =>
      list.map((name) => ({ MaVT: roleCodes[role], MaQuyen: permissionCode(name) })),
  ),
  TAIKHOAN: [...people]
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((person, index) => {
      let username = demoUsernames[person.name];
      if (!username) {
        const base = plain(person.name).replace(/\s+/g, "");
        username = base;
        for (let n = 2; usedUsernames.has(username); n++) username = `${base}${n}`;
        usedUsernames.add(username);
      }
      const role = roleOf(person.name);
      const changed = role !== "Nhân viên" || disabled.has(person.name) || chance(0.25);
      const changedDay = int(Math.floor(LAST_DAY * 0.4), LAST_DAY);
      return {
        MaTK: `TK${String(index + 1).padStart(6, "0")}`,
        MaNV: person.code,
        MaVT: roleCodes[role],
        TenDangNhap: username,
        TrangThai: disabled.has(person.name) ? ("Vô hiệu hóa" as const) : ("Hoạt động" as const),
        SoLanSai: 0,
        KhoaDen: null,
        NguoiCapNhatPQ: changed
          ? codeOf(
              weighted([
                [admins[0], 75],
                [admins[1], 25],
              ]),
            )
          : null,
        NgayCapNhatPQ: changed ? `${isoDay(changedDay)}T${timeBetween(8, 17)}:00` : null,
      };
    })
    .sort((a, b) => b.MaTK.localeCompare(a.MaTK)),
  TAISAN: [...assetList]
    .sort((a, b) => b.code.localeCompare(a.code))
    .map((asset) => ({
      MaTS: asset.code,
      TenTS: asset.name,
      LoaiTS: asset.type,
      NhomTS: asset.group,
      NgayGhiNhan: isoCal(asset.bought),
      NguyenGia: Number(asset.price.replace(/[^\d]/g, "")),
      ViTriLuuGiu: asset.location,
      TinhTrang: asset.condition,
      TrangThai: asset.status,
      MaNVSuDung: asset.user === "Chưa cấp phát" ? null : codeOf(asset.user),
    })),
  YEUCAUMUON: keptRequests.map((request) => ({
    MaYCM: request.code,
    MaNV: codeOf(request.creator)!,
    NguoiTao: codeOf(request.createdBy ?? request.creator)!,
    MaTS: request.asset.code,
    LyDoMuon: request.reason,
    NgayDKNhan: isoDay(request.receiveDay),
    NgayDKTra: isoCal(request.returnDate),
    NgayTao: isoDay(request.createdDay),
    TrangThai: request.status,
    NguoiXuLy: codeOf(request.processedBy),
    NgayXuLy: request.processedDay === undefined ? null : isoDay(request.processedDay),
    LyDoTuChoi: request.rejectReason ?? null,
  })),
  PHIEUBANGIAO: keptSlips.map((slip) => ({
    MaPBG: slip.code,
    MaYCM: slip.request.code,
    NguoiLap: codeOf(slip.createdBy)!,
    NgayLap: isoDay(slip.createdDay),
    TinhTrangGiao: slip.condition,
    TrangThai: slip.status,
    NgayXacNhan: slip.confirmedAt ? isoStamp(slip.confirmedAt) : null,
    LyDoKhongXN: slip.rejectReason ?? null,
    NgayKhongXN: slip.rejectedAt ? isoStamp(slip.rejectedAt) : null,
  })),
  YEUCAUTRA: keptReturns.map((request) => ({
    MaYCT: request.code,
    MaNV: codeOf(request.creator)!,
    NguoiTao: codeOf(request.createdBy ?? request.creator)!,
    MaTS: request.asset.code,
    NgayDKTra: isoDay(request.expectedDay),
    GhiChu: request.note,
    NgayTao: isoDay(request.createdDay),
    TrangThai: request.status,
  })),
  PHIEUTHUHOI: keptRecalls.map((slip) => ({
    MaPTH: slip.code,
    MaYCT: slip.request.code,
    NguoiLap: codeOf(slip.createdBy)!,
    NgayThuHoi: isoDay(slip.actualDay),
    TinhTrangThuHoi: slip.condition,
    GhiChu: slip.note,
    NgayLap: isoStamp(slip.createdAt),
  })),
  YEUCAUBAOHONG: keptDamages.map((damage) => ({
    MaYCBH: damage.code,
    MaTS: damage.asset.code,
    MaNVSuDung: codeOf(damage.holder),
    NguoiTao: codeOf(damage.creator)!,
    MoTaHuHong: damage.description,
    NgayTao: isoStamp(damage.createdAt),
    TrangThai: damage.status,
    NguoiTiepNhan: codeOf(damage.receivedBy),
    NgayTiepNhan: damage.receivedAt ? isoStamp(damage.receivedAt) : null,
  })),
  HINHANHMINHCHUNG: keptImages.map((image) => ({
    MaHA: image.code,
    MaYCBH: image.damage.code,
    TenTep: image.fileName,
    DinhDang: "jpg",
    DungLuong: image.size,
    DuongDan: image.data,
  })),
  KETQUABAOTRI: keptResults.map((result) => ({
    MaKQ: result.code,
    MaYCBH: result.damage.code,
    NoiDungXuLy: result.content,
    KetQua: result.result,
    GhiChu: result.note,
    NguoiCapNhat: codeOf(result.by)!,
    NgayCapNhat: isoStamp(result.at),
  })),
  LICHSUTAISAN: keptEvents.map((event) => ({
    MaLS: event.code,
    MaTS: event.asset.code,
    LoaiSuKien: event.type,
    TrangThaiTruoc: event.before,
    TrangThaiSau: event.after,
    NoiDung: event.content,
    MaChungTu: event.doc,
    MaNVLienQuan: codeOf(event.related),
    NguoiThucHien: codeOf(event.by)!,
    ThoiDiem: isoStamp(event.at),
  })),
  THONGBAO: keptNotices.map((notice) => ({
    MaTB: notice.code,
    MaNV: codeOf(notice.to)!,
    NoiDung: notice.content,
    ThoiDiemGui: isoStamp(notice.at),
    DaDoc: notice.day < LAST_DAY - 5 ? chance(0.95) : chance(0.3),
  })),
  LICHSUPHANQUYEN: [],
};

// ---------------------------------------------------------------- Sử dụng lâu dài (NgayDKTra = null)
// Khoảng 30% yêu cầu mượn đã Hoàn tất mà nhân viên vẫn đang giữ tài sản được coi là mượn lâu dài.
{
  const latestByAsset = new Map<string, DB.YEUCAUMUON>();
  for (const row of db.YEUCAUMUON) {
    const current = latestByAsset.get(row.MaTS);
    if (!current || row.NgayTao > current.NgayTao) latestByAsset.set(row.MaTS, row);
  }
  const assetByCode = new Map(db.TAISAN.map((row) => [row.MaTS, row]));
  for (const row of latestByAsset.values()) {
    const asset = assetByCode.get(row.MaTS);
    if (
      row.TrangThai === "Hoàn tất" &&
      asset?.TrangThai === "Đang sử dụng" &&
      asset.MaNVSuDung === row.MaNV &&
      chance(0.3)
    )
      row.NgayDKTra = null;
  }
}

// ---------------------------------------------------------------- Lịch sử phân quyền
// Mỗi tài khoản đã được cập nhật phân quyền (NguoiCapNhatPQ) có 1 dòng lịch sử:
// vai trò khác "Nhân viên" là được nâng từ Nhân viên; tài khoản Nhân viên đã cập nhật là được chuyển
// về từ Nhân viên bảo trì.
db.LICHSUPHANQUYEN = db.TAIKHOAN.filter((row) => row.NguoiCapNhatPQ && row.NgayCapNhatPQ)
  .sort((a, b) => a.NgayCapNhatPQ!.localeCompare(b.NgayCapNhatPQ!))
  .map((row, index) => ({
    MaLSPQ: `PQ${String(index + 1).padStart(6, "0")}`,
    MaTK: row.MaTK,
    MaVTCu:
      row.MaVT === roleCodes["Nhân viên"] ? roleCodes["Nhân viên bảo trì"] : roleCodes["Nhân viên"],
    MaVTMoi: row.MaVT,
    NguoiThucHien: row.NguoiCapNhatPQ!,
    ThoiDiem: row.NgayCapNhatPQ!,
  }))
  .reverse();

// ---------------------------------------------------------------- Ghi file
fs.mkdirSync(path.join(root, "src/data"), { recursive: true });
fs.writeFileSync(path.join(root, "src/data/seed.json"), JSON.stringify(db));

const literal = (value: unknown): string => {
  if (value === null || value === undefined) return "null";
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
};
const order: DB.TableName[] = [
  "NHANVIEN",
  "VAITRO",
  "QUYEN",
  "VAITRO_QUYEN",
  "TAIKHOAN",
  "TAISAN",
  "YEUCAUMUON",
  "PHIEUBANGIAO",
  "YEUCAUTRA",
  "PHIEUTHUHOI",
  "YEUCAUBAOHONG",
  "HINHANHMINHCHUNG",
  "KETQUABAOTRI",
  "LICHSUTAISAN",
  "THONGBAO",
  "LICHSUPHANQUYEN",
];
const titles: Record<DB.TableName, string> = {
  NHANVIEN: "Nhân viên (đồng bộ từ hệ thống nhân sự)",
  VAITRO: "Vai trò",
  QUYEN: "Quyền",
  VAITRO_QUYEN: "Quyền của từng vai trò",
  TAIKHOAN: "Tài khoản (mật khẩu 123456, mã hóa bcrypt)",
  TAISAN: "Tài sản",
  YEUCAUMUON: "Yêu cầu mượn",
  PHIEUBANGIAO: "Phiếu bàn giao",
  YEUCAUTRA: "Yêu cầu trả",
  PHIEUTHUHOI: "Phiếu thu hồi",
  YEUCAUBAOHONG: "Yêu cầu báo hỏng",
  HINHANHMINHCHUNG: "Hình ảnh minh chứng",
  KETQUABAOTRI: "Kết quả bảo trì",
  LICHSUTAISAN: "Lịch sử tài sản",
  THONGBAO: "Thông báo",
  LICHSUPHANQUYEN: "Lịch sử phân quyền",
};
function insertSql(name: DB.TableName) {
  const rows = db[name] as Array<Record<string, unknown>>;
  const columns = Object.keys(rows[0]);
  const extra = name === "TAIKHOAN" ? ', "MatKhau"' : "";
  const passwordValue =
    name === "TAIKHOAN" ? ", extensions.crypt('123456', extensions.gen_salt('bf', 8))" : "";
  const values = rows.map(
    (row) => `  (${columns.map((column) => literal(row[column])).join(", ")}${passwordValue})`,
  );
  return `-- ${titles[name]}: ${rows.length} dòng\ninsert into public."${name}" (${columns.map((column) => `"${column}"`).join(", ")}${extra}) values\n${values.join(",\n")};\n`;
}
const sql = [
  "-- =====================================================================",
  "-- DỮ LIỆU MẪU HỆ THỐNG QUẢN LÝ TÀI SẢN NINEPLUS (16 bảng theo ERD)",
  "-- Sinh tự động bởi scripts/generate-seed.ts — không sửa tay.",
  "-- Chạy SAU file 01_schema.sql. Mật khẩu mọi tài khoản: 123456",
  "-- =====================================================================",
  "",
  "begin;",
  "",
  `truncate table ${[...order]
    .reverse()
    .map((name) => `public."${name}"`)
    .join(", ")} cascade;`,
  "",
  ...order.map(insertSql),
  "commit;",
  "",
].join("\n");
fs.mkdirSync(path.join(root, "supabase"), { recursive: true });
fs.writeFileSync(path.join(root, "supabase/02_seed.sql"), sql);

console.log("Số dòng:", Object.fromEntries(order.map((name) => [name, db[name].length])));
const count = (rows: Array<{ TrangThai: string }>) =>
  rows.reduce<Record<string, number>>(
    (acc, row) => ({ ...acc, [row.TrangThai]: (acc[row.TrangThai] || 0) + 1 }),
    {},
  );
console.log("TAISAN:", count(db.TAISAN));
console.log("YEUCAUMUON:", count(db.YEUCAUMUON));
console.log("PHIEUBANGIAO:", count(db.PHIEUBANGIAO));
console.log("YEUCAUBAOHONG:", count(db.YEUCAUBAOHONG));
console.log("THONGBAO chưa đọc:", db.THONGBAO.filter((row) => !row.DaDoc).length);
console.log(
  "Thông báo của nguyenvanan / phamminhchau / lequochuy:",
  ["Nguyễn Văn An", "Phạm Minh Châu", "Lê Quốc Huy"].map(
    (name) => db.THONGBAO.filter((row) => row.MaNV === codeOf(name)).length,
  ),
);
