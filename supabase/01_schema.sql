-- =====================================================================
-- CƠ SỞ DỮ LIỆU HỆ THỐNG QUẢN LÝ TÀI SẢN NINEPLUS (PostgreSQL / Supabase)
-- 16 bảng theo đúng ERD. Tên bảng/cột đặt trong dấu nháy kép để giữ nguyên chữ hoa.
-- Chạy file này TRƯỚC, sau đó chạy 02_seed.sql. Chạy lại được nhiều lần.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- Xóa cấu trúc cũ (bản 13 bảng tiếng Anh) nếu còn
drop function if exists public.dang_nhap(text, text);
drop table if exists public.maintenance_history, public.usage_history, public.transfer_history,
  public.damage_reports, public.recall_slips, public.return_requests, public.handover_slips,
  public.borrow_requests, public.user_credentials, public.app_users, public.assets,
  public.employees, public.departments cascade;

drop table if exists public."LICHSUPHANQUYEN", public."THONGBAO", public."LICHSUTAISAN", public."KETQUABAOTRI",
  public."HINHANHMINHCHUNG", public."YEUCAUBAOHONG", public."PHIEUTHUHOI", public."YEUCAUTRA",
  public."PHIEUBANGIAO", public."YEUCAUMUON", public."TAISAN", public."TAIKHOAN",
  public."VAITRO_QUYEN", public."QUYEN", public."VAITRO", public."NHANVIEN" cascade;

-- ---------------------------------------------------------------------
-- 1. NHANVIEN – đồng bộ từ hệ thống nhân sự, hệ thống chỉ tra cứu
-- ---------------------------------------------------------------------
create table public."NHANVIEN" (
  "MaNV"      varchar(10)  primary key check ("MaNV" ~ '^NV[0-9]{6}$'),
  "HoTen"     varchar(100) not null,
  "PhongBan"  varchar(150) not null
);
comment on table public."NHANVIEN" is 'Nhân viên, đồng bộ từ hệ thống quản lý nhân sự (chỉ tra cứu)';

-- ---------------------------------------------------------------------
-- 2-4. VAITRO, QUYEN, VAITRO_QUYEN
-- ---------------------------------------------------------------------
create table public."VAITRO" (
  "MaVT"   varchar(10)  primary key,
  "TenVT"  varchar(50)  not null unique
);

create table public."QUYEN" (
  "MaQuyen"   varchar(10)  primary key,
  "TenQuyen"  varchar(100) not null unique
);

create table public."VAITRO_QUYEN" (
  "MaVT"     varchar(10) not null references public."VAITRO" ("MaVT") on delete cascade,
  "MaQuyen"  varchar(10) not null references public."QUYEN" ("MaQuyen") on delete cascade,
  primary key ("MaVT", "MaQuyen")
);

-- ---------------------------------------------------------------------
-- 5. TAIKHOAN – MatKhau lưu dạng mã hóa bcrypt, web không đọc được cột này
-- ---------------------------------------------------------------------
create table public."TAIKHOAN" (
  "MaTK"            varchar(10)  primary key,
  "MaNV"            varchar(10)  not null unique references public."NHANVIEN" ("MaNV"),
  "MaVT"            varchar(10)  not null references public."VAITRO" ("MaVT"),
  "TenDangNhap"     varchar(50)  not null unique,
  "MatKhau"         varchar(100) not null,
  "TrangThai"       varchar(20)  not null default 'Hoạt động' check ("TrangThai" in ('Hoạt động', 'Vô hiệu hóa')),
  "SoLanSai"        smallint     not null default 0 check ("SoLanSai" >= 0),
  "KhoaDen"         timestamp,
  "NguoiCapNhatPQ"  varchar(10)  references public."NHANVIEN" ("MaNV"),
  "NgayCapNhatPQ"   timestamp
);
comment on column public."TAIKHOAN"."MatKhau" is 'Mật khẩu đã mã hóa bcrypt';
comment on column public."TAIKHOAN"."KhoaDen" is 'Tài khoản bị khóa đến thời điểm này sau 5 lần nhập sai';

