// Điều phối giao diện, tính toán trực tiếp & lưu trạng thái trên trình duyệt
window.HydroApp = (function () {
  const STORAGE_KEY = "hydropipe_vn_state_v1";

  let state = {
    activeTab: "water",
    water: {
      lineName: "Trục đứng cấp nước chính",
      lineType: "riser",
      material: "PPR",
      alpha: 1.8,
      length_m: 14,
      manualN: "",
      selected_d_mm: 32,
      counts: { wc: 3, lavabo: 3, shower: 3, sink: 1, washer: 1, floor_drain: 3 }
    },
    waste: {
      lineName: "Tuyến thoát thải chính ra bể tự hoại",
      lineType: "horizontal",
      material: "PVC-U",
      alpha: 1.8,
      n_manning: 0.009,
      d_mm: 110,
      slope: 0.02,
      length_m: 12,
      manualQ_ls: "",
      counts: { wc: 3, lavabo: 3, shower: 3, sink: 1, washer: 1, floor_drain: 3 }
    },
    storm: {
      lineName: "Thoát nước mưa mái nhà dân dụng",
      area_m2: 85,
      psi: 0.9,
      q5_ls_ha: 180,
      downspout_d_mm: 90,
      downspout_count: 2,
      collector_d_mm: 110,
      collector_slope: 0.015,
      collector_length_m: 15,
      n_manning: 0.009
    },
    lines: []
  };

  let latestCalc = { water: null, waste: null, storm: null };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state = {
          ...state,
          ...parsed,
          water: { ...state.water, ...(parsed.water || {}), counts: { ...state.water.counts, ...((parsed.water && parsed.water.counts) || {}) } },
          waste: { ...state.waste, ...(parsed.waste || {}), counts: { ...state.waste.counts, ...((parsed.waste && parsed.waste.counts) || {}) } },
          storm: { ...state.storm, ...(parsed.storm || {}) },
          lines: Array.isArray(parsed.lines) ? parsed.lines : []
        };
      }
    } catch (_) {}
  }

  function renderFixtureInputs(containerId, countsObj, mode) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = window.HydroData.fixtures
      .map((f) => {
        const weight = mode === "supply" ? f.n_supply : f.n_waste;
        const val = countsObj[f.id] ?? 0;
        return `
          <div class="fixture-item">
            <label for="${mode}_${f.id}">
              <span>${f.name}</span>
              <small>N = ${weight}</small>
            </label>
            <input type="number" min="0" step="1" id="${mode}_${f.id}" data-fixture="${f.id}" value="${val}" />
          </div>
        `;
      })
      .join("");
  }

  function populateSelects() {
    const matSel = document.getElementById("w_material");
    if (matSel) {
      matSel.innerHTML = Object.keys(window.HydroData.waterSupplyPipes)
        .map((m) => `<option value="${m}" ${state.water.material === m ? "selected" : ""}>${m}</option>`)
        .join("");
    }

    syncWaterPipeSelect();

    const wastePipeSel = document.getElementById("ww_d_mm");
    if (wastePipeSel) {
      wastePipeSel.innerHTML = window.HydroData.drainagePipes
        .map((p) => `<option value="${p.d_mm}" ${Number(state.waste.d_mm) === p.d_mm ? "selected" : ""}>${p.label}</option>`)
        .join("");
    }

    const roughSel = document.getElementById("ww_n_manning");
    if (roughSel) {
      roughSel.innerHTML = window.HydroData.roughness
        .map((r) => `<option value="${r.value}" ${Number(state.waste.n_manning) === r.value ? "selected" : ""}>${r.label}</option>`)
        .join("");
    }

    const rainPresetSel = document.getElementById("st_q5_preset");
    if (rainPresetSel) {
      rainPresetSel.innerHTML = window.HydroData.rainIntensity
        .map((item) => {
          const isCustom = item.value === null;
          const match = !isCustom && Number(state.storm.q5_ls_ha) === item.value;
          return `<option value="${isCustom ? "custom" : item.value}" ${match ? "selected" : ""}>${item.label}</option>`;
        })
        .join("");
    }

    const dsPipeSel = document.getElementById("st_ds_d_mm");
    if (dsPipeSel) {
      dsPipeSel.innerHTML = window.HydroData.drainagePipes
        .filter((p) => p.d_mm >= 75)
        .map((p) => `<option value="${p.d_mm}" ${Number(state.storm.downspout_d_mm) === p.d_mm ? "selected" : ""}>${p.label}</option>`)
        .join("");
    }

    const colPipeSel = document.getElementById("st_col_d_mm");
    if (colPipeSel) {
      colPipeSel.innerHTML = window.HydroData.drainagePipes
        .filter((p) => p.d_mm >= 75)
        .map((p) => `<option value="${p.d_mm}" ${Number(state.storm.collector_d_mm) === p.d_mm ? "selected" : ""}>${p.label}</option>`)
        .join("");
    }
  }

  function syncWaterPipeSelect() {
    const sel = document.getElementById("w_selected_d_mm");
    if (!sel) return;
    const list = window.HydroData.waterSupplyPipes[state.water.material] || window.HydroData.waterSupplyPipes.PPR;
    const exists = list.some((p) => Number(p.d_mm) === Number(state.water.selected_d_mm));
    if (!exists && list.length > 0) {
      state.water.selected_d_mm = list[1] ? list[1].d_mm : list[0].d_mm;
    }
    sel.innerHTML = list
      .map(
        (p) =>
          `<option value="${p.d_mm}" ${Number(state.water.selected_d_mm) === p.d_mm ? "selected" : ""}>${p.label} (Ø trong ${Math.round(p.d_in_m * 1000)} mm)</option>`
      )
      .join("");
  }

  function syncInputsFromState() {
    setVal("w_lineName", state.water.lineName);
    setVal("w_lineType", state.water.lineType);
    setVal("w_material", state.water.material);
    setVal("w_alpha", state.water.alpha);
    setVal("w_length_m", state.water.length_m);
    setVal("w_manualN", state.water.manualN);
    syncWaterPipeSelect();
    setVal("w_selected_d_mm", state.water.selected_d_mm);
    renderFixtureInputs("w_fixtures", state.water.counts, "supply");

    setVal("ww_lineName", state.waste.lineName);
    setVal("ww_lineType", state.waste.lineType);
    setVal("ww_alpha", state.waste.alpha);
    setVal("ww_n_manning", state.waste.n_manning);
    setVal("ww_d_mm", state.waste.d_mm);
    setVal("ww_slope", state.waste.slope);
    setVal("ww_length_m", state.waste.length_m);
    setVal("ww_manualQ_ls", state.waste.manualQ_ls);
    renderFixtureInputs("ww_fixtures", state.waste.counts, "waste");

    setVal("st_lineName", state.storm.lineName);
    setVal("st_area_m2", state.storm.area_m2);
    setVal("st_psi", state.storm.psi);
    setVal("st_q5_ls_ha", state.storm.q5_ls_ha);
    setVal("st_ds_d_mm", state.storm.downspout_d_mm);
    setVal("st_ds_count", state.storm.downspout_count);
    setVal("st_col_d_mm", state.storm.collector_d_mm);
    setVal("st_col_slope", state.storm.collector_slope);
    setVal("st_col_length_m", state.storm.collector_length_m);
  }

  function readStateFromInputs() {
    state.water.lineName = getStr("w_lineName", "Tuyến ống cấp nước");
    state.water.lineType = getStr("w_lineType", "riser");
    state.water.material = getStr("w_material", "PPR");
    state.water.alpha = getNum("w_alpha", 1.8);
    state.water.length_m = getNum("w_length_m", 10);
    const wManN = document.getElementById("w_manualN")?.value;
    state.water.manualN = wManN === "" ? "" : getNum("w_manualN", "");
    state.water.selected_d_mm = getNum("w_selected_d_mm", 25);
    readFixtures("w_fixtures", state.water.counts);

    state.waste.lineName = getStr("ww_lineName", "Tuyến ống thoát thải");
    state.waste.lineType = getStr("ww_lineType", "horizontal");
    state.waste.alpha = getNum("ww_alpha", 1.8);
    state.waste.n_manning = getNum("ww_n_manning", 0.009);
    state.waste.d_mm = getNum("ww_d_mm", 110);
    state.waste.slope = getNum("ww_slope", 0.02);
    state.waste.length_m = getNum("ww_length_m", 10);
    const wwManQ = document.getElementById("ww_manualQ_ls")?.value;
    state.waste.manualQ_ls = wwManQ === "" ? "" : getNum("ww_manualQ_ls", "");
    readFixtures("ww_fixtures", state.waste.counts);

    state.storm.lineName = getStr("st_lineName", "Tuyến thoát nước mưa");
    state.storm.area_m2 = getNum("st_area_m2", 80);
    state.storm.psi = getNum("st_psi", 0.9);
    state.storm.q5_ls_ha = getNum("st_q5_ls_ha", 180);
    state.storm.downspout_d_mm = getNum("st_ds_d_mm", 90);
    state.storm.downspout_count = getNum("st_ds_count", 2);
    state.storm.collector_d_mm = getNum("st_col_d_mm", 110);
    state.storm.collector_slope = getNum("st_col_slope", 0.015);
    state.storm.collector_length_m = getNum("st_col_length_m", 15);
  }

  function recalculateAll() {
    readStateFromInputs();

    const wRes = window.HydroCalcWater.calculate({
      ...state.water,
      manualN: state.water.manualN === "" ? null : Number(state.water.manualN)
    });
    latestCalc.water = wRes;
    renderWaterResult(wRes);

    const wwRes = window.HydroCalcWaste.calculate({
      ...state.waste,
      manualQ_ls: state.waste.manualQ_ls === "" ? null : Number(state.waste.manualQ_ls)
    });
    latestCalc.waste = wwRes;
    renderWasteResult(wwRes);

    const stRes = window.HydroCalcStorm.calculate(state.storm);
    latestCalc.storm = stRes;
    renderStormResult(stRes);

    window.HydroSummary.render(
      state.lines,
      document.getElementById("summary_tbody"),
      document.getElementById("summary_breakdown")
    );
    saveState();
  }

  function renderWaterResult(res) {
    const box = document.getElementById("w_result");
    if (!box) return;
    box.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi"><small>Tổng đương lượng N</small><strong>${res.totalN}</strong></div>
        <div class="kpi"><small>Lưu lượng q (TCVN 4513)</small><strong>${res.q_ls} L/s</strong></div>
        <div class="kpi"><small>Đường kính lý thuyết D_lt</small><strong>${res.dTheory_mm} mm</strong></div>
        <div class="kpi highlight"><small>Đề xuất cỡ ống</small><strong>${res.recommendedPipe.label}</strong></div>
        <div class="kpi"><small>Vận tốc thực tế (ống chọn)</small><strong>${res.vActual} m/s</strong></div>
        <div class="kpi"><small>Tổn thất ma sát sơ bộ</small><strong>${res.hf_m} m</strong></div>
      </div>
      <p class="hint">Dải vận tốc kinh tế tham khảo: <strong>${res.vEconMin} – ${res.vEconMax} m/s</strong> | Ống đang kiểm tra: <strong>${res.selectedPipe.label}</strong>.</p>
      ${renderStatusBox(res.isOk, res.warnings, "Ống cấp nước đạt dải vận tốc kinh tế và giới hạn cho phép.")}
    `;
  }

  function renderWasteResult(res) {
    const box = document.getElementById("ww_result");
    if (!box) return;
    box.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi"><small>Tổng đương lượng N</small><strong>${res.totalN}</strong></div>
        <div class="kpi"><small>Lưu lượng thoát q_th</small><strong>${res.q_ls} L/s</strong></div>
        <div class="kpi"><small>Độ đầy h/D</small><strong>${res.h_over_D.toFixed(2)}</strong></div>
        <div class="kpi"><small>Vận tốc dòng chảy v</small><strong>${res.velocity} m/s</strong></div>
        <div class="kpi highlight"><small>Đề xuất cỡ ống</small><strong>${res.recommendedPipe.label}</strong></div>
        <div class="kpi"><small>Lưu lượng đầy ống Q_đầy</small><strong>${res.q_full_ls} L/s</strong></div>
      </div>
      <p class="hint">Ngưỡng kiểm tra: h/D ≤ <strong>${res.maxFillAllowed.toFixed(2)}</strong>, vận tốc tự làm sạch ≥ <strong>${res.vMinClean.toFixed(2)} m/s</strong>${res.hasWC ? " (có xí bệt)" : ""}.</p>
      ${renderStatusBox(res.isOk, res.warnings, "Đường kính & độ dốc thoát nước thải đạt điều kiện độ đầy và vận tốc.")}
    `;

    window.HydroSVG.renderPipeCrossSection(
      document.getElementById("ww_svg_box"),
      res.h_over_D,
      res.selectedPipe.label
    );
  }

  function renderStormResult(res) {
    const box = document.getElementById("st_result");
    if (!box) return;
    box.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi"><small>Lưu lượng mưa Q_m</small><strong>${res.qStorm_ls} L/s</strong></div>
        <div class="kpi"><small>Khả năng thoát ống đứng</small><strong>${res.totalDsCapacity_ls} L/s</strong></div>
        <div class="kpi highlight"><small>Số ống đứng tối thiểu</small><strong>${res.minDownspoutsNeeded} ống ${res.dsPipe.label}</strong></div>
        <div class="kpi highlight"><small>Đề xuất ống ngang</small><strong>${res.recommendedCollector.label}</strong></div>
        <div class="kpi"><small>Độ đầy ống ngang h/D</small><strong>${res.collectorFill.toFixed(2)}</strong></div>
        <div class="kpi"><small>Vận tốc ống ngang</small><strong>${res.collectorVelocity} m/s</strong></div>
      </div>
      ${renderStatusBox(res.isOk, res.warnings, "Hệ thống ống đứng và ống ngang thoát nước mưa đáp ứng lưu lượng tính toán.")}
    `;
  }

  function renderStatusBox(isOk, warnings, okText) {
    if (isOk) {
      return `<div class="status-box status-ok"><strong>Đạt:</strong> ${okText}</div>`;
    }
    return `
      <div class="status-box status-warn">
        <strong>Cần xem lại:</strong>
        <ul>${warnings.map((w) => `<li>${w}</li>`).join("")}</ul>
      </div>
    `;
  }

  function addLineToSummary(type) {
    readStateFromInputs();
    recalculateAll();

    if (type === "water" && latestCalc.water) {
      const r = latestCalc.water;
      state.lines.push({
        system: "Cấp nước",
        name: state.water.lineName,
        material: state.water.material,
        pipeSize: r.selectedPipe.label,
        length_m: state.water.length_m,
        keyMetric: `q = ${r.q_ls} L/s, v = ${r.vActual} m/s`,
        isOk: r.isOk
      });
    } else if (type === "waste" && latestCalc.waste) {
      const r = latestCalc.waste;
      state.lines.push({
        system: "Thoát nước thải",
        name: state.waste.lineName,
        material: state.waste.material,
        pipeSize: r.selectedPipe.label,
        length_m: state.waste.length_m,
        keyMetric: `q = ${r.q_ls} L/s, h/D = ${r.h_over_D.toFixed(2)}, v = ${r.velocity} m/s, i = ${(state.waste.slope * 100).toFixed(1)}%`,
        isOk: r.isOk
      });
    } else if (type === "storm" && latestCalc.storm) {
      const r = latestCalc.storm;
      state.lines.push({
        system: "Thoát nước mưa",
        name: state.storm.lineName,
        material: "PVC-U",
        pipeSize: `Đứng ${r.dsPipe.label} (x${r.dsCount}) / Ngang ${r.selectedCollector.label}`,
        length_m: state.storm.collector_length_m,
        keyMetric: `Q_m = ${r.qStorm_ls} L/s, h/D ngang = ${r.collectorFill.toFixed(2)}`,
        isOk: r.isOk
      });
    }

    recalculateAll();
  }

  function applyRecommendedPipe(type) {
    if (type === "water" && latestCalc.water) {
      state.water.selected_d_mm = latestCalc.water.recommendedPipe.d_mm;
      setVal("w_selected_d_mm", state.water.selected_d_mm);
    } else if (type === "waste" && latestCalc.waste) {
      state.waste.d_mm = latestCalc.waste.recommendedPipe.d_mm;
      setVal("ww_d_mm", state.waste.d_mm);
    } else if (type === "storm" && latestCalc.storm) {
      state.storm.collector_d_mm = latestCalc.storm.recommendedCollector.d_mm;
      state.storm.downspout_count = latestCalc.storm.minDownspoutsNeeded;
      setVal("st_col_d_mm", state.storm.collector_d_mm);
      setVal("st_ds_count", state.storm.downspout_count);
    }
    recalculateAll();
  }

  function loadSampleData() {
    const s = window.HydroSample;
    state.water = { ...state.water, ...s.waterSupply, manualN: "", counts: { ...s.waterSupply.counts } };
    state.waste = { ...state.waste, ...s.wastewater, manualQ_ls: "", length_m: 12, counts: { ...s.wastewater.counts } };
    state.storm = { ...state.storm, ...s.stormwater, collector_length_m: 15 };
    syncInputsFromState();
    recalculateAll();
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `panel-${tabName}`);
    });
    saveState();
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.getElementById("btn_sample")?.addEventListener("click", loadSampleData);
    document.getElementById("btn_export_csv")?.addEventListener("click", () => window.HydroSummary.exportCSV(state.lines));
    document.getElementById("btn_print")?.addEventListener("click", () => window.print());
    document.getElementById("btn_clear_lines")?.addEventListener("click", () => {
      state.lines = [];
      recalculateAll();
    });

    document.getElementById("w_material")?.addEventListener("change", () => {
      state.water.material = getStr("w_material", "PPR");
      syncWaterPipeSelect();
      recalculateAll();
    });

    document.getElementById("st_q5_preset")?.addEventListener("change", (e) => {
      if (e.target.value !== "custom") {
        setVal("st_q5_ls_ha", e.target.value);
        recalculateAll();
      }
    });

    document.getElementById("w_apply_rec")?.addEventListener("click", () => applyRecommendedPipe("water"));
    document.getElementById("ww_apply_rec")?.addEventListener("click", () => applyRecommendedPipe("waste"));
    document.getElementById("st_apply_rec")?.addEventListener("click", () => applyRecommendedPipe("storm"));

    document.getElementById("w_add_line")?.addEventListener("click", () => addLineToSummary("water"));
    document.getElementById("ww_add_line")?.addEventListener("click", () => addLineToSummary("waste"));
    document.getElementById("st_add_line")?.addEventListener("click", () => addLineToSummary("storm"));

    document.addEventListener("input", (e) => {
      if (e.target.matches("input, select")) {
        recalculateAll();
      }
    });
  }

  function init() {
    loadState();
    populateSelects();
    syncInputsFromState();
    bindEvents();
    switchTab(state.activeTab || "water");
    recalculateAll();
  }

  // Helpers
  function setVal(id, v) {
    const el = document.getElementById(id);
    if (el && v !== undefined && v !== null) el.value = v;
  }
  function getStr(id, fallback) {
    const el = document.getElementById(id);
    return el ? el.value : fallback;
  }
  function getNum(id, fallback) {
    const el = document.getElementById(id);
    if (!el) return fallback;
    const n = Number(el.value);
    return Number.isNaN(n) ? fallback : n;
  }
  function readFixtures(containerId, targetCounts) {
    const box = document.getElementById(containerId);
    if (!box) return;
    box.querySelectorAll("input[data-fixture]").forEach((inp) => {
      targetCounts[inp.dataset.fixture] = Math.max(0, Number(inp.value || 0));
    });
  }

  return { init };
})();