// Điểm khởi chạy chính của ứng dụng HydroPipe VN
document.addEventListener("DOMContentLoaded", () => {
  if (window.HydroApp && typeof window.HydroApp.init === "function") {
    window.HydroApp.init();
  }
});