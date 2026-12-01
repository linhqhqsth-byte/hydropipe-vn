// Tính lưu lượng & thủy lực đường kính ống thoát nước thải (TCVN 4474:1987, TCVN 7957:2023)
window.HydroCalcWaste = (function () {
  function calcWasteFlow(counts, alphaVal, manualQ_ls) {
    if (manualQ_ls !== null && manualQ_ls !== undefined && !Number.isNaN(Number(manualQ_ls)) && Number(manualQ_ls) > 0) {
      return {
        totalN: 0,
        q0_max: 0,
        q_ls: Number(Number(manualQ_ls).toFixed(3)),
        hasWC: false
      };
    }

    const list = window.HydroData.fixtures;
    const alpha = Math.max(0.1, Number(alphaVal || 1.8));
    let totalN = 0;
    let q0_max = 0;
    let hasWC = false;

    for (const item of list) {
      const qty = Math.max(0, Number((counts && counts[item.id]) || 0));
      if (qty > 0) {
        totalN += qty * item.n_waste;
        if (item.q0_waste > q0_max) q0_max = item.q0_waste;
        if (item.isWC) hasWC = true;
      }
    }

    // q_th = 0.2 * alpha * sqrt(N) + q0_max (L/s)
    const q_ls = totalN > 0 ? 0.2 * alpha * Math.sqrt(totalN) + q0_max : 0;

    return {
      totalN: Number(totalN.toFixed(2)),
      q0_max: Number(q0_max.toFixed(2)),
      q_ls: Number(q_ls.toFixed(3)),
      hasWC
    };
  }

  // Giải độ đầy h/D trong ống tròn theo công thức Manning: Q = (1/n) * A * R^(2/3) * i^(1/2)
  // theta là góc ở tâm (rad) ứng với phần nước: h/D = (1 - cos(theta/2)) / 2
  function solveHydraulics(q_m3s, d_m, slope, n) {
    const s = Math.max(0.0005, Number(slope || 0.01));
    const rough = Math.max(0.008, Number(n || 0.009));

    if (q_m3s <= 0) {
      return { h_over_D: 0, velocity: 0, q_full_ls: 0 };
    }

    const areaFull = (Math.PI * d_m * d_m) / 4;
    const rFull = d_m / 4;
    const vFull = (1 / rough) * Math.pow(rFull, 2 / 3) * Math.sqrt(s);
    const qFull_m3s = areaFull * vFull;

    // Tìm nghiệm theta trong [0.01, 2*PI] bằng chia đôi
    let lo = 0.01;
    let hi = Math.PI * 2;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      const area = (d_m * d_m / 8) * (mid - Math.sin(mid));
      const perim = (d_m / 2) * mid;
      const rh = perim > 0 ? area / perim : 0;
      const qCalc = (1 / rough) * area * Math.pow(rh, 2 / 3) * Math.sqrt(s);
      if (qCalc < q_m3s) lo = mid;
      else hi = mid;
    }

    const theta = (lo + hi) / 2;
    const h_over_D = (1 - Math.cos(theta / 2)) / 2;
    const areaActual = (d_m * d_m / 8) * (theta - Math.sin(theta));
    const velocity = areaActual > 0 ? q_m3s / areaActual : 0;

    return {
      h_over_D: Math.min(1, Number(h_over_D.toFixed(2))),
      velocity: Number(velocity.toFixed(2)),
      q_full_ls: Number((qFull_m3s * 1000).toFixed(2))
    };
  }

  function calculate(input) {
    const data = window.HydroData;
    const flow = calcWasteFlow(input.counts, input.alpha, input.manualQ_ls);
    const q_m3s = flow.q_ls / 1000;
    const slope = Math.max(0.002, Number(input.slope || 0.02));
    const n = Number(input.n_manning || 0.009);
    const isHorizontal = input.lineType !== "stack";

    const maxFillAllowed = isHorizontal ? 0.55 : 0.60;
    const vMinClean = 0.70; // m/s cho ống nhựa trơn
    const iMinRecommended = slope < 0.01 ? 0.01 : slope;

    const pipes = data.drainagePipes;
    const selectedPipe = pipes.find((p) => Number(p.d_mm) === Number(input.d_mm)) || pipes[5]; // mặc định Ø110
    const hyd = solveHydraulics(q_m3s, selectedPipe.d_m, slope, n);

    // Đề xuất đường kính ống nhỏ nhất đạt yêu cầu
    let recommendedPipe = pipes[pipes.length - 1];
    for (const p of pipes) {
      if (flow.hasWC && isHorizontal && p.d_mm < 110) continue;
      const hTest = solveHydraulics(q_m3s, p.d_m, iMinRecommended, n);
      if (hTest.h_over_D <= maxFillAllowed && (flow.q_ls === 0 || hTest.velocity >= vMinClean)) {
        recommendedPipe = p;
        break;
      }
    }

    const warnings = [];
    if (flow.hasWC && isHorizontal && selectedPipe.d_mm < 110) {
      warnings.push("Tuyến có xí bệt thường chọn đường kính tối thiểu Ø110 mm để tránh tắc nghẽn.");
    }
    if (isHorizontal && hyd.h_over_D > maxFillAllowed) {
      warnings.push(`Độ đầy h/D = ${hyd.h_over_D.toFixed(2)} vượt giới hạn cho phép (~${maxFillAllowed.toFixed(2)}).`);
    }
    if (isHorizontal && flow.q_ls > 0 && hyd.velocity < vMinClean) {
      warnings.push(`Vận tốc ${hyd.velocity.toFixed(2)} m/s nhỏ hơn mức tự làm sạch ${vMinClean.toFixed(2)} m/s — nên tăng độ dốc hoặc thu nhỏ cỡ ống nếu độ đầy cho phép.`);
    }
    if (isHorizontal && slope < 0.01) {
      warnings.push(`Độ dốc ${(slope * 100).toFixed(1)}% khá nhỏ cho tuyến thoát thải nhánh/chính trong nhà.`);
    }

    return {
      totalN: flow.totalN,
      q_ls: flow.q_ls,
      hasWC: flow.hasWC,
      selectedPipe,
      recommendedPipe,
      h_over_D: hyd.h_over_D,
      velocity: hyd.velocity,
      q_full_ls: hyd.q_full_ls,
      maxFillAllowed,
      vMinClean,
      isOk: warnings.length === 0,
      warnings
    };
  }

  return { calcWasteFlow, solveHydraulics, calculate };
})();