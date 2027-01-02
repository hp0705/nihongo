/**
 * js/audio.js — Phát mp3 giọng Nhật chuẩn, dự phòng Web Speech API khi thiếu file, cộng SFX nhẹ.
 */

export class AudioPlayer {
  constructor(praiseData) {
    this.praiseData = praiseData || { praise: [], encourage: [] };
    this.current = null;
    this.ctx = null;
  }

  unlock() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx && !this.ctx) this.ctx = new Ctx();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    } catch { /* bỏ qua */ }
  }

  stop() {
    if (this.current) {
      try { this.current.pause(); this.current.currentTime = 0; } catch { /* bỏ qua */ }
      this.current = null;
    }
    try { window.speechSynthesis?.cancel(); } catch { /* bỏ qua */ }
  }

  playFile(path, fallbackText = '') {
    return new Promise((resolve) => {
      this.stop();
      if (!path) return this.speak(fallbackText).then(resolve);
      const a = new Audio(path);
      this.current = a;
      let done = false;
      const finish = () => { if (!done) { done = true; if (this.current === a) this.current = null; resolve(); } };
      const fallback = () => { if (!done) this.speak(fallbackText).then(finish); };
      a.onended = finish;
      a.onerror = fallback;
      const p = a.play();
      if (p?.catch) p.catch(fallback);
    });
  }

  speak(text) {
    return new Promise((resolve) => {
      if (!text || !('speechSynthesis' in window)) return resolve();
      let done = false;
      const finish = () => { if (!done) { done = true; clearTimeout(t); resolve(); } };
      const t = setTimeout(finish, 3000);
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ja-JP';
        u.rate = 0.88;
        const ja = (speechSynthesis.getVoices?.() || []).find(v => v.lang?.startsWith('ja'));
        if (ja) u.voice = ja;
        u.onend = finish;
        u.onerror = finish;
        speechSynthesis.speak(u);
      } catch { finish(); }
    });
  }

  playKana(item) {
    return this.playFile(item?.audio, item?.reading_kana || item?.char || '');
  }

  async playPraise() {
    const list = this.praiseData.praise || [];
    if (!list.length) return null;
    const pick = list[Math.floor(Math.random() * list.length)];
    await this.playFile(pick.audio, pick.text);
    return pick;
  }

  async playEncourage() {
    const list = this.praiseData.encourage || [];
    if (!list.length) return null;
    const pick = list[Math.floor(Math.random() * list.length)];
    await this.playFile(pick.audio, pick.text);
    return pick;
  }

  playSfx(type) {
    try {
      this.unlock();
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      if (type === 'click') {
        osc.frequency.setValueAtTime(520, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.start(now); osc.stop(now + 0.06);
      } else if (type === 'pop') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now); osc.stop(now + 0.09);
      } else if (type === 'correct') {
        osc.frequency.setValueAtTime(523, now);
        osc.frequency.setValueAtTime(659, now + 0.09);
        osc.frequency.setValueAtTime(784, now + 0.18);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.start(now); osc.stop(now + 0.36);
      } else if (type === 'wrong') {
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.setValueAtTime(210, now + 0.08);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now); osc.stop(now + 0.18);
      }
    } catch { /* bỏ qua */ }
  }
}
