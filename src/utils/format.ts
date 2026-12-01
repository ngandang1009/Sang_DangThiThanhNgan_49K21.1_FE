// CÁC HÀM ĐỊNH DẠNG DÙNG CHUNG
// Ngày giờ hiện tại, đổi qua lại giữa ô chọn ngày (yyyy-mm-dd) và cách hiển thị (dd/mm/yyyy),
// chữ viết tắt cho ảnh đại diện.

import { isoToDate, isoToDateTime, nowIso } from "../data/db";

export const nowDisplay = () => isoToDateTime(nowIso());

export const todayDisplay = () => isoToDate(nowIso());

/** Chữ viết tắt cho ảnh đại diện: "Phạm Minh Châu" -> "PC" */
export function initials(name: string) {
  const parts = name.trim().split(" ").filter(Boolean);
  if (!parts[0]) return "";
  return `${parts[0][0]}${parts.length > 1 ? parts[parts.length - 1][0] : ""}`.toUpperCase();
}

export function toInputDate(date?: string) {
  if (!date) return "";
  const [day, month, year] = date.split("/");
  return `${year}-${month}-${day}`;
}

export function formatInputDate(value: string) {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}
