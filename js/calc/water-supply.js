// Tính lưu lượng & chọn/kiểm tra đường kính ống cấp nước (TCVN 4513:1988)
window.HydroCalcWater = (function () {
  function calcTotalN(counts, manualN) {
    if (manualN !== null && manualN !== undefined && !Number.isNaN(Number(manualN)) && Number(manualN) > 0) {
      return Number(manualN);
    }
    const list = window.HydroData.fixtures;
    let total = 0;
    for (const item of list) {
      const qty = Math.max(0, Number((counts && counts[item.id]) || 0));
      total += qty * item.n_supply;
    }
    return Number(total.toFixed(2));
  }

  function calculate(input) {
    const data = window.HydroData;
    const totalN = calcTotalN(input.counts, input.manualN);
    const alpha = Math.max(0.1, Number(input.alpha || 1.8));
    const lengthM = Math.max(0.1, Number(input.length_m || 1));
    const material = data.waterSupplyPipes[input.material] ? input.material : "PPR";
    const pipes = data.waterSupplyPipes[material];

    // Lưu lượng tính toán q (L/s) theo TCVN 4513:1988: q = 0.2 * alpha * sqrt(N)
    const q_ls = totalN > 0 ? 0.2 * alpha * Math.sqrt(totalN) : 0;
    const q_m3s = q_ls / 1000;

    // Dải vận tốc kinh tế v_kt (m/s): ống nhánh 0.7 - 1.2 m/s, ống chính/đứng 1.0 - 1.5 m/s
    const isRiser = input.lineType === "riser";
    const vEconMin = isRiser ? 1.0 : 0.7;
    const vEconMax = isRiser ? 1.5 : 1.2;
    const vEconMid = (vEconMin + vEconMax) / 2;
    const vMaxLimit = 2.5;

    // Đường kính lý thuyết D_lt (mm) ứng với vận tốc kinh tế trung bình
    const dTheory_m = q_m3s > 0 ? Math.sqrt((4 * q_m3s) / (Math.PI * vEconMid)) : 0.015;
    const dTheory_mm = dTheory_m * 1000;

    // Đề xuất cỡ ống thương mại nhỏ nhất có vận tốc <= vEconMax (hoặc <= vMaxLimit)
    let recommendedPipe = pipes[pipes.length - 1];
    for (const p of pipes) {
      const area = (Math.PI * p.d_in_m * p.d_in_m) / 4;
      const v = q_m3s / area;
      if (v <= vEconMax) {
        recommendedPipe = p;
        break;
      }
    }

    // Cỡ ống đang chọn để kiểm tra
    const selectedPipe =
      pipes.find((p) => Number(p.d_mm) === Number(input.selected_d_mm)) || recommendedPipe;

    const areaSel = (Math.PI * selectedPipe.d_in_m * selectedPipe.d_in_m) / 4;
    const vActual = q_m3s / areaSel;

    // Tổn thất áp lực ma sát sơ bộ theo công thức Hazen-Williams (C ~ 140 cho ống nhựa)
    const C = 140;
    const i_hf = q_m3s > 0
      ? 10.67 * Math.pow(q_m3s, 1.852) / (Math.pow(C, 1.852) * Math.pow(selectedPipe.d_in_m, 4.87))
      : 0;
    const hf_m = i_hf * lengthM;

    const warnings = [];
    if (vActual > vMaxLimit) {
      warnings.push(`Vận tốc ${vActual.toFixed(2)} m/s vượt giới hạn tối đa ${vMaxLimit} m/s (dễ ồn, thủy kích).`);
    } else if (vActual > vEconMax) {
      warnings.push(`Vận tốc ${vActual.toFixed(2)} m/s cao hơn dải kinh tế (${vEconMin}–${vEconMax} m/s).`);
    } else if (q_ls > 0 && vActual < 0.4) {
      warnings.push(`Vận tốc ${vActual.toFixed(2)} m/s khá nhỏ so với dải kinh tế (${vEconMin}–${vEconMax} m/s).`);
    }

    return {
      totalN,
      q_ls: Number(q_ls.toFixed(3)),
      dTheory_mm: Number(dTheory_mm.toFixed(1)),
      recommendedPipe,
      selectedPipe,
      vActual: Number(vActual.toFixed(2)),
      vEconMin,
      vEconMax,
      hf_m: Number(hf_m.toFixed(3)),
      isOk: warnings.length === 0,
      warnings
    };
  }

  return { calcTotalN, calculate };
})();