/**
 * js/games/word_builder.js — Trò "Ghép từ vựng" (Bước 2):
 * Xếp các viên gạch Hiragana thành từ hoàn chỉnh, tự gợi ý sau 2 lần chọn sai.
 */

const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
const wordAudio = (w, slow = false) => `old/${slow ? (w.audio?.slow || w.audio?.normal) : w.audio?.normal}`;

export function runWordBuilder({ root, words, allKanaChars, audio, onBack }) {
  return new Promise((resolve) => {
    const queue = shuffle(words).slice(0, 8);
    let idx = 0;

    function show() {
      if (idx >= queue.length) return resolve(true);
      const w = queue[idx];
      const reqChars = Array.from(w.word);
      const extras = shuffle(allKanaChars.filter(ch => !reqChars.includes(ch))).slice(0, Math.min(3, Math.max(2, 5 - reqChars.length)));
      const tiles = shuffle([
        ...reqChars.map((ch, i) => ({ tid: `r_${i}`, ch })),
        ...extras.map((ch, i) => ({ tid: `d_${i}`, ch }))
      ]);

      let slotIdx = 0;
      let wrong = 0;
      let done = false;

      root.innerHTML = `
        <div class="screen game-screen">
          <div class="top-bar">
            <button class="icon-btn" id="btn-wb-back" aria-label="Quay lại">◀</button>
            <div class="dots">${queue.map((_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'cur' : ''}"></i>`).join('')}</div>
            <button class="icon-btn" id="btn-wb-slow" aria-label="Nghe chậm">🐢</button>
          </div>
          <div class="card game-card">
            <div class="vocab-emoji-big">${w.emoji || '✨'}</div>
            <div class="learn-image-name">${w.vi}</div>
            <div class="learn-romaji">${w.romaji}</div>
            <button class="chip-btn" id="btn-wb-hear">🔊 Nghe từ</button>
            <div class="wb-slots">
              ${reqChars.map((_, i) => `<div class="wb-slot ${i === 0 ? 'active' : ''}" data-i="${i}">?</div>`).join('')}
            </div>
            <div class="wb-tray">
              ${tiles.map(t => `<button class="wb-tile" data-ch="${t.ch}">${t.ch}</button>`).join('')}
            </div>
          </div>
        </div>
      `;

      const speak = (slow = false) => audio.playFile(wordAudio(w, slow), w.word);
      root.querySelector('#btn-wb-back').onclick = () => { if (onBack) onBack(); resolve(false); };
      root.querySelector('#btn-wb-hear').onclick = () => speak(false);
      root.querySelector('#btn-wb-slow').onclick = () => speak(true);

      const slots = [...root.querySelectorAll('.wb-slot')];
      const tileBtns = [...root.querySelectorAll('.wb-tile')];

      tileBtns.forEach(btn => {
        btn.onclick = async () => {
          if (done || btn.disabled) return;
          const expected = reqChars[slotIdx];
          if (btn.dataset.ch === expected) {
            audio.playSfx('correct');
            btn.disabled = true;
            btn.classList.add('used');
            tileBtns.forEach(t => t.classList.remove('hint-blink'));
            slots[slotIdx].classList.remove('active');
            slots[slotIdx].classList.add('filled');
            slots[slotIdx].textContent = expected;
            slotIdx++;
            if (slotIdx >= reqChars.length) {
              done = true;
              await speak(false);
              await audio.playPraise();
              setTimeout(() => { idx++; show(); }, 400);
            } else {
              slots[slotIdx].classList.add('active');
            }
          } else {
            wrong++;
            audio.playSfx('wrong');
            btn.classList.remove('shake');
            void btn.offsetWidth;
            btn.classList.add('shake');
            if (wrong >= 2) {
              tileBtns.filter(t => !t.disabled && t.dataset.ch === expected).forEach(t => t.classList.add('hint-blink'));
            }
          }
        };
      });

      setTimeout(() => speak(false), 200);
    }

    show();
  });
}
