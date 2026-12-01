// Lớp truy cập dữ liệu: đọc/ghi 16 bảng trên Supabase. Khi chưa cấu hình Supabase,
// web dùng dữ liệu mẫu trong src/data/seed.json (thay đổi chỉ nằm trong trình duyệt).

import { createClient } from "@supabase/supabase-js";
import { useCallback, useRef, useState } from "react";
import { keyOf, TABLES, type Database, type TableName } from "./db";
import type { AppRole } from "./types";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase = url && anonKey ? createClient(url, anonKey) : null;
export const isDatabaseConnected = !!supabase;

export const emptyDatabase = (): Database =>
  Object.fromEntries(TABLES.map((table) => [table.name, []])) as unknown as Database;

async function loadSeed(): Promise<Database> {
  const seed = (await import("./seed.json")).default as unknown as Database;
  return JSON.parse(JSON.stringify(seed)) as Database;
}

const orderColumn: Partial<Record<TableName, string>> = {
  LICHSUTAISAN: "ThoiDiem",
  THONGBAO: "ThoiDiemGui",
  LICHSUPHANQUYEN: "ThoiDiem",
  VAITRO_QUYEN: "MaVT",
};

export async function loadAll(): Promise<Database> {
  if (!supabase) return loadSeed();
  const entries = await Promise.all(
    TABLES.map(async (table) => {
      const rows: Record<string, unknown>[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase
          .from(table.name)
          .select(table.columns.join(","))
          .order(orderColumn[table.name] || table.key.split(",")[0], { ascending: false })
          .range(from, from + 999);
        if (error) throw new Error(`${table.name}: ${error.message}`);
        rows.push(...(data as unknown as Record<string, unknown>[]));
        if (data.length < 1000) break;
      }
      return [table.name, rows] as const;
    }),
  );
  return Object.fromEntries(entries) as unknown as Database;
}

export type LoginResult =
  | { ok: true; employeeCode: string; fullName: string; role: AppRole }
  | {
      ok: false;
      reason: "wrong" | "disabled" | "system" | "locked";
      seconds?: number;
      remaining?: number;
    };

const localAttempts = new Map<string, { wrong: number; lockedUntil: number }>();

export async function login(username: string, password: string): Promise<LoginResult> {
  if (!supabase) {
    // Chế độ chưa kết nối database: kiểm tra bằng dữ liệu mẫu, mật khẩu chung 123456
    const seed = await loadSeed();
    const account = seed.TAIKHOAN.find((row) => row.TenDangNhap === username);
    if (!account) return { ok: false, reason: "wrong" };
    const state = localAttempts.get(username) || { wrong: 0, lockedUntil: 0 };
    if (state.lockedUntil > Date.now())
      return {
        ok: false,
        reason: "locked",
        seconds: Math.ceil((state.lockedUntil - Date.now()) / 1000),
      };
    if (password !== "123456") {
      state.wrong += 1;
      if (state.wrong >= 5) {
        localAttempts.set(username, { wrong: 0, lockedUntil: Date.now() + 300_000 });
        return { ok: false, reason: "locked", seconds: 300 };
      }
      localAttempts.set(username, state);
      return { ok: false, reason: "wrong", remaining: 5 - state.wrong };
    }
    localAttempts.delete(username);
    if (account.TrangThai !== "Hoạt động") return { ok: false, reason: "disabled" };
    const employee = seed.NHANVIEN.find((row) => row.MaNV === account.MaNV)!;
    const role = seed.VAITRO.find((row) => row.MaVT === account.MaVT)!.TenVT as AppRole;
    return { ok: true, employeeCode: employee.MaNV, fullName: employee.HoTen, role };
  }
  const { data, error } = await supabase.rpc("dang_nhap", {
    p_ten_dang_nhap: username,
    p_mat_khau: password,
  });
  if (error || !data) return { ok: false, reason: "system" };
  if (!data.ok)
    return { ok: false, reason: data.reason, seconds: data.seconds, remaining: data.remaining };
  return { ok: true, employeeCode: data.MaNV, fullName: data.HoTen, role: data.TenVT };
}

// ---------------------------------------------------------------- Ghi xuống database
type Row = Record<string, unknown>;
let saveQueue: Promise<void> = Promise.resolve();

function keyFilter(name: TableName, row: Row) {
  const table = TABLES.find((item) => item.name === name)!;
  return table.key.split(",").map((column) => [column, row[column]] as const);
}

async function persist(
  name: TableName,
  inserted: Row[],
  updated: Array<[Row, Row]>,
  removed: Row[],
) {
  if (!supabase) return;
  if (inserted.length) {
    const { error } = await supabase.from(name).insert(inserted);
    if (error) throw new Error(error.message);
  }
  for (const [before, after] of updated) {
    // Chỉ gửi các cột thay đổi (bảng TAIKHOAN chỉ cho sửa một số cột)
    const changes = Object.fromEntries(
      Object.entries(after).filter(
        ([column, value]) => JSON.stringify(before[column]) !== JSON.stringify(value),
      ),
    );
    let query = supabase.from(name).update(changes);
    for (const [column, value] of keyFilter(name, after)) query = query.eq(column, value as string);
    const { error } = await query;
    if (error) throw new Error(error.message);
  }
  for (const row of removed) {
    let query = supabase.from(name).delete();
    for (const [column, value] of keyFilter(name, row)) query = query.eq(column, value as string);
    const { error } = await query;
    if (error) throw new Error(error.message);
  }
}

type Updater<T> = T[] | ((current: T[]) => T[]);

/**
 * Giữ toàn bộ dữ liệu 16 bảng trong bộ nhớ. Mỗi lần cập nhật một bảng, các dòng mới/sửa/xóa
 * được lưu xuống database theo đúng thứ tự gọi (bảng cha trước, bảng con sau).
 */
export function useDatabase(onError: (message: string) => void) {
  const [db, setDb] = useState<Database>(emptyDatabase);
  const ref = useRef<Database>(db);
  const errorRef = useRef(onError);
  errorRef.current = onError;

  const update = useCallback(
    <K extends TableName>(
      name: K,
      updater: Updater<Database[K][number]>,
      errorMessage?: string,
    ) => {
      const previous = ref.current[name] as Database[K][number][];
      const next = typeof updater === "function" ? updater(previous) : updater;
      ref.current = { ...ref.current, [name]: next };
      setDb(ref.current);
      const before = new Map(previous.map((row) => [keyOf(name, row), row as Row]));
      const nextKeys = new Set<string>();
      const inserted: Row[] = [];
      const updated: Array<[Row, Row]> = [];
      for (const row of next as Row[]) {
        const key = keyOf(name, row);
        nextKeys.add(key);
        const old = before.get(key);
        if (!old) inserted.push(row);
        else if (JSON.stringify(old) !== JSON.stringify(row)) updated.push([old, row]);
      }
      const removed = [...before.entries()]
        .filter(([key]) => !nextKeys.has(key))
        .map(([, row]) => row);
      if (!inserted.length && !updated.length && !removed.length) return;
      saveQueue = saveQueue
        .then(() => persist(name, inserted, updated, removed))
        .catch((error: Error) => {
          console.error(name, error);
          errorRef.current(errorMessage || `Không lưu được dữ liệu vào database: ${error.message}`);
        });
    },
    [],
  );

  const reset = useCallback((data: Database) => {
    ref.current = data;
    setDb(data);
  }, []);

  return { db, ref, update, reset };
}
