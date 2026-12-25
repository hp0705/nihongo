/**
 * js/screens/home.js — Màn hình 1: Trang chủ (Bài hôm nay, chọn ngày học/ôn, mở Tập viết, đổi ảnh nền).
 */

import { compressImageFile } from '../storage.js';

export function renderHome({ root, schedule, kanaById, getDayItems, storage, audio, onStartDay, onOpenWrite, onBgChange }) {
  const curDayNum = storage.state.currentDay || 1;
  const day = schedule.find(d => d.day === curDayNum) || schedule[0];
  const dayItems = getDayItems(day);
  const doneCount = storage.state.completedDays.length;
  const hasBg = !!storage.getBgImage();

  root.innerHTML = `
    <div class="screen home-screen">
      <header class="card home-header">
        <div>
          <h1>🌸 Hiragana của Bé Mây</h1>
          <p class="sub">Đã xong <strong>${doneCount}/${schedule.length}</strong> ngày · 2 ngày học, 1 ngày ôn</p>
        </div>
        <div class="home-header-actions">
          <label class="chip-btn" for="bg-file-input">🖼️ Nền</label>
          <input id="bg-file-input" type="file" accept="image/*" hidden />
          ${hasBg ? '<button class="chip-btn" id="btn-bg-reset" aria-label="Bỏ ảnh nền">↺</button>' : ''}
        </div>
      </header>

      <section class="card today-card">
        <span class="day-badge ${day.type === 'review' ? 'is-review' : ''}">
          ${day.type === 'review' ? '🔄 Ngày ôn tập' : '✨ Ngày học mới'} · Ngày ${day.day}
        </span>
        <h2>${day.title}</h2>
        <div class="today-chars">
          ${dayItems.map(k => `
            <button class="mini-kana" data-id="${k.id}" aria-label="Nghe chữ ${k.char}">
              <img src="${k.art}" alt="${k.char} - ${k.image_vi}" />
              <span>${k.image_vi}</span>
            </button>
          `).join('')}
        </div>
        <button class="big-btn primary" id="btn-start-today">▶ Bắt đầu bài hôm nay</button>
        <div class="quick-row">
          <button class="soft-btn" id="btn-go-write">✍️ Tập viết</button>
          <a class="soft-btn" href="art/preview.html">🎨 46 hình</a>
        </div>
      </section>

      <section class="card days-card">
        <h3>📅 Lộ trình 30 ngày</h3>
        <div class="days-grid">
          ${schedule.map(d => {
            const isDone = storage.state.completedDays.includes(d.day);
            const isCur = d.day === day.day;
            return `<button class="day-pill ${d.type === 'review' ? 'review' : ''} ${isDone ? 'done' : ''} ${isCur ? 'current' : ''}" data-day="${d.day}">
              ${isDone ? '✓' : d.day}
            </button>`;
          }).join('')}
        </div>
      </section>
    </div>
  `;

  root.querySelectorAll('.mini-kana').forEach(btn => {
    btn.onclick = () => {
      audio.unlock();
      audio.playSfx('click');
      audio.playKana(kanaById[btn.dataset.id]);
    };
  });

  root.querySelector('#btn-start-today').onclick = () => {
    audio.unlock();
    audio.playSfx('click');
    onStartDay(day);
  };

  root.querySelector('#btn-go-write').onclick = () => {
    audio.unlock();
    audio.playSfx('click');
    onOpenWrite(dayItems);
  };

  root.querySelectorAll('.day-pill').forEach(btn => {
    btn.onclick = () => {
      audio.playSfx('click');
      storage.setCurrentDay(Number(btn.dataset.day));
      renderHome({ root, schedule, kanaById, getDayItems, storage, audio, onStartDay, onOpenWrite, onBgChange });
    };
  });

  root.querySelector('#bg-file-input').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      storage.setBgImage(dataUrl);
      onBgChange();
      renderHome({ root, schedule, kanaById, getDayItems, storage, audio, onStartDay, onOpenWrite, onBgChange });
    } catch { /* bỏ qua ảnh lỗi */ }
  };

  const resetBtn = root.querySelector('#btn-bg-reset');
  if (resetBtn) {
    resetBtn.onclick = () => {
      storage.setBgImage(null);
      onBgChange();
      renderHome({ root, schedule, kanaById, getDayItems, storage, audio, onStartDay, onOpenWrite, onBgChange });
    };
  }
}
