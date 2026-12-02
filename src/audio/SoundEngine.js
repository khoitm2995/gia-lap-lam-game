// src/audio/SoundEngine.js

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterVolume = 0.22;
    this.lastTickTime = 0;
    this._bindUnlock();
  }

  // Mở khóa AudioContext ngay lần click hoặc nhấn phím đầu tiên
  _bindUnlock() {
    const unlock = () => {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _canPlay() {
    if (this.muted || !this.ctx) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }

  // Phát 1 nốt đơn với envelope 8-bit sắc gọn
  _tone(freq, startOffset, duration, type = 'square', vol = 0.35, slideTo = null) {
    const now = this.ctx.currentTime + startOffset;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    const peak = Math.max(0.001, vol * this.masterVolume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  // Kênh White Noise tạo tiếng trống snare / lỗi vỡ bong bóng
  _noise(startOffset, duration, vol = 0.25) {
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const now = this.ctx.currentTime + startOffset;
    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = buffer;

    gain.gain.setValueAtTime(vol * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  // 1. Âm thanh click nút UI ngắn gọn
  playClickUI() {
    if (!this._canPlay()) return;
    this._tone(660, 0, 0.045, 'square', 0.25, 880);
  }

  // 2. Tiếng pop nhẹ khi nhân viên sinh điểm (chống spam: tối đa 1 lần / 280ms)
  playPointTick() {
    if (!this._canPlay()) return;
    const now = performance.now();
    if (now - this.lastTickTime < 280) return;
    this.lastTickTime = now;
    const freq = 520 + Math.random() * 260;
    this._tone(freq, 0, 0.035, 'triangle', 0.16);
  }

  // 3. Tiếng click Bong bóng Ý tưởng (Arpeggio tăng dần cực bắt tai)
  playBubbleClick(kind) {
    if (!this._canPlay()) return;
    if (kind === 'red_crisis') {
      // Dập tắt sự cố thành công: hợp âm Power-Up 4 nốt
      [440, 554.37, 659.25, 880].forEach((f, i) => this._tone(f, i * 0.045, 0.09, 'square', 0.38));
    } else if (kind === 'idea_yellow') {
      // Bóng đèn sáng tạo: C5 -> E5 -> G5 -> C6
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this._tone(f, i * 0.04, 0.10, 'square', 0.35));
    } else {
      // Kỹ thuật / Mỹ thuật: D5 -> F#5 -> A5
      [587.33, 739.99, 880].forEach((f, i) => this._tone(f, i * 0.045, 0.09, 'triangle', 0.45));
    }
  }

  // 4. Bỏ lỡ Bong bóng Khủng hoảng đỏ
  playCrisisFail() {
    if (!this._canPlay()) return;
    this._tone(240, 0, 0.14, 'sawtooth', 0.4, 150);
    this._tone(150, 0.12, 0.22, 'sawtooth', 0.4, 85);
    this._noise(0.05, 0.18, 0.25);
  }

  // 5. Tiền về / Mua Dev Kit (Kiểu đồng xu 8-bit B5 -> E6)
  playCash() {
    if (!this._canPlay()) return;
    this._tone(987.77, 0, 0.07, 'square', 0.32);
    this._tone(1318.51, 0.07, 0.20, 'square', 0.32);
  }

  // 6. Nhân viên chạy tới Duyệt Đề xuất (Chuông RPG "!")
  playPitchAlert() {
    if (!this._canPlay()) return;
    this._tone(783.99, 0, 0.07, 'square', 0.32);
    this._tone(1046.5, 0.08, 0.14, 'square', 0.32);
  }

  // 7. Công bố điểm Review 4 Tạp chí (Biến đổi giai điệu theo Metascore)
  playReviewScore(metascore) {
    if (!this._canPlay()) return;
    // 3 tiếng nhịp hồi hộp (drumroll)
    [0, 0.12, 0.24].forEach(t => this._noise(t, 0.05, 0.22));

    if (metascore >= 8.5) {
      // Siêu phẩm: Hợp âm trưởng sáng rực rỡ
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this._tone(f, 0.36 + i * 0.06, 0.22, 'square', 0.38);
      });
      this._tone(261.63, 0.36, 0.55, 'triangle', 0.45);
    } else if (metascore >= 6.5) {
      // Khá ổn: 3 nốt lên nhẹ
      [440, 554.37, 659.25].forEach((f, i) => this._tone(f, 0.36 + i * 0.07, 0.18, 'triangle', 0.42));
    } else {
      // Bom xịt: Giai điệu tụt dốc kinh điển (Sad Trombone 8-bit)
      [392.0, 369.99, 349.23, 329.63].forEach((f, i) => {
        this._tone(f, 0.36 + i * 0.16, i === 3 ? 0.42 : 0.15, 'sawtooth', 0.32, i === 3 ? 290 : null);
      });
    }
  }

  // 8. Lễ trao giải Game Of The Year (Bản nhạc Fanfare 8-bit 2 bè)
  playGOTYFanfare(playerWon) {
    if (!this._canPlay()) return;
    if (playerWon) {
      // Bè giai điệu chính (Square wave)
      const melody = [
        [523.25, 0.00, 0.12], [523.25, 0.13, 0.12], [523.25, 0.26, 0.12],
        [659.25, 0.40, 0.24], [783.99, 0.66, 0.16], [659.25, 0.84, 0.12],
        [1046.5, 0.98, 0.55]
      ];
      for (const [f, t, d] of melody) this._tone(f, t, d, 'square', 0.36);

      // Bè trầm hòa âm (Triangle wave)
      const bass = [
        [130.81, 0.00, 0.36], [174.61, 0.40, 0.24],
        [196.00, 0.66, 0.30], [261.63, 0.98, 0.55]
      ];
      for (const [f, t, d] of bass) this._tone(f, t, d, 'triangle', 0.48);

      // Nhịp trống cổ vũ
      [0.0, 0.26, 0.40, 0.98].forEach(t => this._noise(t, 0.06, 0.22));
    } else {
      // Không đạt giải: Hợp âm kết năm trang trọng ngắn
      [392.0, 493.88, 587.33].forEach((f, i) => this._tone(f, i * 0.08, 0.25, 'triangle', 0.35));
    }
  }
}