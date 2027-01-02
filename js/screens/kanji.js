/**
 * js/screens/kanji.js — Tab Kanji Lớp 1 (80 chữ MEXT, 16 bài J1–J16) từ dữ liệu old/.
 */

import { loadKanjiData, loadExtraStrokes } from '../data_extra.js';
import { renderTabsHtml, bindTabs } from './tabs.js';
import { runListen } from '../games/listen.js';
import { runKaruta } from '../games/karuta.js';
import { runWrite } from '../writing/write.js';

const KANJI_GROUPS = [
  { id: 'J1', title: 'Số đếm 1–5' }, { id: 'J2', title: 'Số đếm 6–10' },
  { id: 'J3', title: 'Trăm · Nghìn · Năm' }, { id: 'J4', title: 'Mặt trời · Trăng · Lửa' },
  { id: 'J5', title: 'Núi · Sông · Ruộng' }, { id: 'J6', title: 'Trời · Mưa · Thời tiết' },
  { id: 'J7', title: 'Hoa · Cỏ · Rừng' }, { id: 'J8', title: 'Động vật & Sự sống' },
  { id: 'J9', title: 'Con người & Gia đình' }, { id: 'J10', title: 'Cơ thể bé' },
  { id: 'J11', title: 'Vị trí & Phương hướng' }, { id: 'J12', title: 'Lớn nhỏ & Màu sắc' },
  { id: 'J13', title: 'Trường học & Sách chữ' }, { id: 'J14', title: 'Đồ vật & Âm thanh' },
  { id: 'J15', title: 'Hành động hằng ngày' }, { id: 'J16', title: 'Thời gian & Phố phường' }
];

function runKanjiCards({ root, items, audio, onBack }) {
  let idx = 0;

  function show() {
    if (idx < 0) idx = 0;
    if (idx >= items.length) return onBack();
    const kj = items[idx];
    root.innerHTML = `
      <div class="screen learn-screen">
        <div class="top-bar">
          <button class="icon-btn" id="btn-kjc-back" aria-label="Quay lại">◀</button>
          <div class="game-heading">🏯 Thẻ ${idx + 1}/${items.length}</div>
          <div class="step-spacer"></div>
        </div>
        <div class="card learn-card">
          <div class="vocab-emoji-big">${kj.emoji || '🏯'}</div>
          <div class="learn-char vocab-word-big">${kj.char}</div>
          <div class="learn-image-name">${kj.meaning_vi}</div>
          <div class="kanji-meta">
            <span><strong>${kj.reading_display || kj.reading_kana}</strong> (${kj.romaji})</span>
            <span>Kun: ${kj.kun || '—'} · On: ${kj.on || '—'}</span>
          </div>
          ${kj.story_vi ? `<p class="kanji-story">💡 ${kj.story_vi}</p>` : ''}
          ${kj.example_kanji ? `<div class="kanji-example">Ví dụ: <strong>${kj.example_kanji}</strong> (${kj.example_word}) — ${kj.example_vi}</div>` : ''}
          <div class="vocab-audio-row">
            <button class="soft-btn" id="btn-kjc-listen">🔊 Nghe</button>
          </div>
          <div class="card-nav-row">
            <button class="soft-btn" id="btn-kjc-prev" ${idx === 0 ? 'disabled' : ''}>◀ Trước</button>
            <button class="big-btn primary" id="btn-kjc-next">${idx === items.length - 1 ? 'Xong nhóm! ✓' : 'Chữ tiếp ➔'}</button>
          </div>
        </div>
      </div>
    `;

    const speak = () => audio.playKana(kj);
    root.querySelector('#btn-kjc-back').onclick = onBack;
    root.querySelector('#btn-kjc-listen').onclick = speak;
    root.querySelector('#btn-kjc-prev').onclick = () => { if (idx > 0) { audio.playSfx('click'); idx--; show(); } };
    root.querySelector('#btn-kjc-next').onclick = () => { audio.playSfx('click'); idx++; show(); };
    setTimeout(speak, 200);
  }

  show();
}

