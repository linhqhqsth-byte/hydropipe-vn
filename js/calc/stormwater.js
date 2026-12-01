// Tính lưu lượng & chọn đường kính ống thoát nước mưa mái/sân (TCVN 4474:1987, TCVN 7957:2023)
window.HydroCalcStorm = (function () {
  function calculate(input) {
    const data = window.HydroData;
    const areaM2 = Math.max(0, Number(input.area_m2 || 0));
    const psi = Math.min(1, Math.max(0.1, Number(input.psi || 0.9)));
    const q5 = Math.max(10, Number(input.q5_ls_ha || 180));

    // Q_m (L/s) = (F_m2 * psi * q5_Ls_ha) / 10000 (vì 1 ha = 10,000 m2)
    const qStorm_ls = (areaM2 * psi * q5) / 10000;

    // Khả năng thoát tham khảo của ống đứng theo đường kính (L/s)
    const downspoutCapacityTable = {
      75: 3.5,
      90: 6.0,
      110: 10.5,
      125: 15.0,
      160: 28.0
    };

    const dsPipe =
      data.drainagePipes.find((p) => Number(p.d_mm) === Number(input.downspout_d_mm)) ||
      data.drainagePipes.find((p) => p.d_mm === 90);
    const dsCount = Math.max(1, Number(input.downspout_count || 1));
    const capPerDs = downspoutCapacityTable[dsPipe.d_mm] || 6.0;
    const totalDsCapacity_ls = capPerDs * dsCount;

    // Đề xuất số ống đứng tối thiểu với cỡ ống đứng đang chọn
    const minDownspoutsNeeded = qStorm_ls > 0 ? Math.max(1, Math.ceil(qStorm_ls / capPerDs)) : 1;

    // Tính & chọn ống ngang thu gom nước mưa theo Manning (độ đầy <= 0.75 cho ống thoát mưa)
    const collectorSlope = Math.max(0.003, Number(input.collector_slope || 0.015));
    const n = Number(input.n_manning || 0.009);
    const q_m3s = qStorm_ls / 1000;

    let recommendedCollector = data.drainagePipes[data.drainagePipes.length - 1];
    for (const p of data.drainagePipes) {
      if (p.d_mm < 75) continue;
      const res = window.HydroCalcWaste.solveHydraulics(q_m3s, p.d_m, collectorSlope, n);
      if (res.h_over_D <= 0.75) {
        recommendedCollector = p;
        break;
      }
    }

    const selectedCollector =
      data.drainagePipes.find((p) => Number(p.d_mm) === Number(input.collector_d_mm)) ||
      recommendedCollector;
    const collectorHyd = window.HydroCalcWaste.solveHydraulics(
      q_m3s,
      selectedCollector.d_m,
      collectorSlope,
      n
    );

    const warnings = [];
    if (qStorm_ls > totalDsCapacity_ls) {
      warnings.push(
        `Lưu lượng mưa ${qStorm_ls.toFixed(2)} L/s vượt khả năng ${dsCount} ống ${dsPipe.label} (${totalDsCapacity_ls.toFixed(2)} L/s) — cần tối thiểu ${minDownspoutsNeeded} ống.`
      );
    }
    if (collectorHyd.h_over_D > 0.75) {
      warnings.push(
        `Ống ngang ${selectedCollector.label} có độ đầy h/D = ${collectorHyd.h_over_D.toFixed(2)} (> 0.75) — nên chọn ${recommendedCollector.label}.`
      );
    }

    return {
      qStorm_ls: Number(qStorm_ls.toFixed(2)),
      dsPipe,
      dsCount,
      capPerDs,
      totalDsCapacity_ls: Number(totalDsCapacity_ls.toFixed(2)),
      minDownspoutsNeeded,
      selectedCollector,
      recommendedCollector,
      collectorFill: collectorHyd.h_over_D,
      collectorVelocity: collectorHyd.velocity,
      isOk: warnings.length === 0,
      warnings
    };
  }

  return { calculate };
})();