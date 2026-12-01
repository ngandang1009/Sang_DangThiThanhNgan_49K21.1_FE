// "KÊNH CHIA SẺ" TRẠNG THÁI CHO MỌI MÀN HÌNH (React Context)
//
// App.tsx đặt kết quả của useAppState() vào <AppContext.Provider value={...}>.
// Bất kỳ component nào bên trong đều lấy dữ liệu bằng:
//     const { assets, setPage, showToast } = useApp();
// nhờ vậy không phải truyền props qua nhiều tầng.

import { createContext, useContext } from "react";
import type { AppState } from "./useAppState";

export const AppContext = createContext<AppState | null>(null);

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp() phải được dùng bên trong <AppContext.Provider>");
  return value;
}