export async function renderKanji({ root, audio, storage, onSwitchTab }) {
  root.innerHTML = `
    <div class="screen home-screen">
      ${renderTabsHtml('kanji')}
      <div class="card" style="text-align:center;">Đang tải 80 chữ Kanji Lớp 1...</div>
    </div>
  `;
  bindTabs(root, 'kanji', audio, onSwitchTab);

  let list = [];
  let extraStrokes = {};
  try {
    const [kanji, strokes] = await Promise.all([loadKanjiData(), loadExtraStrokes()]);
    list = kanji;
    extraStrokes = strokes;
  } catch (e) {
    root.querySelector('.card').textContent = `Lỗi tải Kanji: ${e.message}`;
    return;
  }

  const byId = Object.fromEntries(list.map(kj => [kj.id, kj]));
  const back = () => renderKanji({ root, audio, storage, onSwitchTab });

  root.innerHTML = `
    <div class="screen home-screen">
      ${renderTabsHtml('kanji')}
      <section class="card">
        <h2 class="step2-title">🏯 Kanji Lớp 1 · 80 chữ</h2>
        <p class="sub">Đủ 80 chữ chuẩn lớp 1 Nhật Bản — lưu sẵn để bé học sau. Chạm chữ để nghe đọc.</p>
        <div class="vocab-stages">
          ${KANJI_GROUPS.map(g => {
            const items = list.filter(kj => kj.lesson === g.id);
            return `
              <div class="vocab-stage-card">
                <div class="vs-head">
                  <strong>${g.title}</strong>
                  <span class="vs-count">${items.length} chữ</span>
                </div>
                <div class="char-chips">
                  ${items.map(kj => `
                    <button class="char-chip kanji-chip" data-id="${kj.id}" aria-label="Nghe chữ ${kj.char} ${kj.meaning_vi}">
                      <strong>${kj.char}</strong>
                      <small>${kj.emoji || ''} ${kj.meaning_vi}</small>
                    </button>
                  `).join('')}
                </div>
                <div class="group-actions-4">
                  <button class="soft-btn vs-btn" data-mode="cards" data-group="${g.id}">📇 Học thẻ</button>
                  <button class="soft-btn vs-btn" data-mode="listen" data-group="${g.id}">👂 Nghe chọn</button>
                  <button class="soft-btn vs-btn" data-mode="karuta" data-group="${g.id}">🎴 Karuta</button>
                  <button class="soft-btn vs-btn vs-primary" data-mode="write" data-group="${g.id}">✍️ Tập viết</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    </div>
  `;

  bindTabs(root, 'kanji', audio, onSwitchTab);

  root.querySelectorAll('.char-chip').forEach(btn => {
    btn.onclick = () => {
      audio.unlock();
      audio.playSfx('click');
      audio.playKana(byId[btn.dataset.id]);
    };
  });

  root.querySelectorAll('.vs-btn').forEach(btn => {
    btn.onclick = async () => {
      audio.unlock();
      audio.playSfx('click');
      const items = list.filter(kj => kj.lesson === btn.dataset.group);
      const mode = btn.dataset.mode;
      if (mode === 'cards') {
        runKanjiCards({ root, items, audio, onBack: back });
      } else if (mode === 'listen') {
        const ok = await runListen({ root, targets: items, allKana: list, audio, storage, onBack: back });
        if (ok) { await audio.playPraise(); back(); }
      } else if (mode === 'karuta') {
        const ok = await runKaruta({ root, targets: items, allKana: list, audio, storage, onBack: back });
        if (ok) { await audio.playPraise(); back(); }
      } else if (mode === 'write') {
        runWrite({ root, kanaList: items, strokes: extraStrokes, audio, storage, onDone: back, onBack: back });
      }
    };
  });
}