-- ---------------------------------------------------------------------
-- 6. TAISAN
-- ---------------------------------------------------------------------
create table public."TAISAN" (
  "MaTS"         varchar(10)  primary key check ("MaTS" ~ '^TS[0-9]{6}$'),
  "TenTS"        varchar(150) not null,
  "LoaiTS"       varchar(50)  not null check ("LoaiTS" in ('Máy tính xách tay', 'Màn hình', 'Điện thoại', 'Máy in', 'Phụ kiện', 'Máy tính bảng', 'Máy chiếu')),
  "NhomTS"       varchar(50)  not null check ("NhomTS" in ('Thiết bị CNTT', 'Thiết bị di động', 'Thiết bị văn phòng')),
  "NgayGhiNhan"  date         not null,
  "NguyenGia"    bigint       not null check ("NguyenGia" >= 0),
  "ViTriLuuGiu"  varchar(150) not null,
  "TinhTrang"    varchar(20)  not null check ("TinhTrang" in ('Tốt', 'Hư hỏng')),
  "TrangThai"    varchar(20)  not null check ("TrangThai" in ('Sẵn sàng', 'Chờ bàn giao', 'Đang sử dụng', 'Chờ bảo trì', 'Đang bảo trì', 'Ngừng sử dụng')),
  "MaNVSuDung"   varchar(10)  references public."NHANVIEN" ("MaNV")
);
comment on column public."TAISAN"."MaNVSuDung" is 'Nhân viên đang giữ tài sản (null = chưa cấp phát)';
comment on column public."TAISAN"."TrangThai" is 'Ngừng sử dụng: tài sản hư hỏng không sửa được, không cho mượn / báo hỏng nữa';

-- ---------------------------------------------------------------------
-- 7-8. YEUCAUMUON -> PHIEUBANGIAO (mỗi yêu cầu tối đa 1 phiếu)
-- ---------------------------------------------------------------------
create table public."YEUCAUMUON" (
  "MaYCM"       varchar(10)  primary key check ("MaYCM" ~ '^YM[0-9]{6}$'),
  "MaNV"        varchar(10)  not null references public."NHANVIEN" ("MaNV"),
  "NguoiTao"    varchar(10)  not null references public."NHANVIEN" ("MaNV"),
  "MaTS"        varchar(10)  not null references public."TAISAN" ("MaTS"),
  "LyDoMuon"    varchar(500) not null,
  "NgayDKNhan"  date         not null,
  "NgayDKTra"   date,
  "NgayTao"     date         not null,
  "TrangThai"   varchar(20)  not null check ("TrangThai" in ('Chờ duyệt', 'Đã duyệt', 'Từ chối', 'Hoàn tất', 'Đã hủy')),
  "NguoiXuLy"   varchar(10)  references public."NHANVIEN" ("MaNV"),
  "NgayXuLy"    date,
  "LyDoTuChoi"  varchar(500),
  check ("NgayDKTra" is null or "NgayDKTra" >= "NgayDKNhan")
);
comment on column public."YEUCAUMUON"."MaNV" is 'Nhân viên mượn (người nhận tài sản)';
comment on column public."YEUCAUMUON"."NguoiTao" is 'Người lập yêu cầu: chính nhân viên, hoặc Quản lý tài sản lập thay';
comment on column public."YEUCAUMUON"."NgayDKTra" is 'Không bắt buộc: null = sử dụng lâu dài, trả khi có yêu cầu trả';

create table public."PHIEUBANGIAO" (
  "MaPBG"          varchar(10)  primary key check ("MaPBG" ~ '^BG[0-9]{6}$'),
  "MaYCM"          varchar(10)  not null unique references public."YEUCAUMUON" ("MaYCM"),
  "NguoiLap"       varchar(10)  not null references public."NHANVIEN" ("MaNV"),
  "NgayLap"        date         not null,
  "TinhTrangGiao"  varchar(20)  not null check ("TinhTrangGiao" in ('Tốt', 'Hư hỏng')),
  "TrangThai"      varchar(20)  not null check ("TrangThai" in ('Chờ xác nhận', 'Đã xác nhận', 'Không xác nhận', 'Đã hủy')),
  "NgayXacNhan"    timestamp,
  "LyDoKhongXN"    varchar(500),
  "NgayKhongXN"    timestamp
);
comment on column public."PHIEUBANGIAO"."MaYCM" is 'UNIQUE: mỗi yêu cầu mượn chỉ được lập 1 phiếu bàn giao (BR18)';

