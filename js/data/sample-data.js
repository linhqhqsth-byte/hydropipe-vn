// Dữ liệu mẫu nhà ở dân dụng 4 tầng để kiểm thử nhanh
window.HydroSample = {
  waterSupply: {
    lineName: "Trục đứng cấp nước chính WC + Bếp",
    lineType: "riser", // "branch" | "riser"
    material: "PPR",
    alpha: 1.8,
    length_m: 14.0,
    manualN: null,
    selected_d_mm: 32,
    counts: { wc: 3, lavabo: 3, shower: 3, sink: 1, washer: 1, floor_drain: 3 }
  },
  wastewater: {
    lineName: "Tuyến ống thoát thải chính tầng 1 ra bể tự hoại",
    lineType: "horizontal", // "horizontal" | "stack"
    material: "PVC-U",
    alpha: 1.8,
    n_manning: 0.009,
    d_mm: 110,
    slope: 0.02, // 2% (0.02 m/m)
    manualQ_ls: null,
    counts: { wc: 3, lavabo: 3, shower: 3, sink: 1, washer: 1, floor_drain: 3 }
  },
  stormwater: {
    lineName: "Thoát nước mưa mái chính nhà dân dụng",
    area_m2: 85,
    psi: 0.90,
    q5_ls_ha: 180,
    downspout_d_mm: 90,
    downspout_count: 2,
    collector_d_mm: 110,
    collector_slope: 0.015,
    n_manning: 0.009
  }
};