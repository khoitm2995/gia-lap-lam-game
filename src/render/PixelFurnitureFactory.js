// src/render/PixelFurnitureFactory.js (v3.4 — Bộ Sprite Nội thất Pixel Art 2.5D chuẩn Kairosoft)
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

  // ================= 1. BÀN LÀM VIỆC + MÁY TÍNH + BÀN PHÍM =================
  getDeskSprite(eraIdx = 0, deptColor = '#38bdf8', screenOn = true, blink = false) {
    const isRetro = eraIdx <= 2;
    const key = `desk_${isRetro ? 'crt' : 'lcd'}_${deptColor}_${screenOn ? 1 : 0}_${blink ? 1 : 0}`;
    return this._make(key, 44, 38, (ctx) => {
      // Bóng đổ dưới chân bàn
      this._pxDiamond(ctx, 22, 31, 16, 7, 'rgba(15, 23, 42, 0.18)');

      // Chân bàn & hộc tủ dưới mặt bàn
      // Chân trái
      ctx.fillStyle = O;
      ctx.fillRect(8, 21, 4, 10);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(9, 22, 2, 8);

      // Hộc tủ ngăn kéo bên phải (đặc trưng bàn Kairosoft)
      this._pxIsoBox(ctx, 27, 29, 8, 4, 9, '#cbd5e1', '#94a3b8', '#64748b');
      // Tay nắm ngăn kéo
      ctx.fillStyle = '#334155';
      ctx.fillRect(22, 24, 3, 1);
      ctx.fillRect(22, 27, 3, 1);

      // Mặt bàn rộng sáng màu (bo góc pixel)
      this._pxIsoBox(ctx, 21, 21, 16, 8, 3, '#f8fafc', '#cbd5e1', '#94a3b8');

      // Dải màu nhận diện phòng ban ở mép bàn
      ctx.fillStyle = deptColor;
      ctx.fillRect(10, 21, 6, 2);

      // Bàn phím & chuột trên mặt bàn
      ctx.fillStyle = '#475569';
      ctx.fillRect(20, 17, 7, 3);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(21, 17, 5, 2);
      ctx.fillStyle = '#334155';
      ctx.fillRect(29, 19, 2, 2); // Chuột

      // Màn hình máy tính (đặt lệch trái trên mặt bàn, quay mặt về phía nhân viên ngồi bên phải)
      const scrColor = screenOn
        ? (blink ? '#7dd3fc' : '#38bdf8')
        : '#1e293b';

      if (isRetro) {
        // Màn hình CRT cổ điển dày dặn
        this._pxIsoBox(ctx, 16, 15, 6, 4, 8, '#e2e8f0', '#cbd5e1', '#94a3b8');
        ctx.fillStyle = O;
        ctx.fillRect(15, 8, 7, 7);
        ctx.fillStyle = scrColor;
        ctx.fillRect(16, 9, 5, 5);
        if (screenOn) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(17, 10, 2, 1);
        }
      } else {
        // Màn hình phẳng LCD hiện đại + chân đế
        ctx.fillStyle = O;
        ctx.fillRect(14, 14, 4, 3);
        ctx.fillStyle = '#334155';
        ctx.fillRect(11, 5, 11, 10);
        ctx.fillStyle = O;
        ctx.strokeStyle = O;
        ctx.fillRect(10, 4, 13, 1);
        ctx.fillRect(10, 14, 13, 1);
        ctx.fillRect(10, 4, 1, 11);
        ctx.fillRect(22, 4, 1, 11);
        ctx.fillStyle = scrColor;
        ctx.fillRect(12, 6, 9, 7);
        if (screenOn) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(13, 7, 4, 1);
          ctx.fillRect(13, 9, 6, 1);
        }
      }
    });
  }

  // ================= 2. GHẾ XOAY VĂN PHÒNG CÓ BÁNH XE =================
  getChairSprite(color = '#dc2626') {
    return this._make(`chair_${color}`, 18, 22, (ctx) => {
      // Bóng & bánh xe ghế xoay
      ctx.fillStyle = 'rgba(15,23,42,0.22)';
      ctx.fillRect(4, 17, 10, 3);
      ctx.fillStyle = O;
      ctx.fillRect(8, 13, 2, 5);
      ctx.fillRect(5, 17, 8, 2);
      ctx.fillStyle = '#475569';
      ctx.fillRect(6, 17, 2, 1);
      ctx.fillRect(10, 17, 2, 1);

      // Đệm ghế ngồi
      this._pxIsoBox(ctx, 9, 14, 6, 3, 2, color, '#991b1b', '#7f1d1d');

      // Tựa lưng ghế
      ctx.fillStyle = O;
      ctx.fillRect(10, 3, 6, 10);
      ctx.fillStyle = color;
      ctx.fillRect(11, 4, 4, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(11, 4, 2, 6);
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
  getFireSprite(frame = 0) {
    const f = frame % 3;
    return this._make(`fire_${f}`, 26, 34, (ctx) => {
      const shift = f === 0 ? 0 : f === 1 ? -1 : 1;
      // Lớp đỏ ngoài
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(5, 16, 16, 14);
      ctx.fillRect(7 + shift, 10, 12, 10);
      ctx.fillRect(9 - shift, 5, 8, 8);
      ctx.fillRect(11 + shift, 2, 4, 5);
      // Lớp cam giữa
      ctx.fillStyle = '#f97316';
      ctx.fillRect(7, 18, 12, 11);
      ctx.fillRect(9 + shift, 12, 8, 9);
      ctx.fillRect(11, 7, 4, 7);
      // Lõi vàng sáng
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(9, 21, 8, 7);
      ctx.fillRect(11 - shift, 16, 4, 6);
    });
  }
}