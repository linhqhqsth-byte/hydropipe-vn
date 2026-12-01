// Vẽ mặt cắt ngang ống thoát nước & mực nước thực tế (SVG)
window.HydroSVG = (function () {
  function renderPipeCrossSection(containerEl, hOverD, pipeLabel) {
    if (!containerEl) return;
    const ratio = Math.max(0, Math.min(1, Number(hOverD || 0)));

    const size = 180;
    const cx = size / 2;
    const cy = size / 2;
    const rOuter = 66;
    const rInner = 58;

    // Tính tọa độ đường mực nước từ tâm
    // yTop = cy - rInner, yBot = cy + rInner; mực nước dâng từ đáy lên: yWater = yBot - ratio * (2 * rInner)
    const yWater = cy + rInner - ratio * (2 * rInner);
    const dy = yWater - cy;

    let waterSvg = "";
    if (ratio > 0.005 && ratio < 0.995) {
      const dx = Math.sqrt(Math.max(0, rInner * rInner - dy * dy));
      const xLeft = cx - dx;
      const xRight = cx + dx;
      const largeArc = ratio > 0.5 ? 1 : 0;

      // Cung dưới của đường tròn từ (xRight, yWater) qua đáy đến (xLeft, yWater)
      const pathData = [
        `M ${xLeft.toFixed(1)} ${yWater.toFixed(1)}`,
        `L ${xRight.toFixed(1)} ${yWater.toFixed(1)}`,
        `A ${rInner} ${rInner} 0 ${largeArc} 1 ${xLeft.toFixed(1)} ${yWater.toFixed(1)}`,
        "Z"
      ].join(" ");

      waterSvg = `<path d="${pathData}" fill="#0284c7" fill-opacity="0.45" stroke="#0369a1" stroke-width="1.5" />`;
    } else if (ratio >= 0.995) {
      waterSvg = `<circle cx="${cx}" cy="${cy}" r="${rInner}" fill="#0284c7" fill-opacity="0.55" />`;
    }

    containerEl.innerHTML = `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Mặt cắt ngang ống ${pipeLabel}">
        <circle cx="${cx}" cy="${cy}" r="${rOuter}" fill="#f1f5f9" stroke="#334155" stroke-width="3" />
        <circle cx="${cx}" cy="${cy}" r="${rInner}" fill="#ffffff" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3" />
        ${waterSvg}
        <line x1="${cx - rOuter - 8}" y1="${cy}" x2="${cx + rOuter + 8}" y2="${cy}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="2 3" />
        <text x="${cx}" y="18" text-anchor="middle" font-size="12" font-weight="600" fill="#1e293b">
          ${pipeLabel || "Ống"} | h/D = ${ratio.toFixed(2)}
        </text>
      </svg>
    `;
  }

  return { renderPipeCrossSection };
})();