-- ---------------------------------------------------------------------
-- 9-10. YEUCAUTRA -> PHIEUTHUHOI (mỗi yêu cầu tối đa 1 phiếu)
-- ---------------------------------------------------------------------
create table public."YEUCAUTRA" (
  "MaYCT"      varchar(10)  primary key check ("MaYCT" ~ '^YT[0-9]{6}$'),
  "MaNV"       varchar(10)  not null references public."NHANVIEN" ("MaNV"),
  "NguoiTao"   varchar(10)  not null references public."NHANVIEN" ("MaNV"),
  "MaTS"       varchar(10)  not null references public."TAISAN" ("MaTS"),
  "NgayDKTra"  date         not null,
  "GhiChu"     varchar(500) not null default '',
  "NgayTao"    date         not null,
  "TrangThai"  varchar(20)  not null check ("TrangThai" in ('Chờ thu hồi', 'Đã hoàn tất'))
);
comment on column public."YEUCAUTRA"."MaNV" is 'Nhân viên đang giữ tài sản cần trả';
comment on column public."YEUCAUTRA"."NguoiTao" is 'Người lập yêu cầu: chính nhân viên, hoặc Quản lý tài sản lập thay (nghỉ việc, chuyển bộ phận)';

create table public."PHIEUTHUHOI" (
  "MaPTH"            varchar(10)  primary key check ("MaPTH" ~ '^TH[0-9]{6}$'),
  "MaYCT"            varchar(10)  not null unique references public."YEUCAUTRA" ("MaYCT"),
  "NguoiLap"         varchar(10)  not null references public."NHANVIEN" ("MaNV"),
  "NgayThuHoi"       date         not null,
  "TinhTrangThuHoi"  varchar(20)  not null check ("TinhTrangThuHoi" in ('Tốt', 'Hư hỏng')),
  "GhiChu"           varchar(500) not null default '',
  "NgayLap"          timestamp    not null
);

-- ---------------------------------------------------------------------
-- 11-13. YEUCAUBAOHONG, HINHANHMINHCHUNG, KETQUABAOTRI
-- ---------------------------------------------------------------------
create table public."YEUCAUBAOHONG" (
  "MaYCBH"         varchar(10)  primary key check ("MaYCBH" ~ '^BH[0-9]{6}$'),
  "MaTS"           varchar(10)  not null references public."TAISAN" ("MaTS"),
  "MaNVSuDung"     varchar(10)  references public."NHANVIEN" ("MaNV"),
  "NguoiTao"       varchar(10)  not null references public."NHANVIEN" ("MaNV"),
  "MoTaHuHong"     varchar(1000) not null,
  "NgayTao"        timestamp    not null,
  "TrangThai"      varchar(20)  not null check ("TrangThai" in ('Chờ tiếp nhận', 'Đang xử lý', 'Hoàn tất')),
  "NguoiTiepNhan"  varchar(10)  references public."NHANVIEN" ("MaNV"),
  "NgayTiepNhan"   timestamp
);
comment on column public."YEUCAUBAOHONG"."MaNVSuDung" is 'Người đang giữ tài sản tại thời điểm báo hỏng';

create table public."HINHANHMINHCHUNG" (
  "MaHA"       varchar(10)  primary key check ("MaHA" ~ '^HA[0-9]{6}$'),
  "MaYCBH"     varchar(10)  not null references public."YEUCAUBAOHONG" ("MaYCBH") on delete cascade,
  "TenTep"     varchar(255) not null,
  "DinhDang"   varchar(10)  not null check ("DinhDang" in ('jpg', 'jpeg', 'png', 'webp', 'svg')),
  "DungLuong"  integer      not null check ("DungLuong" > 0),
  "DuongDan"   text
);
comment on column public."HINHANHMINHCHUNG"."DungLuong" is 'Dung lượng tệp (byte)';
comment on column public."HINHANHMINHCHUNG"."DuongDan" is 'Đường dẫn / nội dung ảnh để hiển thị';

