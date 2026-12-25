/**
 * js/storage.js — Lưu tiến độ ngày học, thống kê đúng/sai từng chữ và ảnh nền tùy chọn.
 * Không có tính năng khóa thời gian học.
 */

const KEY = 'may_hiragana_v1';

const defaultState = () => ({
  currentDay: 1,
  completedDays: [],
  stats: {}, // id -> { correct, wrong }
  bgImage: null
});

export class Storage {
  constructor() {
    this.state = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return { ...defaultState(), ...parsed, stats: parsed.stats || {}, completedDays: Array.isArray(parsed.completedDays) ? parsed.completedDays : [] };
    } catch {
      return defaultState();
    }
  }

  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state));
      return true;
    } catch {
      return false;
    }
  }

  recordStat(id, isCorrect) {
    const cur = this.state.stats[id] || { correct: 0, wrong: 0 };
    if (isCorrect) cur.correct += 1;
    else cur.wrong += 1;
    this.state.stats[id] = cur;
    this.save();
  }

  getWrongRate(id) {
    const s = this.state.stats[id];
    if (!s) return 0;
    return (s.wrong * 2) - s.correct;
  }

  markDayDone(day, totalDays = 30) {
    if (!this.state.completedDays.includes(day)) {
      this.state.completedDays.push(day);
    }
    if (day === this.state.currentDay && day < totalDays) {
      this.state.currentDay = day + 1;
    }
    this.save();
  }

  setCurrentDay(day) {
    this.state.currentDay = day;
    this.save();
  }

  setBgImage(dataUrl) {
    this.state.bgImage = dataUrl || null;
    return this.save();
  }

  getBgImage() {
    return this.state.bgImage;
  }
}

export function compressImageFile(file, maxSize = 1280, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được ảnh'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Định dạng ảnh không hợp lệ'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
