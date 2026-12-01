// ĐIỂM KHỞI ĐỘNG: gắn component <App /> vào thẻ <div id="root"> trong index.html
// và nạp CSS toàn cục (index.css). Thường không cần sửa file này.
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