create table public."KETQUABAOTRI" (
  "MaKQ"          varchar(10)  primary key check ("MaKQ" ~ '^KQ[0-9]{6}$'),
  "MaYCBH"        varchar(10)  not null references public."YEUCAUBAOHONG" ("MaYCBH") on delete cascade,
  "NoiDungXuLy"   varchar(1000) not null,
  "KetQua"        varchar(20)  not null check ("KetQua" in ('Hoàn tất', 'Chưa hoàn tất', 'Không sửa được')),
  "GhiChu"        varchar(500) not null default '',
  "NguoiCapNhat"  varchar(10)  not null references public."NHANVIEN" ("MaNV"),
  "NgayCapNhat"   timestamp    not null
);

-- ---------------------------------------------------------------------
-- 14. LICHSUTAISAN – sự kiện trong vòng đời tài sản
-- ---------------------------------------------------------------------
create table public."LICHSUTAISAN" (
  "MaLS"            varchar(10)  primary key check ("MaLS" ~ '^LS[0-9]{6}$'),
  "MaTS"            varchar(10)  not null references public."TAISAN" ("MaTS"),
  "LoaiSuKien"      varchar(30)  not null check ("LoaiSuKien" in ('Bàn giao', 'Thu hồi', 'Báo hỏng', 'Tiếp nhận bảo trì', 'Hoàn tất bảo trì', 'Ngừng sử dụng')),
  "TrangThaiTruoc"  varchar(20),
  "TrangThaiSau"    varchar(20)  not null,
  "NoiDung"         varchar(500) not null,
  "MaChungTu"       varchar(10)  not null,
  "MaNVLienQuan"    varchar(10)  references public."NHANVIEN" ("MaNV"),
  "NguoiThucHien"   varchar(10)  not null references public."NHANVIEN" ("MaNV"),
  "ThoiDiem"        timestamp    not null
);
comment on column public."LICHSUTAISAN"."MaChungTu" is 'Mã phiếu gốc: BG… (bàn giao), TH… (thu hồi), BH… (báo hỏng)';
comment on column public."LICHSUTAISAN"."MaNVLienQuan" is 'Nhân viên nhận / trả tài sản';

-- ---------------------------------------------------------------------
-- 15. THONGBAO
-- ---------------------------------------------------------------------
create table public."THONGBAO" (
  "MaTB"         varchar(10)  primary key check ("MaTB" ~ '^TB[0-9]{6}$'),
  "MaNV"         varchar(10)  not null references public."NHANVIEN" ("MaNV"),
  "NoiDung"      varchar(500) not null,
  "ThoiDiemGui"  timestamp    not null,
  "DaDoc"        boolean      not null default false
);

-- ---------------------------------------------------------------------
-- 16. LICHSUPHANQUYEN – mỗi lần đổi vai trò của tài khoản ghi 1 dòng
-- ---------------------------------------------------------------------
create table public."LICHSUPHANQUYEN" (
  "MaLSPQ"         varchar(10)  primary key check ("MaLSPQ" ~ '^PQ[0-9]{6}$'),
  "MaTK"           varchar(10)  not null references public."TAIKHOAN" ("MaTK"),
  "MaVTCu"         varchar(10)  not null references public."VAITRO" ("MaVT"),
  "MaVTMoi"        varchar(10)  not null references public."VAITRO" ("MaVT"),
  "NguoiThucHien"  varchar(10)  not null references public."NHANVIEN" ("MaNV"),
  "ThoiDiem"       timestamp    not null,
  check ("MaVTCu" <> "MaVTMoi")
);
comment on table public."LICHSUPHANQUYEN" is 'Lịch sử thay đổi vai trò của tài khoản (ai đổi, từ vai trò nào sang vai trò nào, lúc nào)';

-- Chỉ mục cho các cột hay lọc
create index on public."TAISAN" ("TrangThai");
create index on public."TAISAN" ("MaNVSuDung");
create index on public."YEUCAUMUON" ("MaTS");
create index on public."YEUCAUMUON" ("MaNV");
create index on public."YEUCAUTRA" ("MaTS");
create index on public."YEUCAUBAOHONG" ("MaTS");
create index on public."HINHANHMINHCHUNG" ("MaYCBH");
create index on public."KETQUABAOTRI" ("MaYCBH");
create index on public."LICHSUTAISAN" ("MaTS");
create index on public."THONGBAO" ("MaNV", "DaDoc");
create index on public."LICHSUPHANQUYEN" ("MaTK");

