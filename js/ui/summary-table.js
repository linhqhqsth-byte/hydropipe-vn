// Tổng hợp các tuyến ống đã lưu, cộng dồn chiều dài, xuất .CSV & in
window.HydroSummary = (function () {
  function render(lines, tbodyEl, breakdownEl) {
    if (!tbodyEl) return;

    if (!lines || lines.length === 0) {
      tbodyEl.innerHTML = `
        <tr>
          <td colspan="8" class="empty-row">
            Chưa có tuyến ống nào được thêm vào bảng tổng hợp. Hãy tính toán ở các tab trước và bấm <strong>"Lưu tuyến vào bảng tổng hợp"</strong>.
          </td>
        </tr>
      `;
      if (breakdownEl) breakdownEl.innerHTML = "";
      return;
    }

    tbodyEl.innerHTML = lines
      .map(
        (item, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td>${escapeHtml(item.system)}</td>
          <td><strong>${escapeHtml(item.name)}</strong></td>
          <td>${escapeHtml(item.material || "-")}</td>
          <td><strong>${escapeHtml(item.pipeSize)}</strong></td>
          <td>${Number(item.length_m || 0).toFixed(1)}</td>
          <td>${escapeHtml(item.keyMetric)}</td>
          <td><span class="badge ${item.isOk ? "badge-ok" : "badge-warn"}">${item.isOk ? "Đạt" : "Kiểm tra"}</span></td>
        </tr>
      `
      )
      .join("");

    // Cộng dồn chiều dài theo vật liệu + cỡ ống
    if (breakdownEl) {
      const map = new Map();
      for (const item of lines) {
        const key = `${item.system} | ${item.material || "-"} | ${item.pipeSize}`;
        const prev = map.get(key) || { length: 0, count: 0 };
        prev.length += Number(item.length_m || 0);
        prev.count += 1;
        map.set(key, prev);
      }

      const cards = Array.from(map.entries())
        .map(
          ([key, val]) => `
          <div class="stat-pill">
            <span>${escapeHtml(key)}</span>
            <strong>${val.length.toFixed(1)} m (${val.count} tuyến)</strong>
          </div>
        `
        )
        .join("");

      breakdownEl.innerHTML = `<div class="breakdown-grid">${cards}</div>`;
    }
  }

  function exportCSV(lines) {
    if (!lines || lines.length === 0) {
      alert("Chưa có dữ liệu tuyến ống để xuất file CSV.");
      return;
    }

    const headers = [
      "STT",
      "He_thong",
      "Ten_tuyen",
      "Vat_lieu",
      "Duong_kinh_chon",
      "Chieu_dai_m",
      "Thong_so_tinh",
      "Trang_thai"
    ];

    const rows = lines.map((item, idx) => [
      idx + 1,
      item.system,
      item.name,
      item.material || "",
      item.pipeSize,
      Number(item.length_m || 0).toFixed(1),
      item.keyMetric,
      item.isOk ? "Dat" : "Kiem tra"
    ]);

    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tong-hop-duong-ong-cap-thoat-nuoc.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  return { render, exportCSV };
})();