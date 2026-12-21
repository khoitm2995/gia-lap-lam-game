// src/render/PixelFurnitureFactory.js (v4.0 — Đồ họa 32-bit Pixel Art chi tiết chuẩn Kairosoft / Game Dev Story)
const O = '#1b1926'; // Viền mực tối ấm 32-bit
const O_SOFT = '#332f44';

export class PixelFurnitureFactory {
  constructor() {
    this.cache = new Map();
  }

  _make(key, w, h, drawFn) {
    if (this.cache.has(key)) return this.cache.get(key);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, w, h);
    this.cache.set(key, c);
    return c;
  }

  _shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * (amt < 0 ? v : 255 - v))));
    const r = f((n >> 16) & 255);
    const g = f((n >> 8) & 255);
    const b = f(n & 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  _r(ctx, x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Hình thoi isometric 2:1 chuẩn pixel (không anti-alias)
  _pxDiamond(ctx, cx, cy, rx, ry, fill) {
    ctx.fillStyle = fill;
    for (let dy = -ry; dy <= ry; dy++) {
      const span = Math.floor(rx * (1 - Math.abs(dy) / (ry + 0.45)));
      if (span >= 0) ctx.fillRect(cx - span, cy + dy, span * 2 + 1, 1);
    }
  }

  // Khối hộp isometric 2:1 32-bit có viền 1px, mép sáng specular & đổ bóng 3 tông
  _isoBox(ctx, cx, cy, rx, ry, h, topC, leftC, rightC, bevelHi = null) {
    const hi = bevelHi || this._shade(topC, 0.48);
    const seamC = this._shade(leftC, -0.22);
    for (let dx = -rx; dx <= rx; dx++) {
      const e = Math.round(ry * (1 - Math.abs(dx) / rx));
      const x = cx + dx;
      const yTop = cy - h - e;
      const yBot = cy - h + e;

      // Viền đen ngoài cùng
      ctx.fillStyle = O;
      ctx.fillRect(x, yTop - 1, 1, (yBot - yTop) + h + 3);
      if (Math.abs(dx) === rx) continue;

      // Mặt trên
      ctx.fillStyle = topC;
      ctx.fillRect(x, yTop, 1, yBot - yTop + 1);
      // Viền sáng cạnh trên-trái (specular 32-bit)
      ctx.fillStyle = hi;
      ctx.fillRect(x, yTop, 1, 1);
      if (dx < 0 && yBot > yTop) {
        ctx.fillStyle = this._shade(topC, 0.16);
        ctx.fillRect(x, yTop + 1, 1, 1);
      }

      // Gờ cạnh trước mặt trên (1px nhấn khối)
      if (dx < 0) {
        ctx.fillStyle = this._shade(topC, -0.10);
        ctx.fillRect(x, yBot, 1, 1);
      }

      // Hai mặt bên
      if (h > 0) {
        const sideC = dx < 0 ? leftC : (dx === 0 ? seamC : rightC);
        ctx.fillStyle = sideC;
        ctx.fillRect(x, yBot + 1, 1, h);
        // Phản sáng nhẹ đáy dưới mặt trái
        if (dx < -1 && h > 3) {
          ctx.fillStyle = this._shade(leftC, 0.12);
          ctx.fillRect(x, yBot + 1, 1, 1);
        }
        // Bóng đậm sát chân khối
        if (h > 2) {
          ctx.fillStyle = this._shade(sideC, -0.18);
          ctx.fillRect(x, yBot + h, 1, 1);
        }
      }
    }
  }

  // Hình bình hành nghiêng lên phải (mặt hướng Đông-Nam của màn hình / bảng)
  _pxPanel(ctx, x, y, w, h, fill, outline = O, hi = null) {
    const topHi = hi || this._shade(fill, 0.32);
    const botLo = this._shade(fill, -0.25);
    for (let i = 0; i < w; i++) {
      const top = y - Math.floor(i / 2);
      ctx.fillStyle = outline;
      ctx.fillRect(x + i, top, 1, h);
      if (i > 0 && i < w - 1) {
        ctx.fillStyle = fill;
        ctx.fillRect(x + i, top + 1, 1, h - 2);
        ctx.fillStyle = topHi;
        ctx.fillRect(x + i, top + 1, 1, 1);
        if (h > 4) {
          ctx.fillStyle = botLo;
          ctx.fillRect(x + i, top + h - 2, 1, 1);
        }
      }
    }
  }

  // Dải bàn phím isometric chi tiết từng hàng phím
  _pxKeyboard(ctx, x, yBottom, w, t) {
    for (let i = 0; i < w; i++) {
      const yb = yBottom - Math.floor(i / 2);
      ctx.fillStyle = O;
      ctx.fillRect(x + i, yb - t, 1, t + 1);
      if (i > 0 && i < w - 1) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(x + i, yb - t + 1, 1, t - 1);
        if (i % 2 === 1) {
          ctx.fillStyle = '#64748b';
          ctx.fillRect(x + i, yb - t + 1, 1, 1);
          if (t >= 4) {
            ctx.fillStyle = '#475569';
            ctx.fillRect(x + i, yb - t + 3, 1, 1);
          }
        }
      }
    }
  }

  // ================= 1. BÀN LÀM VIỆC 32-BIT (NHÂN VIÊN NGỒI GÓC TRÊN-TRÁI, HƯỚNG XUỐNG-PHẢI) =================
  getDeskSprite(eraIdx = 0, deptColor = '#38bdf8', screenOn = true, blink = false) {
    const key = `desk5_${deptColor}_${screenOn ? 1 : 0}_${blink ? 1 : 0}`;
    return this._make(key, 56, 48, (ctx) => {
      const cx = 28;
      const cy = 24;
      const rx = 20;
      const ry = 10;

      // Bóng đổ mềm dưới gầm bàn
      this._pxDiamond(ctx, cx, 38, 21, 9, 'rgba(20, 28, 48, 0.19)');

      // Hộc tủ ngăn kéo nằm dưới mép phải-trước bàn
      this._isoBox(ctx, 37, 34, 7, 4, 10, '#e2e4df', '#cfd3cc', '#9fa69e');
      for (let i = 0; i < 6; i++) {
        this._r(ctx, 31 + i, 27 + Math.floor(i / 2), 1, 1, O_SOFT);
        this._r(ctx, 31 + i, 31 + Math.floor(i / 2), 1, 1, O_SOFT);
      }
      this._r(ctx, 33, 29, 2, 1, '#64748b');
      this._r(ctx, 33, 33, 2, 1, '#64748b');

      // Chân bàn kim loại xám đậm 32-bit (trái, trước, phải)
      const leg = (x, y0, y1) => {
        this._r(ctx, x, y0, 3, y1 - y0, O);
        this._r(ctx, x + 1, y0, 1, y1 - y0 - 1, '#cbd5e1');
        this._r(ctx, x + 2, y0, 1, y1 - y0 - 1, '#64748b');
      };
      leg(9, 25, 37);
      leg(45, 25, 37);
      leg(27, 34, 46);

      // Mặt bàn trắng kem bo sáng 32-bit
      this._isoBox(ctx, cx, cy + 3, rx, ry, 3, '#f7f5ef', '#dedbd0', '#b5b2a6', '#ffffff');

      // Dải màu nhận diện phòng ban dọc cạnh trước-phải (SE) của mặt bàn
      for (let dx = 2; dx <= rx - 3; dx++) {
        const e = Math.round(ry * (1 - dx / rx));
        this._r(ctx, cx + dx, cy + e + 2, 1, 1, deptColor);
      }

      // Ánh sáng xanh màn hình hắt nhẹ lên mặt bàn khi máy đang bật
      if (screenOn) {
        this._pxDiamond(ctx, 27, 23, 8, 4, blink ? 'rgba(103, 232, 249, 0.28)' : 'rgba(56, 189, 248, 0.20)');
      }

      // Bàn phím đặt ở nửa trên-trái (NW) ngay trước tay nhân viên
      this._pxKeyboard(ctx, 14, 24, 13, 4);

      // Lót chuột + chuột cạnh bàn phím
      this._r(ctx, 27, 16, 6, 4, this._shade(deptColor, -0.15));
      this._r(ctx, 28, 16, 4, 3, O);
      this._r(ctx, 29, 17, 2, 1, '#f8fafc');

      // Cốc cà phê cam góc trước-trái mặt bàn (gọn đẹp không vướng bàn phím hay tay)
      this._r(ctx, 20, 25, 4, 5, O);
      this._r(ctx, 21, 26, 2, 3, '#f97316');
      this._r(ctx, 21, 26, 1, 2, '#fdba74');
      this._r(ctx, 21, 26, 2, 1, '#78350f');
      this._r(ctx, 24, 27, 1, 2, O);
    });
  }

  // ================= 1B. MÀN HÌNH MÁY TÍNH (ĐẶT GÓC DƯỚI-PHẢI BÀN, QUAY MẶT VỀ PHÍA NHÂN VIÊN) =================
  getMonitorSprite(eraIdx = 0, screenOn = true, blink = false) {
    const isRetro = eraIdx <= 2;
    const key = `mon5_${isRetro ? 'crt' : 'lcd'}_${screenOn ? 1 : 0}_${blink ? 1 : 0}`;
    return this._make(key, 56, 48, (ctx) => {
      if (isRetro) {
        // Màn hình CRT cổ điển quay về phía nhân viên (thấy lưng bo tròn màu kem, khe tản nhiệt & viền màn xanh)
        // Đế xoay CRT
        this._r(ctx, 30, 26, 9, 4, O);
        this._r(ctx, 31, 27, 7, 2, '#b5b2a6');
        // Viền mặt trước màn hình phát sáng hắt về phía nhân viên
        this._pxPanel(ctx, 25, 18, 15, 12, screenOn ? (blink ? '#a5f3fc' : '#38bdf8') : '#1e293b', O, '#e2e8f0');
        // Vỏ lưng CRT kem-xám nằm phía trước-phải (hướng về camera)
        this._pxPanel(ctx, 27, 19, 15, 12, '#e8e4d8', O, '#ffffff');
        // Bầu lưng sau nhô ra phía SE
        this._pxPanel(ctx, 32, 21, 9, 8, '#cfc9ba', O, '#e8e4d8');
        // Khe tản nhiệt sau lưng CRT
        for (let i = 0; i < 4; i++) {
          this._r(ctx, 34 + i, 21 - Math.floor(i / 2), 1, 3, '#78716c');
        }
        // Đèn nguồn xanh nhỏ cạnh dưới
        this._r(ctx, 29, 28, 2, 1, screenOn ? '#4ade80' : '#475569');
      } else {
        // Màn hình LCD đen xám mỏng quay mặt về phía nhân viên (y hệt hình mẫu!)
        // Chân đế
        this._r(ctx, 30, 27, 10, 3, O);
        this._r(ctx, 31, 28, 8, 1, '#64748b');
        this._r(ctx, 34, 24, 3, 4, O);
        this._r(ctx, 35, 25, 1, 3, '#94a3b8');
        // Viền ánh sáng màn hình phía mặt quay về nhân viên
        this._pxPanel(ctx, 25, 19, 16, 12, screenOn ? (blink ? '#67e8f9' : '#22d3ee') : '#0f172a', O, '#94a3b8');
        // Mặt lưng LCD xám than sắc nét (hướng về camera)
        this._pxPanel(ctx, 27, 20, 16, 12, '#475569', O, '#94a3b8');
        // Lưng giữa tối hơn + khe thông gió 32-bit
        for (let i = 3; i < 12; i++) {
          const top = 20 - Math.floor(i / 2) + 3;
          this._r(ctx, 27 + i, top, 1, 5, '#334155');
          if (i % 2 === 1) this._r(ctx, 27 + i, top + 1, 1, 2, '#1e293b');
        }
        // Logo sáng nhỏ sau lưng màn hình + đèn trạng thái
        this._r(ctx, 34, 20, 2, 2, '#cbd5e1');
        this._r(ctx, 29, 29, 2, 1, screenOn ? '#4ade80' : '#475569');
      }
    });
  }

  // ================= 2. GHẾ XOAY VĂN PHÒNG 32-BIT (TỰA LƯNG BÊN TRÁI, QUAY MẶT XUỐNG-PHẢI VỀ BÀN) =================
  getChairSprite(color = '#e05a2b') {
    return this._make(`chair5_${color}`, 24, 28, (ctx) => {
      const px = 12;
      const py = 16;
      const hi = this._shade(color, 0.36);
      const lo = this._shade(color, -0.32);
      // Bóng + chân sao 5 bánh
      this._r(ctx, px - 6, py + 8, 14, 3, 'rgba(15,23,42,0.22)');
      this._r(ctx, px - 1, py + 4, 3, 4, O);
      this._r(ctx, px, py + 4, 1, 4, '#94a3b8');
      this._r(ctx, px - 6, py + 7, 13, 2, O);
      this._r(ctx, px - 5, py + 7, 11, 1, '#64748b');
      this._r(ctx, px - 6, py + 9, 2, 2, O);
      this._r(ctx, px + 5, py + 9, 2, 2, O);
      this._r(ctx, px, py + 9, 2, 2, O);
      // Tựa lưng cong nằm BÊN TRÁI (đối xứng chuẩn góc ngồi trên-trái)
      this._r(ctx, px - 10, py - 14, 7, 14, O);
      this._r(ctx, px - 11, py - 13, 9, 12, O);
      this._r(ctx, px - 9, py - 13, 6, 12, color);
      this._r(ctx, px - 9, py - 13, 2, 11, hi);
      this._r(ctx, px - 5, py - 12, 2, 11, lo);
      this._r(ctx, px - 8, py - 13, 4, 1, this._shade(color, 0.5));
      // Đệm ngồi hướng xuống-phải
      this._r(ctx, px - 8, py - 1, 17, 6, O);
      this._r(ctx, px - 7, py, 15, 4, color);
      this._r(ctx, px - 7, py, 15, 1, hi);
      this._r(ctx, px - 7, py + 3, 15, 1, lo);
      // Tay vịn nhỏ bên trái
      this._r(ctx, px - 6, py - 4, 5, 2, O);
      this._r(ctx, px - 5, py - 4, 3, 1, '#475569');
    });
  }

  // ================= 3. KỆ SÁCH / TỦ TÀI LIỆU GAME 32-BIT =================
  getBookshelfSprite() {
    return this._make('bookshelf4', 40, 44, (ctx) => {
      this._pxDiamond(ctx, 20, 38, 17, 8, 'rgba(15,23,42,0.18)');
      this._isoBox(ctx, 20, 36, 16, 8, 25, '#e2e8f0', '#cbd5e1', '#94a3b8', '#ffffff');
      // 3 tầng hồ sơ / băng game nhiều màu rực rỡ trên mặt trái
      const colors = ['#ef4444', '#38bdf8', '#22c55e', '#facc15', '#ec4899', '#a855f7', '#fb923c'];
      for (let shelf = 0; shelf < 3; shelf++) {
        const sy = 15 + shelf * 6;
        // Nền tối bên trong hốc kệ
        for (let i = 0; i < 14; i++) {
          this._r(ctx, 6 + i, sy + Math.floor(i * 0.5), 1, 5, '#334155');
        }
        for (let b = 0; b < 6; b++) {
          const bx = 7 + b * 2;
          const by = sy + Math.floor(b * 1);
          const col = colors[(shelf * 4 + b) % colors.length];
          this._r(ctx, bx, by, 2, 4, col);
          this._r(ctx, bx, by, 1, 4, this._shade(col, 0.35));
        }
      }
      // Chậu cây mini đặt trên nóc tủ
      this._r(ctx, 17, 5, 6, 4, O);
      this._r(ctx, 18, 6, 4, 2, '#22c55e');
      this._r(ctx, 19, 5, 2, 2, '#86efac');
    });
  }

  // ================= 4. MÁY BÁN NƯỚC TỰ ĐỘNG 32-BIT =================
  getVendingSprite() {
    return this._make('vending4', 32, 44, (ctx) => {
      this._pxDiamond(ctx, 16, 38, 13, 6, 'rgba(15,23,42,0.2)');
      this._isoBox(ctx, 16, 36, 12, 6, 26, '#fca5a5', '#ef4444', '#b91c1c', '#fee2e2');
      // Mặt kính trưng bày nước sáng rực
      this._pxPanel(ctx, 16, 20, 10, 14, '#fef9c3', O, '#ffffff');
      // 3 hàng lon nước sắc nét
      const cans = ['#ef4444', '#38bdf8', '#22c55e', '#f59e0b', '#a855f7', '#ec4899'];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const cx = 18 + c * 2;
          const cy = 20 - Math.floor(c) + r * 3;
          this._r(ctx, cx, cy, 2, 2, cans[(r * 3 + c) % cans.length]);
        }
      }
      // Khe lấy nước & khe xu
      this._r(ctx, 18, 32, 6, 4, O);
      this._r(ctx, 19, 33, 4, 2, '#1e293b');
      this._r(ctx, 25, 28, 2, 3, '#38bdf8');
    });
  }

  // ================= 5. THÙNG CARTON XẾP CHỒNG 32-BIT (Y HÌNH MẪU!) =================
  getBoxesSprite() {
    return this._make('boxes4', 36, 32, (ctx) => {
      this._pxDiamond(ctx, 18, 26, 15, 7, 'rgba(15,23,42,0.18)');
      // 2 thùng dưới
      this._isoBox(ctx, 13, 24, 9, 4, 9, '#f6d186', '#d9a452', '#a87631', '#fef3c7');
      this._isoBox(ctx, 23, 25, 8, 4, 8, '#f8db9c', '#cfa052', '#9d6c2c', '#fef9c3');
      // 1 thùng chồng lên trên
      this._isoBox(ctx, 17, 16, 8, 4, 8, '#fbe4ad', '#dfb05f', '#ac7a34', '#fffbeb');
      // Băng keo dán nắp chữ thập
      for (let i = -3; i <= 3; i++) {
        this._r(ctx, 17 + i, 8 + Math.floor(i * 0.5), 1, 1, '#92400e');
        this._r(ctx, 13 + i, 15 + Math.floor(i * 0.5), 1, 1, '#92400e');
      }
      // Nhãn trắng trên thùng
      this._r(ctx, 10, 19, 3, 2, '#fefce8');
      this._r(ctx, 20, 20, 3, 2, '#fefce8');
    });
  }

  // ================= 6. CHẬU CÂY XANH 32-BIT =================
  getPlantSprite() {
    return this._make('plant4', 26, 36, (ctx) => {
      this._pxDiamond(ctx, 13, 30, 8, 4, 'rgba(15,23,42,0.18)');
      // Chậu gốm terracotta 3 tông
      this._isoBox(ctx, 13, 29, 6, 3, 8, '#b45309', '#d97706', '#78350f', '#fbbf24');
      // Đất trong chậu
      this._pxDiamond(ctx, 13, 21, 5, 2, '#451a03');
      // Thân cây
      this._r(ctx, 12, 16, 2, 6, '#713f12');
      // Tán lá pixel 4 tông xanh tươi
      const leaf = (x, y, w, h) => {
        this._r(ctx, x - 1, y - 1, w + 2, h + 2, O);
        this._r(ctx, x, y, w, h, '#15803d');
        this._r(ctx, x, y, w - 1, h - 1, '#22c55e');
        this._r(ctx, x + 1, y, Math.max(1, w - 3), Math.max(1, Math.floor(h / 2)), '#86efac');
      };
      leaf(5, 11, 7, 6);
      leaf(14, 11, 7, 6);
      leaf(8, 5, 10, 8);
      leaf(7, 14, 12, 5);
    });
  }

  // ================= 7. BẢNG TRẮNG LẬP KẾ HOẠCH CÓ CHÂN (Y HÌNH MẪU GÓC TRÊN TRÁI!) =================
  getWhiteboardSprite() {
    return this._make('whiteboard4', 44, 44, (ctx) => {
      this._pxDiamond(ctx, 22, 36, 15, 6, 'rgba(15,23,42,0.14)');
      // Chân đứng kim loại có bánh xe
      this._r(ctx, 9, 28, 3, 11, O);
      this._r(ctx, 10, 29, 1, 9, '#94a3b8');
      this._r(ctx, 31, 18, 3, 11, O);
      this._r(ctx, 32, 19, 1, 9, '#94a3b8');
      this._r(ctx, 7, 38, 7, 2, O);
      this._r(ctx, 29, 28, 7, 2, O);

      // Khung bảng trắng nghiêng isometric 2:1
      this._pxPanel(ctx, 7, 22, 28, 17, '#ffffff', O, '#e2e8f0');
      // Khay bút dưới đáy bảng
      for (let i = 1; i < 27; i++) {
        const y = 37 - Math.floor(i / 2);
        this._r(ctx, 7 + i, y, 1, 2, '#94a3b8');
      }
      // Biểu đồ & dòng ghi chú màu đỏ/xanh/lá trên bảng
      for (let i = 0; i < 10; i++) {
        this._r(ctx, 11 + i, 23 - Math.floor(i / 2), 1, 1, '#ef4444');
      }
      for (let i = 0; i < 14; i++) {
        this._r(ctx, 11 + i, 27 - Math.floor(i / 2), 1, 1, '#3b82f6');
      }
      for (let i = 0; i < 8; i++) {
        this._r(ctx, 12 + i, 31 - Math.floor(i / 2), 1, 1, '#16a34a');
      }
      // Ô sơ đồ nhỏ góc phải bảng
      this._r(ctx, 24, 18, 5, 4, '#fecaca');
      this._r(ctx, 25, 19, 3, 2, '#ef4444');
    });
  }

  // ================= 8. BÀN HỌP XANH + 4 GHẾ ĐÔN TRẮNG (Y HÌNH MẪU!) =================
  getMeetingSetSprite() {
    return this._make('meeting4', 66, 46, (ctx) => {
      this._pxDiamond(ctx, 33, 30, 25, 12, 'rgba(30,64,175,0.12)');
      // 2 ghế đôn vuông trắng phía sau
      this._isoBox(ctx, 22, 21, 5, 3, 6, '#ffffff', '#e2e8f0', '#cbd5e1', '#ffffff');
      this._isoBox(ctx, 37, 15, 5, 3, 6, '#ffffff', '#e2e8f0', '#cbd5e1', '#ffffff');
      // Bàn họp mặt xanh dương nhạt bóng đẹp
      this._isoBox(ctx, 33, 28, 17, 9, 8, '#bae6fd', '#7dd3fc', '#38bdf8', '#e0f2fe');
      // Bản thiết kế & bút trên bàn
      this._r(ctx, 28, 18, 9, 4, '#ffffff');
      this._r(ctx, 30, 19, 3, 1, '#ef4444');
      this._r(ctx, 30, 21, 5, 1, '#3b82f6');
      // 2 ghế đôn phía trước
      this._isoBox(ctx, 27, 38, 5, 3, 6, '#ffffff', '#e2e8f0', '#cbd5e1', '#ffffff');
      this._isoBox(ctx, 43, 32, 5, 3, 6, '#ffffff', '#e2e8f0', '#cbd5e1', '#ffffff');
    });
  }

  // ================= 9. TỦ TRƯNG BÀY CÚP GOTY & BÀN DEV-KIT CONSOLE =================
  getTrophyCabinetSprite(trophyCount = 0) {
    const count = Math.min(5, Math.max(0, trophyCount));
    return this._make(`trophy_cab4_${count}`, 46, 36, (ctx) => {
      this._pxDiamond(ctx, 23, 30, 18, 9, 'rgba(15,23,42,0.18)');
      // Tủ gỗ nâu đánh bóng 32-bit
      this._isoBox(ctx, 23, 28, 17, 8, 12, '#d97706', '#b45309', '#78350f', '#fbbf24');
      // Khăn nhung đỏ phủ mặt tủ
      this._pxDiamond(ctx, 23, 16, 13, 6, '#dc2626');
      this._pxDiamond(ctx, 23, 15, 11, 5, '#ef4444');

      if (count === 0) {
        // Nếu chưa có cúp: trưng bày bộ máy Console Dev-Kit mini cực chất!
        this._isoBox(ctx, 22, 16, 7, 3, 3, '#e2e8f0', '#cbd5e1', '#94a3b8');
        this._r(ctx, 20, 11, 4, 2, '#ef4444');
        this._r(ctx, 25, 14, 2, 1, '#22c55e');
      } else {
        for (let i = 0; i < count; i++) {
          const tx = 13 + i * 5;
          const ty = 8 + (i % 2) * 2;
          this._r(ctx, tx - 1, ty - 1, 6, 9, O);
          this._r(ctx, tx, ty, 4, 4, '#facc15');
          this._r(ctx, tx, ty, 2, 2, '#fef9c3');
          this._r(ctx, tx + 1, ty + 4, 2, 2, '#ca8a04');
          this._r(ctx, tx, ty + 6, 4, 1, '#78350f');
        }
      }
    });
  }

  // ================= 10. QUẦY TIẾP TÂN / BÀN TRƯNG BÀY CONSOLE (GÓC DƯỚI TRÁI Y HÌNH MẪU!) =================
  getReceptionDeskSprite() {
    return this._make('reception4', 48, 38, (ctx) => {
      this._pxDiamond(ctx, 24, 31, 19, 9, 'rgba(15,23,42,0.2)');
      // Quầy gỗ kem-nâu sang trọng
      this._isoBox(ctx, 24, 29, 17, 8, 11, '#f5efe6', '#d6c7b2', '#a8967e', '#ffffff');
      // Màn hình lễ tân mini + điện thoại bàn
      this._pxPanel(ctx, 17, 17, 9, 7, '#334155', O, '#64748b');
      this._r(ctx, 19, 15, 5, 3, '#38bdf8');
      this._r(ctx, 28, 17, 5, 3, '#f8fafc');
      this._r(ctx, 29, 18, 3, 1, '#ef4444');
      // Kệ tạp chí nhỏ bên cạnh
      this._r(ctx, 12, 24, 5, 4, '#ef4444');
      this._r(ctx, 14, 25, 3, 3, '#38bdf8');
    });
  }

  // ================= 11. NGỌN LỬA PIXEL 4 KHUNG HÌNH RỰC RỠ (ON FIRE — Y HÌNH MẪU!) =================
  // Sprite 44x58, đáy lửa ở y=54. Vẽ bao trọn người & ghế xoay.
  getFireSprite(frame = 0) {
    const f = ((frame % 4) + 4) % 4;
    return this._make(`fire4_${f}`, 44, 58, (ctx) => {
      const W = 44;
      const base = 54;
      const tongue = (x, cx, hgt, wid) => {
        const d = Math.abs(x - cx) / wid;
        return d >= 1 ? 0 : Math.round(hgt * (1 - d * d));
      };
      const sway = [0, -2, 0, 2][f];
      const sway2 = [1, 0, -2, 1][f];
      const heights = [];
      for (let x = 0; x < W; x++) {
        heights.push(Math.max(
          tongue(x, 22 + sway, 52 - (f % 2) * 3, 9),
          tongue(x, 14 - sway, 40 + (f % 2) * 4, 7),
          tongue(x, 30 + sway2, 42 - (f % 3) * 2, 7),
          tongue(x, 7 + sway2, 28 + (f % 2) * 3, 6),
          tongue(x, 37 - sway, 29 - (f % 2) * 2, 6),
          tongue(x, 22, 28, 19)
        ));
      }

      // Viền đỏ đậm tạo hình sắc nét 32-bit
      ctx.fillStyle = '#991b1b';
      for (let x = 0; x < W; x++) {
        if (heights[x] > 0) ctx.fillRect(x, base - heights[x] - 1, 1, heights[x] + 2);
      }

      const layer = (inset, color, hScale = 1) => {
        ctx.fillStyle = color;
        for (let x = inset; x < W - inset; x++) {
          const h = Math.round((heights[x] - inset * 3) * hScale);
          if (h > 0) ctx.fillRect(x, base - h, 1, Math.max(1, h - Math.floor(inset / 2)));
        }
      };
      layer(1, '#ef4444', 0.98);
      layer(3, '#f97316', 0.90);
      layer(5, '#facc15', 0.80);
      layer(8, '#fef9c3', 0.65);

      // Tàn lửa pixel nhảy múa xung quanh (như ảnh mẫu!)
      const sparks = [
        [5, 18, '#ef4444'],
        [38, 22, '#f97316'],
        [18, 4, '#facc15'],
        [28, 8, '#ef4444'],
        [10, 10, '#f97316'],
        [34, 12, '#fde047']
      ];
      sparks.forEach(([sx, sy, col], idx) => {
        const dy = ((f * 3 + idx * 2) % 8);
        this._r(ctx, sx + ((idx % 2 === 0 ? 1 : -1) * (f % 2)), Math.max(1, sy - dy), 2, 2, col);
      });
    });
  }
}