-- ---------------------------------------------------------------------
-- ĐĂNG NHẬP: kiểm tra mật khẩu, đếm số lần sai, khóa 5 phút sau 5 lần sai
-- ---------------------------------------------------------------------
create function public.dang_nhap(p_ten_dang_nhap text, p_mat_khau text)
returns json
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  tk public."TAIKHOAN";
  nv public."NHANVIEN";
  vt public."VAITRO";
  so_lan_sai int;
begin
  select * into tk from public."TAIKHOAN" where "TenDangNhap" = lower(trim(p_ten_dang_nhap));
  if not found then
    return json_build_object('ok', false, 'reason', 'wrong');
  end if;

  if tk."KhoaDen" is not null and tk."KhoaDen" > localtimestamp then
    return json_build_object('ok', false, 'reason', 'locked',
      'seconds', ceil(extract(epoch from tk."KhoaDen" - localtimestamp)));
  end if;

  if tk."MatKhau" <> crypt(p_mat_khau, tk."MatKhau") then
    so_lan_sai := tk."SoLanSai" + 1;
    if so_lan_sai >= 5 then
      update public."TAIKHOAN" set "SoLanSai" = 0, "KhoaDen" = localtimestamp + interval '5 minutes'
      where "MaTK" = tk."MaTK";
      return json_build_object('ok', false, 'reason', 'locked', 'seconds', 300);
    end if;
    update public."TAIKHOAN" set "SoLanSai" = so_lan_sai where "MaTK" = tk."MaTK";
    return json_build_object('ok', false, 'reason', 'wrong', 'remaining', 5 - so_lan_sai);
  end if;

  if tk."TrangThai" <> 'Hoạt động' then
    return json_build_object('ok', false, 'reason', 'disabled');
  end if;

  update public."TAIKHOAN" set "SoLanSai" = 0, "KhoaDen" = null where "MaTK" = tk."MaTK";
  select * into nv from public."NHANVIEN" where "MaNV" = tk."MaNV";
  select * into vt from public."VAITRO" where "MaVT" = tk."MaVT";
  return json_build_object('ok', true, 'MaTK', tk."MaTK", 'MaNV', nv."MaNV",
    'HoTen', nv."HoTen", 'TenVT', vt."TenVT");
end;
$$;

-- ---------------------------------------------------------------------
-- QUYỀN TRUY CẬP TỪ WEB (Row Level Security)
-- Bản đồ án: web đọc/ghi các bảng nghiệp vụ bằng khóa anon.
-- TAIKHOAN: web chỉ được đọc các cột không phải mật khẩu và chỉ sửa phân quyền.
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['NHANVIEN', 'VAITRO', 'QUYEN', 'VAITRO_QUYEN', 'TAISAN', 'YEUCAUMUON',
    'PHIEUBANGIAO', 'YEUCAUTRA', 'PHIEUTHUHOI', 'YEUCAUBAOHONG', 'HINHANHMINHCHUNG',
    'KETQUABAOTRI', 'LICHSUTAISAN', 'THONGBAO', 'LICHSUPHANQUYEN', 'TAIKHOAN']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "web_doc_ghi" on public.%I for all to anon, authenticated using (true) with check (true)', t);
    if t <> 'TAIKHOAN' then
      execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
    end if;
  end loop;
end $$;

revoke all on public."TAIKHOAN" from anon, authenticated;
grant select ("MaTK", "MaNV", "MaVT", "TenDangNhap", "TrangThai", "SoLanSai", "KhoaDen",
  "NguoiCapNhatPQ", "NgayCapNhatPQ") on public."TAIKHOAN" to anon, authenticated;
grant update ("MaVT", "TrangThai", "NguoiCapNhatPQ", "NgayCapNhatPQ") on public."TAIKHOAN" to anon, authenticated;

revoke all on function public.dang_nhap(text, text) from public;
grant execute on function public.dang_nhap(text, text) to anon, authenticated;
