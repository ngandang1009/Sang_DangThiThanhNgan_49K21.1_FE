// MÀN HÌNH ĐĂNG NHẬP
// Gọi hàm login() trong data/store.ts → database kiểm tra mật khẩu (hàm dang_nhap).
// Sai 5 lần: database khóa tài khoản 5 phút (TAIKHOAN.KhoaDen) và màn hình hiện đồng hồ đếm ngược.
// Khung "Tài khoản mẫu" ở cuối trang: bấm vào để điền sẵn tên đăng nhập + mật khẩu.

import { useEffect, useState } from "react";
import logo from "../assets/nineplus-logo.png";
import { isDatabaseConnected, login } from "../data/store";
import type { AppRole } from "../data/types";
import { BieuTuong } from "../components/BieuTuong";

// Các trạng thái của màn hình đăng nhập (quyết định hiện thông báo nào):
//   default = bình thường, wrong = sai mật khẩu, locked = vừa bị khóa,
//   countdown = đang đếm ngược thời gian khóa, disabled = tài khoản bị vô hiệu hóa, system = lỗi kết nối
export type LoginStatus = "default" | "wrong" | "locked" | "countdown" | "disabled" | "system";

// Màn hình nhận 1 prop: onLogin – hàm được gọi khi đăng nhập thành công
// (KhungUngDung truyền vào hàm completeLogin trong state/useAppState.tsx).
export function DangNhap({
  onLogin,
}: {
  onLogin: (role: AppRole, fullName: string, employeeCode: string) => void;
}) {
  // STATE CỦA FORM: mỗi ô nhập có 1 biến giá trị (username, password) và 1 biến lỗi riêng.
  // showPassword: hiện/ẩn mật khẩu; wrongAttempts: số lần đã sai; lockSeconds: số giây còn bị khóa;
  // loading: đang chờ database trả lời (nút đăng nhập hiện "Đang kiểm tra…").
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [usernameError, setUsernameError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [status, setStatus] = useState<LoginStatus>("default");
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [lockSeconds, setLockSeconds] = useState(222);
  const [loading, setLoading] = useState(false);
  // locked = true khi tài khoản đang bị khóa → vô hiệu hóa các ô nhập và nút bấm
  const locked = status === "locked" || status === "countdown";

  useEffect(() => {
    // useEffect thứ nhất: chạy lại mỗi khi status đổi.
    // Khi vừa bị khóa (locked), đợi 2,5 giây rồi chuyển sang chế độ đếm ngược (countdown).
    // Hàm return () => clearTimeout(...) là "dọn dẹp": hủy hẹn giờ nếu status đổi trước khi hết 2,5 giây.
    if (status !== "locked") return;
    const timer = window.setTimeout(() => setStatus("countdown"), 2500);
    return () => window.clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    // useEffect thứ hai: khi đang đếm ngược, mỗi 1 giây (setInterval) giảm lockSeconds đi 1.
    // Hết giờ thì mở khóa: status về "default", xóa số lần sai.
    if (status !== "countdown") return;
    const timer = window.setInterval(() => {
      setLockSeconds((seconds) => {
        if (seconds <= 1) {
          window.clearInterval(timer);
          setStatus("default");
          setWrongAttempts(0);
          return 222;
        }
        return seconds - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  // Khi người dùng gõ lại, ẩn thông báo lỗi cũ (trừ khi đang bị khóa).
  const clearFeedback = () => {
    if (!locked) setStatus("default");
  };

  // XỬ LÝ KHI BẤM "ĐĂNG NHẬP" (hoặc nhấn Enter):
  //   1. event.preventDefault(): chặn trình duyệt tải lại trang (hành vi mặc định của form)
  //   2. Kiểm tra ô trống → báo lỗi ngay dưới ô
  //   3. Gọi login(...) trong data/store.ts → database (hàm dang_nhap) kiểm tra tài khoản
  //   4. Tùy kết quả: vào hệ thống / báo sai / báo khóa / báo vô hiệu hóa
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (locked || loading) return;
    const normalizedUsername = username.trim().toLowerCase();
    const nextUsernameError = normalizedUsername ? "" : "Vui lòng nhập tên đăng nhập.";
    const nextPasswordError = password ? "" : "Vui lòng nhập mật khẩu.";
    setUsernameError(nextUsernameError);
    setPasswordError(nextPasswordError);
    if (nextUsernameError || nextPasswordError) {
      setStatus("default");
      return;
    }

    setLoading(true);
    setStatus("default");
    // login(...) chạy BẤT ĐỒNG BỘ (phải chờ mạng): .then(...) chạy khi có kết quả,
    // .catch(...) đổi lỗi mạng thành kết quả "system".
    login(normalizedUsername, password)
      .catch(() => ({ ok: false as const, reason: "system" as const }))
      .then((result) => {
        setLoading(false);
        if (result.ok) {
          setWrongAttempts(0);
          onLogin(result.role, result.fullName, result.employeeCode);
          return;
        }
        if (result.reason === "disabled" || result.reason === "system") {
          setStatus(result.reason);
          return;
        }
        // Số lần sai và thời gian khóa do database quản lý (TAIKHOAN.SoLanSai, KhoaDen)
        if (result.reason === "locked") {
          setStatus("locked");
          setLockSeconds(result.seconds || 300);
          return;
        }
        if (result.remaining !== undefined) {
          setWrongAttempts(5 - result.remaining);
          setStatus("wrong");
          return;
        }
        const nextAttempts = wrongAttempts + 1;
        setWrongAttempts(nextAttempts);
        if (nextAttempts >= 5) {
          setStatus("locked");
          setLockSeconds(222);
        } else {
          setStatus("wrong");
        }
      });
  };

  // Đổi số giây còn lại thành dạng mm:ss (ví dụ 04:59) và tính giờ mở khóa (ví dụ 14:35).
  const countdown = `${String(Math.floor(lockSeconds / 60)).padStart(2, "0")}:${String(
    lockSeconds % 60,
  ).padStart(2, "0")}`;
  const unlockAt = new Date(Date.now() + lockSeconds * 1000).toTimeString().slice(0, 5);

  return (
    <main className="login-page">
      {/* KHUNG ĐĂNG NHẬP ở giữa màn hình */}
      <section className="login-form-panel">
        <div className="login-shell">
          {/* Logo + tên công ty phía trên form */}
          <div className="login-identity">
            <span>
              <img src={logo} alt="Nine Plus Solution" />
            </span>
            <h1>Nine Plus Solution</h1>
            <p>Hệ thống quản lý tài sản và thiết bị</p>
          </div>

          {/* FORM ĐĂNG NHẬP: onSubmit={submit} → bấm nút ĐĂNG NHẬP (type="submit") sẽ gọi hàm submit ở trên.
              noValidate: tắt kiểm tra mặc định của trình duyệt, tự kiểm tra bằng code. */}
          <form className="login-card" onSubmit={submit} noValidate>
            <div className="login-card-heading">
              <span>Chào mừng trở lại</span>
              <h2>ĐĂNG NHẬP</h2>
              <p>Sử dụng tài khoản được công ty cấp để đăng nhập.</p>
            </div>

            <div className="login-fields">
              {/* Ô TÊN ĐĂNG NHẬP. Có lỗi thì thêm lớp CSS "invalid" (viền đỏ).
                  value={username} + onChange={...setUsername} = ô nhập "có kiểm soát": giá trị luôn nằm trong state. */}
              <label className={usernameError ? "invalid" : ""}>
                <span>
                  Tên đăng nhập <i>*</i>
                </span>
                <div className="login-input">
                  <BieuTuong name="user" size={18} />
                  <input
                    value={username}
                    disabled={locked || loading}
                    onChange={(event) => {
                      setUsername(event.target.value);
                      setUsernameError("");
                      clearFeedback();
                    }}
                    placeholder="Nhập tên đăng nhập"
                    autoComplete="username"
                  />
                </div>
                {usernameError && <small>{usernameError}</small>}
              </label>

              {/* Ô MẬT KHẨU. type đổi giữa "password" (hiện dấu •••) và "text" (hiện chữ) theo showPassword.
                  Nút con mắt bên phải đảo giá trị showPassword. */}
              <label className={passwordError ? "invalid" : ""}>
                <span>
                  Mật khẩu <i>*</i>
                </span>
                <div className="login-input">
                  <BieuTuong name="lock" size={18} />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    disabled={locked || loading}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setPasswordError("");
                      clearFeedback();
                    }}
                    placeholder="Nhập mật khẩu"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    disabled={locked || loading}
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    <BieuTuong name="eye" size={17} />
                  </button>
                </div>
                {passwordError && <small>{passwordError}</small>}
              </label>
            </div>

            {/* CÁC THÔNG BÁO: mỗi khối chỉ hiện khi status bằng đúng giá trị tương ứng.
                Muốn sửa câu thông báo thì sửa chữ trong thẻ <span> của khối đó. */}
            {status === "wrong" && (
              <div className="login-alert error" role="alert">
                <BieuTuong name="info" size={18} />
                <span>
                  Tên đăng nhập hoặc mật khẩu không chính xác. Bạn còn {5 - wrongAttempts} lần thử.
                </span>
              </div>
            )}
            {status === "locked" && (
              <div className="login-alert warning" role="alert">
                <BieuTuong name="lock" size={18} />
                <span>
                  Tài khoản đã bị khóa tạm thời 5 phút do đăng nhập sai 5 lần liên tiếp. Vui lòng
                  thử lại sau {unlockAt}.
                </span>
              </div>
            )}
            {status === "countdown" && (
              <div className="login-alert warning" role="alert">
                <BieuTuong name="lock" size={18} />
                <span>Tài khoản đang bị tạm khóa. Vui lòng thử lại sau {countdown}.</span>
              </div>
            )}
            {status === "disabled" && (
              <div className="login-alert error" role="alert">
                <BieuTuong name="info" size={18} />
                <span>Tài khoản không khả dụng. Vui lòng liên hệ quản trị hệ thống.</span>
              </div>
            )}
            {status === "system" && (
              <div className="login-alert error" role="alert">
                <BieuTuong name="info" size={18} />
                <span>Không thể đăng nhập tại thời điểm hiện tại. Vui lòng thử lại sau.</span>
              </div>
            )}

            {/* NÚT ĐĂNG NHẬP: khi loading hiện vòng xoay + chữ "Đang kiểm tra…" */}
            <button className="login-submit" type="submit" disabled={locked || loading}>
              {loading && <span className="login-spinner" />}
              {loading ? "Đang kiểm tra…" : "ĐĂNG NHẬP"}
            </button>
          </form>
          {/* KHUNG TÀI KHOẢN MẪU (để demo): bấm 1 tài khoản sẽ điền sẵn tên đăng nhập và mật khẩu 123456.
              Muốn ẩn khung này khi nộp sản phẩm thật: xóa cả khối <div className="demo-accounts">…</div>. */}
          <div className="demo-accounts">
            <div className="demo-accounts-heading">
              <span>Tài khoản mẫu</span>
              <small>
                Mật khẩu chung: <b>123456</b>
              </small>
            </div>
            <div className="demo-account-grid">
              {[
                ["phamminhchau", "Quản lý tài sản"],
                ["nguyenvanan", "Nhân viên"],
                ["lequochuy", "Nhân viên bảo trì"],
                ["vothanhha", "Quản trị hệ thống"],
              ].map(([account, accountRole]) => (
                <button
                  type="button"
                  key={account}
                  disabled={locked || loading}
                  onClick={() => {
                    setUsername(account);
                    setPassword("123456");
                    setUsernameError("");
                    setPasswordError("");
                    setStatus("default");
                  }}
                >
                  <b>{account}</b>
                  <span>{accountRole}</span>
                </button>
              ))}
            </div>
          </div>
          {/* Dòng cuối: cho biết web đang kết nối database thật hay đang dùng dữ liệu mẫu */}
          <small className="login-copyright">
            {isDatabaseConnected
              ? "Đã kết nối cơ sở dữ liệu"
              : "Chưa kết nối cơ sở dữ liệu – đang dùng dữ liệu mẫu, thay đổi không được lưu"}
            <br />© 2026 Nine Plus Solution
          </small>
        </div>
      </section>
    </main>
  );
}
