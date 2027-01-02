/**
 * js/screens/katakana.js — Tab Katakana (71 chữ: 46 cơ bản + 25 biến âm) từ dữ liệu old/.
 */

import { loadKataData, loadExtraStrokes } from '../data_extra.js';
import { renderTabsHtml, bindTabs } from './tabs.js';
import { runListen } from '../games/listen.js';
import { runBubble } from '../games/bubble.js';
import { runWrite } from '../writing/write.js';

const KATA_GROUPS = [
  { id: 'K1', title: 'Hàng ア' }, { id: 'K2', title: 'Hàng カ' }, { id: 'K3', title: 'Hàng サ' },
  { id: 'K4', title: 'Hàng タ' }, { id: 'K5', title: 'Hàng ナ' }, { id: 'K6', title: 'Hàng ハ' },
  { id: 'K7', title: 'Hàng マ' }, { id: 'K8', title: 'Hàng ヤ' }, { id: 'K9', title: 'Hàng ラ' },
  { id: 'K10', title: 'Hàng ワ・ン' }, { id: 'K11', title: 'Biến âm ガ' }, { id: 'K12', title: 'Biến âm ザ' },
  { id: 'K13', title: 'Biến âm ダ' }, { id: 'K14', title: 'Biến âm バ' }, { id: 'K15', title: 'Biến âm パ' }
];

function runKataCards({ root, items, audio, onBack }) {
  let idx = 0;

  function show() {
    if (idx < 0) idx = 0;
    if (idx >= items.length) return onBack();
    const k = items[idx];
    const a = k.anchor;
    root.innerHTML = `
      <div class="screen learn-screen">
        <div class="top-bar">
          <button class="icon-btn" id="btn-kc-back" aria-label="Quay lại">◀</button>
          <div class="game-heading">🚀 Thẻ ${idx + 1}/${items.length}</div>
          <div class="step-spacer"></div>
        </div>
        <div class="card learn-card">
          <div class="learn-char vocab-word-big">${k.char}</div>
          <div class="kata-pair">Giống chữ <strong>${k.hira_char}</strong> · <span>${k.romaji}</span></div>
          <div class="learn-romaji">${k.vi_hint || ''}</div>
          ${a ? `
            <button class="anchor-pill" id="btn-kc-anchor" aria-label="Nghe từ ${a.word}">
              <span class="anchor-emoji">${a.emoji || '✨'}</span>
              <span><strong>${a.word}</strong> (${a.vi})</span>
              <span>🔊</span>
            </button>
          ` : ''}
          <div class="vocab-audio-row">
            <button class="soft-btn" id="btn-kc-listen">🔊 Nghe</button>
          </div>
          <div class="card-nav-row">
            <button class="soft-btn" id="btn-kc-prev" ${idx === 0 ? 'disabled' : ''}>◀ Trước</button>
            <button class="big-btn primary" id="btn-kc-next">${idx === items.length - 1 ? 'Xong nhóm! ✓' : 'Chữ tiếp ➔'}</button>
          </div>
        </div>
      </div>
    `;

    const speak = () => audio.playKana(k);
    root.querySelector('#btn-kc-back').onclick = onBack;
    root.querySelector('#btn-kc-listen').onclick = speak;
    const anchorBtn = root.querySelector('#btn-kc-anchor');
    if (anchorBtn && a) anchorBtn.onclick = () => audio.playFile(a.audio_normal, a.word);
    root.querySelector('#btn-kc-prev').onclick = () => { if (idx > 0) { audio.playSfx('click'); idx--; show(); } };
    root.querySelector('#btn-kc-next').onclick = () => { audio.playSfx('click'); idx++; show(); };
    setTimeout(speak, 200);
  }

  show();
}

export async function renderKatakana({ root, audio, storage, onSwitchTab }) {
  root.innerHTML = `
    <div class="screen home-screen">
      ${renderTabsHtml('katakana')}
      <div class="card" style="text-align:center;">Đang tải 71 chữ Katakana...</div>
    </div>
  `;
  bindTabs(root, 'katakana', audio, onSwitchTab);

  let list = [];
  let extraStrokes = {};
  try {
    const [data, strokes] = await Promise.all([loadKataData(), loadExtraStrokes()]);
    list = data.list;
    extraStrokes = strokes;
  } catch (e) {
    root.querySelector('.card').textContent = `Lỗi tải Katakana: ${e.message}`;
    return;
  }

  const byId = Object.fromEntries(list.map(k => [k.id, k]));
  const back = () => renderKatakana({ root, audio, storage, onSwitchTab });

  root.innerHTML = `
    <div class="screen home-screen">
      ${renderTabsHtml('katakana')}
      <section class="card">
        <h2 class="step2-title">🚀 Katakana · 71 chữ</h2>
        <p class="sub">46 chữ cơ bản + 25 biến âm — lưu sẵn để bé học sau Hiragana. Chạm chữ để nghe âm.</p>
        <div class="vocab-stages">
          ${KATA_GROUPS.map(g => {
            const items = list.filter(k => k.lesson === g.id);
            return `
              <div class="vocab-stage-card">
                <div class="vs-head">
                  <strong>${g.title}</strong>
                  <span class="vs-count">${items.length} chữ</span>
                </div>
                <div class="char-chips">
                  ${items.map(k => `
                    <button class="char-chip" data-id="${k.id}" aria-label="Nghe chữ ${k.char}">
                      <strong>${k.char}</strong>
                      <small>${k.romaji}</small>
                    </button>
                  `).join('')}
                </div>
                <div class="group-actions-4">
                  <button class="soft-btn vs-btn" data-mode="cards" data-group="${g.id}">📇 Học thẻ</button>
                  <button class="soft-btn vs-btn" data-mode="listen" data-group="${g.id}">👂 Nghe chọn</button>
                  <button class="soft-btn vs-btn" data-mode="bubble" data-group="${g.id}">🎈 Bong bóng</button>
                  <button class="soft-btn vs-btn vs-primary" data-mode="write" data-group="${g.id}">✍️ Tập viết</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    </div>
  `;

  bindTabs(root, 'katakana', audio, onSwitchTab);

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
      const items = list.filter(k => k.lesson === btn.dataset.group);
      const mode = btn.dataset.mode;
      if (mode === 'cards') {
        runKataCards({ root, items, audio, onBack: back });
      } else if (mode === 'listen') {
        const ok = await runListen({ root, targets: items, allKana: list, audio, storage, onBack: back });
        if (ok) { await audio.playPraise(); back(); }
      } else if (mode === 'bubble') {
        const ok = await runBubble({ root, targets: items, allKana: list, audio, storage, onBack: back });
        if (ok) { await audio.playPraise(); back(); }
      } else if (mode === 'write') {
        runWrite({ root, kanaList: items, strokes: extraStrokes, audio, storage, onDone: back, onBack: back });
      }
    };
  });
}
