// Dữ liệu chuẩn hỗ trợ tính & chọn đường kính ống cấp thoát nước nhà dân dụng
// Tham khảo: TCVN 4513:1988, TCVN 4474:1987, TCVN 7957:2023

window.HydroData = {
  // Bảng cỡ ống thương mại cho cấp nước (mm) theo vật liệu
  waterSupplyPipes: {
    PPR: [
      { label: "DN20 (Ø20)", d_mm: 20, d_in_m: 0.0152 },
      { label: "DN25 (Ø25)", d_mm: 25, d_in_m: 0.0190 },
      { label: "DN32 (Ø32)", d_mm: 32, d_in_m: 0.0244 },
      { label: "DN40 (Ø40)", d_mm: 40, d_in_m: 0.0306 },
      { label: "DN50 (Ø50)", d_mm: 50, d_in_m: 0.0382 },
      { label: "DN63 (Ø63)", d_mm: 63, d_in_m: 0.0482 },
      { label: "DN75 (Ø75)", d_mm: 75, d_in_m: 0.0574 }
    ],
    "PVC-U": [
      { label: "Ø21", d_mm: 21, d_in_m: 0.0170 },
      { label: "Ø27", d_mm: 27, d_in_m: 0.0220 },
      { label: "Ø34", d_mm: 34, d_in_m: 0.0280 },
      { label: "Ø42", d_mm: 42, d_in_m: 0.0360 },
      { label: "Ø49", d_mm: 49, d_in_m: 0.0420 },
      { label: "Ø60", d_mm: 60, d_in_m: 0.0520 },
      { label: "Ø75", d_mm: 75, d_in_m: 0.0650 }
    ],
    HDPE: [
      { label: "DN20 (Ø20)", d_mm: 20, d_in_m: 0.0160 },
      { label: "DN25 (Ø25)", d_mm: 25, d_in_m: 0.0204 },
      { label: "DN32 (Ø32)", d_mm: 32, d_in_m: 0.0262 },
      { label: "DN40 (Ø40)", d_mm: 40, d_in_m: 0.0326 },
      { label: "DN50 (Ø50)", d_mm: 50, d_in_m: 0.0408 },
      { label: "DN63 (Ø63)", d_mm: 63, d_in_m: 0.0514 },
      { label: "DN75 (Ø75)", d_mm: 75, d_in_m: 0.0614 }
    ]
  },

  // Bảng cỡ ống thoát nước thải & thoát nước mưa (PVC-U thông dụng, mm)
  drainagePipes: [
    { label: "Ø42", d_mm: 42, d_m: 0.042 },
    { label: "Ø49", d_mm: 49, d_m: 0.049 },
    { label: "Ø60", d_mm: 60, d_m: 0.060 },
    { label: "Ø75", d_mm: 75, d_m: 0.075 },
    { label: "Ø90", d_mm: 90, d_m: 0.090 },
    { label: "Ø110", d_mm: 110, d_m: 0.110 },
    { label: "Ø125", d_mm: 125, d_m: 0.125 },
    { label: "Ø140", d_mm: 140, d_m: 0.140 },
    { label: "Ø160", d_mm: 160, d_m: 0.160 },
    { label: "Ø200", d_mm: 200, d_m: 0.200 }
  ],

  // Đương lượng thiết bị vệ sinh quy ước (N) cho nhà dân dụng
  fixtures: [
    { id: "wc", name: "Xí bệt (bồn cầu)", n_supply: 0.5, n_waste: 2.0, q0_waste: 0.10, isWC: true },
    { id: "lavabo", name: "Chậu rửa mặt (Lavabo)", n_supply: 0.33, n_waste: 0.5, q0_waste: 0.08, isWC: false },
    { id: "shower", name: "Vòi sen tắm", n_supply: 0.5, n_waste: 0.8, q0_waste: 0.12, isWC: false },
    { id: "sink", name: "Chậu rửa bát", n_supply: 0.5, n_waste: 1.0, q0_waste: 0.15, isWC: false },
    { id: "washer", name: "Máy giặt", n_supply: 0.5, n_waste: 1.0, q0_waste: 0.15, isWC: false },
    { id: "floor_drain", name: "Phễu thu sàn", n_supply: 0.0, n_waste: 0.5, q0_waste: 0.08, isWC: false }
  ],

  // Hệ số nhám n theo vật liệu ống thoát nước
  roughness: [
    { label: "Nhựa PVC-U / HDPE trơn (n = 0.009)", value: 0.009 },
    { label: "Nhựa tiêu chuẩn (n = 0.010)", value: 0.010 },
    { label: "Ống sành / composite (n = 0.013)", value: 0.013 }
  ],

  // Cường độ mưa tham khảo q5 (L/s.ha) theo khu vực
  rainIntensity: [
    { label: "Hà Nội / Miền Bắc (~180 L/s.ha)", value: 180 },
    { label: "Đà Nẵng / Miền Trung (~190 L/s.ha)", value: 190 },
    { label: "TP.HCM / Miền Nam (~200 L/s.ha)", value: 200 },
    { label: "Tùy chỉnh khác", value: null }
  ]
};