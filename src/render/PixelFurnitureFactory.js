// src/render/PixelFurnitureFactory.js (v3.5 — Bàn/ghế/lửa vẽ lại chi tiết hơn, phong cách Game Dev Story)
const O = '#181825'; // Viền tối pixel chuẩn Kairosoft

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

  // Hỗ trợ vẽ hình thoi pixel (không dùng stroke vector chống răng cưa)
  _pxDiamond(ctx, cx, cy, rx, ry, fill) {
    ctx.fillStyle = fill;
    for (let dy = -ry; dy <= ry; dy++) {
      const span = Math.floor(rx * (1 - Math.abs(dy) / (ry + 0.5)));
      if (span >= 0) ctx.fillRect(cx - span, cy + dy, span * 2 + 1, 1);
    }
  }

  // Hỗ trợ vẽ khối hộp Isometric bằng pixel chuẩn (có viền đen 1px)
  _pxIsoBox(ctx, cx, cy, rx, ry, h, topCol, leftCol, rightCol) {
    // 1. Vẽ thân dưới (trái + phải)
    for (let y = 0; y < h; y++) {
      // Cạnh trái xuống tâm
      for (let dx = -rx; dx <= 0; dx++) {
        const dy = Math.floor((rx + dx) * (ry / rx));
        ctx.fillStyle = dx === -rx ? O : leftCol;
        ctx.fillRect(cx + dx, cy - h + y + dy, 1, 1);
      }
      // Tâm sang cạnh phải
      for (let dx = 1; dx <= rx; dx++) {
        const dy = Math.floor((rx - dx) * (ry / rx));
        ctx.fillStyle = dx === rx ? O : rightCol;
        ctx.fillRect(cx + dx, cy - h + y + dy, 1, 1);
      }
    }
    // Viền đáy dưới
    ctx.fillStyle = O;
    for (let dx = -rx; dx <= 0; dx++) {
      const dy = Math.floor((rx + dx) * (ry / rx));
      ctx.fillRect(cx + dx, cy + dy, 1, 1);
    }
    for (let dx = 1; dx <= rx; dx++) {
      const dy = Math.floor((rx - dx) * (ry / rx));
      ctx.fillRect(cx + dx, cy + dy, 1, 1);
    }

    // 2. Mặt trên + viền đen bao quanh
    this._pxDiamond(ctx, cx, cy - h, rx, ry, O);
    this._pxDiamond(ctx, cx, cy - h, rx - 1, ry - 1, topCol);
  }

  _shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * (amt < 0 ? v : 255 - v))));
    const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  _r(ctx, x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }

  // Hình bình hành nghiêng lên phải (mặt hướng Đông-Nam của khối iso), có viền 1px
  _pxPanel(ctx, x, y, w, h, fill, outline = O) {
    for (let i = 0; i < w; i++) {
      const top = y - Math.floor(i / 2);
      ctx.fillStyle = outline;
      ctx.fillRect(x + i, top, 1, h);
      if (i > 0 && i < w - 1) {
        ctx.fillStyle = fill;
        ctx.fillRect(x + i, top + 1, 1, h - 2);
      }
    }
  }

  // Tấm/khối iso viền 1px kiểu Kairosoft: mặt trên sáng, 2 mặt bên 2 tông, gờ sáng ở mép trên
  _isoSlab(ctx, cx, cy, rx, ry, h, topC, leftC, rightC) {
    const hi = this._shade(topC, 0.6);
    for (let dx = -rx; dx <= rx; dx++) {
      const e = Math.round(ry * (1 - Math.abs(dx) / rx));
      const x = cx + dx;
      const yTop = cy - e;
      const yBot = cy + e;
      // viền ngoài
      ctx.fillStyle = O;
      ctx.fillRect(x, yTop - 1, 1, yBot - yTop + h + 3);
      if (Math.abs(dx) === rx) continue;
      // mặt trên
      ctx.fillStyle = topC;
      ctx.fillRect(x, yTop, 1, yBot - yTop + 1);
      ctx.fillStyle = hi;
      ctx.fillRect(x, yTop, 1, 1);
      // mặt bên
      const sideC = dx < 0 ? leftC : (dx === 0 ? this._shade(leftC, -0.25) : rightC);
      ctx.fillStyle = sideC;
      ctx.fillRect(x, yBot + 1, 1, h);
    }
  }

  // Dải phẳng nghiêng lên phải (bàn phím đặt trên mặt bàn)
  _pxStrip(ctx, x, yBottom, w, t, fill, keys = null) {
    for (let i = 0; i < w; i++) {
      const yb = yBottom - Math.floor(i / 2);
      ctx.fillStyle = O;
      ctx.fillRect(x + i, yb - t, 1, t + 1);
      if (i > 0 && i < w - 1) {
        ctx.fillStyle = fill;
        ctx.fillRect(x + i, yb - t + 1, 1, t - 1);
        if (keys && i % 2 === 0) {
          ctx.fillStyle = keys;
          ctx.fillRect(x + i, yb - t + 1, 1, 1);
        }
      }
    }
  }

  // ================= 1. BÀN LÀM VIỆC (nhân viên ngồi mép Tây-Bắc, màn hình quay lưng về phía người xem) =================
  getDeskSprite(eraIdx = 0, deptColor = '#38bdf8', screenOn = true, blink = false) {
    const isRetro = eraIdx <= 2;
    const key = `desk4_${isRetro ? 'crt' : 'lcd'}_${deptColor}_${screenOn ? 1 : 0}_${blink ? 1 : 0}`;
    return this._make(key, 44, 38, (ctx) => {
      const cx = 22;
      const cy = 19;
      const rx = 16;
      const ry = 8;

      this._pxDiamond(ctx, cx, 29, 18, 8, 'rgba(15, 23, 42, 0.20)');

      const leg = (x, y0, y1) => {
        this._r(ctx, x, y0, 3, y1 - y0, O);
        this._r(ctx, x + 1, y0, 1, y1 - y0 - 1, '#cbd5e1');
        this._r(ctx, x + 2, y0, 1, y1 - y0 - 1, '#64748b');
      };
      leg(7, 20, 29);
      leg(36, 20, 29);
      leg(21, 27, 37);

      // Mặt bàn
      this._isoSlab(ctx, cx, cy, rx, ry, 3, '#f1f5f9', '#cbd5e1', '#94a3b8');

      // Dải màu phòng ban dọc mép Đông-Nam của tấm bàn
      for (let dx = 2; dx <= rx - 3; dx++) {
        const e = Math.round(ry * (1 - dx / rx));
        this._r(ctx, cx + dx, cy + e + 2, 1, 1, deptColor);
      }

      // Bàn phím ngay trước mặt nhân viên + giấy tờ + chuột
      this._pxStrip(ctx, 12, 20, 9, 3, '#cbd5e1', '#64748b');
      this._r(ctx, 22, 15, 2, 2, O);
      this._r(ctx, 22, 15, 1, 1, '#e2e8f0');
      this._r(ctx, 20, 22, 3, 4, O);       // cốc cà phê
      this._r(ctx, 21, 23, 1, 2, '#fb923c');
      this._r(ctx, 23, 23, 1, 2, O);

      // Màn hình: ta chỉ thấy MẶT SAU (màn hình hướng về phía nhân viên)
      const glow = screenOn ? (blink ? '#a5f3fc' : '#38bdf8') : '#334155';
      if (isRetro) {
        // CRT dày: vỏ chính + bầu phình lồi về phía người xem
        this._pxPanel(ctx, 19, 13, 11, 10, '#6b7280');
        this._r(ctx, 19, 14, 1, 7, glow);
        this._pxPanel(ctx, 22, 17, 6, 7, '#4b5563');
        this._r(ctx, 23, 20, 3, 1, '#374151');
        this._r(ctx, 23, 22, 3, 1, '#374151');
        this._r(ctx, 26, 12, 3, 1, '#9ca3af');
      } else {
        // LCD mỏng: chân đế + tấm lưng xám đậm + viền sáng bên trái
        this._r(ctx, 22, 21, 8, 2, O);
        this._r(ctx, 23, 21, 6, 1, '#94a3b8');
        this._pxPanel(ctx, 19, 14, 12, 9, '#4b5563');
        this._r(ctx, 19, 15, 1, 6, glow);
        this._r(ctx, 24, 17, 2, 2, '#9ca3af');
        this._r(ctx, 25, 17, 1, 1, '#e5e7eb');
        this._r(ctx, 27, 13, 3, 1, '#6b7280');
      }
    });
  }

  // ================= 2. GHẾ XOAY (tựa lưng phía sau-trái, đệm ngồi, trụ, chân sao) =================
  // Sprite 22x22, điểm ngồi (px,py) = (12,12).
  getChairSprite(color = '#dc2626') {
    return this._make(`chair3_${color}`, 22, 22, (ctx) => {
      const px = 12;
      const py = 12;
      const hi = this._shade(color, 0.3);
      const lo = this._shade(color, -0.3);
      this._r(ctx, px - 6, py + 7, 14, 2, 'rgba(15,23,42,0.22)');
      this._r(ctx, px - 1, py + 3, 2, 3, O);
      this._r(ctx, px - 6, py + 6, 11, 2, O);
      this._r(ctx, px - 5, py + 6, 9, 1, '#64748b');
      this._r(ctx, px - 6, py + 8, 2, 1, '#334155');
      this._r(ctx, px + 3, py + 8, 2, 1, '#334155');
      this._r(ctx, px - 11, py - 13, 9, 14, O);
      this._r(ctx, px - 10, py - 12, 7, 12, color);
      this._r(ctx, px - 10, py - 12, 1, 12, hi);
      this._r(ctx, px - 4, py - 12, 1, 12, lo);
      this._r(ctx, px - 10, py - 12, 7, 1, hi);
      this._r(ctx, px - 8, py - 1, 15, 5, O);
      this._r(ctx, px - 7, py, 13, 3, color);
      this._r(ctx, px - 7, py, 13, 1, hi);
      this._r(ctx, px - 7, py + 2, 13, 1, lo);
    });
  }

  // ================= 3. KỆ SÁCH NHIỀU MÀU =================
  getBookshelfSprite() {
    return this._make('bookshelf', 32, 34, (ctx) => {
      this._pxIsoBox(ctx, 16, 28, 13, 6, 20, '#d97706', '#b45309', '#78350f');
      // 3 tầng sách nhiều màu ở mặt trái
      const colors = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7', '#f8fafc'];
      for (let shelf = 0; shelf < 3; shelf++) {
        const sy = 11 + shelf * 5;
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = colors[(shelf * 3 + i) % colors.length];
          ctx.fillRect(5 + i * 2, sy + Math.floor(i * 0.5), 2, 4);
        }
      }
    });
  }

  // ================= 4. MÁY BÁN NƯỚC TỰ ĐỘNG ĐỎ KAIROSOFT =================
  getVendingSprite() {
    return this._make('vending', 26, 36, (ctx) => {
      this._pxIsoBox(ctx, 13, 30, 10, 5, 22, '#f87171', '#ef4444', '#991b1b');
      // Kính trưng bày lon nước sáng vàng
      ctx.fillStyle = O;
      ctx.fillRect(13, 12, 8, 10);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(14, 13, 6, 8);
      // Các lon nước nhỏ
      ctx.fillStyle = '#ef4444'; ctx.fillRect(15, 14, 2, 2);
      ctx.fillStyle = '#3b82f6'; ctx.fillRect(18, 14, 2, 2);
      ctx.fillStyle = '#22c55e'; ctx.fillRect(15, 18, 2, 2);
      ctx.fillStyle = '#f97316'; ctx.fillRect(18, 18, 2, 2);
      // Khe lấy nước
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(14, 24, 6, 3);
    });
  }

  // ================= 5. THÙNG CARTON XẾP CHỒNG (RẤT KAIROSOFT) =================
  getBoxesSprite() {
    return this._make('boxes', 26, 24, (ctx) => {
      this._pxIsoBox(ctx, 10, 19, 7, 3, 7, '#fcd34d', '#d97706', '#b45309');
      this._pxIsoBox(ctx, 17, 20, 6, 3, 6, '#fde68a', '#d97706', '#92400e');
      this._pxIsoBox(ctx, 13, 13, 6, 3, 6, '#fef08a', '#f59e0b', '#b45309');
      // Băng keo dán thùng
      ctx.fillStyle = '#92400e';
      ctx.fillRect(11, 7, 4, 1);
    });
  }

  // ================= 6. CHẬU CÂY XANH PIXEL =================
  getPlantSprite() {
    return this._make('plant', 20, 28, (ctx) => {
      this._pxIsoBox(ctx, 10, 23, 5, 3, 6, '#d97706', '#b45309', '#78350f');
      // Tán lá nhiều lớp
      ctx.fillStyle = O;
      ctx.fillRect(4, 7, 12, 10);
      ctx.fillRect(6, 4, 8, 13);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(5, 8, 10, 8);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(6, 5, 8, 8);
      ctx.fillStyle = '#86efac';
      ctx.fillRect(7, 6, 3, 3);
      ctx.fillRect(11, 9, 2, 2);
    });
  }

  // ================= 7. BẢNG TRẮNG TIẾN ĐỘ CÓ CHÂN ĐỨNG =================
  getWhiteboardSprite() {
    return this._make('whiteboard', 34, 34, (ctx) => {
      // Chân đứng bảng
      ctx.fillStyle = O;
      ctx.fillRect(7, 22, 2, 9);
      ctx.fillRect(24, 15, 2, 9);
      ctx.fillRect(5, 30, 6, 2);
      ctx.fillRect(22, 23, 6, 2);

      // Mặt bảng trắng nghiêng theo tường trái
      for (let i = 0; i < 20; i++) {
        const x = 6 + i;
        const y = 13 - Math.floor(i * 0.5);
        ctx.fillStyle = O;
        ctx.fillRect(x, y - 1, 1, 14);
        ctx.fillStyle = '#ffffff';
        if (i > 0 && i < 19) ctx.fillRect(x, y, 1, 12);
      }
      // Biểu đồ tiến độ trên bảng
      ctx.fillStyle = '#ef4444'; ctx.fillRect(9, 14, 5, 2);
      ctx.fillStyle = '#3b82f6'; ctx.fillRect(11, 10, 8, 2);
      ctx.fillStyle = '#22c55e'; ctx.fillRect(15, 13, 6, 2);
    });
  }

  // ================= 8. BÀN HỌP + 4 GHẾ ĐÔN (KHU HỌP Ý TƯỞNG) =================
  getMeetingSetSprite() {
    return this._make('meeting', 52, 36, (ctx) => {
      // 2 ghế đôn phía sau
      this._pxIsoBox(ctx, 18, 16, 4, 2, 4, '#ffffff', '#e2e8f0', '#cbd5e1');
      this._pxIsoBox(ctx, 30, 12, 4, 2, 4, '#ffffff', '#e2e8f0', '#cbd5e1');
      // Bàn họp xanh nhạt ở giữa
      this._pxIsoBox(ctx, 26, 22, 14, 7, 6, '#bae6fd', '#7dd3fc', '#38bdf8');
      // Tài liệu trên bàn
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(22, 15, 6, 3);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(24, 16, 2, 1);
      // 2 ghế đôn phía trước
      this._pxIsoBox(ctx, 22, 30, 4, 2, 4, '#ffffff', '#e2e8f0', '#cbd5e1');
      this._pxIsoBox(ctx, 34, 26, 4, 2, 4, '#ffffff', '#e2e8f0', '#cbd5e1');
    });
  }

  // ================= 9. TỦ TRƯNG BÀY CÚP GOTY =================
  getTrophyCabinetSprite(trophyCount = 0) {
    const count = Math.min(5, Math.max(0, trophyCount));
    return this._make(`trophy_cab_${count}`, 36, 28, (ctx) => {
      this._pxIsoBox(ctx, 18, 23, 14, 7, 10, '#d97706', '#b45309', '#78350f');
      for (let i = 0; i < count; i++) {
        const tx = 10 + i * 4;
        const ty = 7 + i * 1;
        ctx.fillStyle = O;
        ctx.fillRect(tx - 1, ty - 1, 5, 7);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(tx, ty, 3, 4);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(tx, ty, 1, 2);
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(tx + 1, ty + 4, 1, 2);
      }
    });
  }

  // ================= 10. NGỌN LỬA PIXEL 3 KHUNG HÌNH (ON FIRE) =================
  // Sprite 34x46, đáy ngọn lửa ở y=43. Vẽ tại (chairX - 17, chairY - 42).
  getFireSprite(frame = 0) {
    const f = ((frame % 3) + 3) % 3;
    return this._make(`fire3_${f}`, 34, 46, (ctx) => {
      const W = 34;
      const base = 43;
      const tongue = (x, cx, hgt, wid) => {
        const d = Math.abs(x - cx) / wid;
        return d >= 1 ? 0 : Math.round(hgt * (1 - d * d));
      };
      const sway = f === 0 ? 0 : f === 1 ? -1 : 1;
      const heights = [];
      for (let x = 0; x < W; x++) {
        heights.push(Math.max(
          tongue(x, 17 + sway, 42 - f, 7),
          tongue(x, 11 - sway, 33 + f, 6),
          tongue(x, 23 + sway, 35 - f * 2, 6),
          tongue(x, 5 + sway, 22 + f * 2, 5),
          tongue(x, 29 - sway, 24 - f * 2, 5),
          tongue(x, 17, 22, 15)
        ));
      }
      // viền đỏ sẫm
      ctx.fillStyle = '#7f1d1d';
      for (let x = 0; x < W; x++) {
        if (heights[x] > 0) ctx.fillRect(x, base - heights[x] - 1, 1, heights[x] + 1);
      }
      const layer = (inset, color) => {
        ctx.fillStyle = color;
        for (let x = inset; x < W - inset; x++) {
          const h = heights[x] - inset * 3;
          if (h > 0) ctx.fillRect(x, base - h, 1, h - inset);
        }
      };
      layer(0, '#dc2626');
      layer(2, '#f97316');
      layer(4, '#fde047');
      layer(6, '#fffbeb');
      // tàn lửa bay
      ctx.fillStyle = '#fde047';
      const sp = [[4, 14], [29, 18], [15, 3]];
      for (let k = 0; k < 3; k++) {
        const q = sp[(f + k) % 3];
        ctx.fillRect(q[0], q[1] - k * 3, 1, 1);
      }
    });
  }
}
