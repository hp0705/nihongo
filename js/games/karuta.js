/**
 * js/games/karuta.js — Trò "Đấu Karuta với Bé Mây": nghe âm và chạm đúng thẻ trước Bé Mây.
 */

const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

export function runKaruta({ root, targets, allKana, audio, storage, onBack }) {
  return new Promise((resolve) => {
    const queue = shuffle(targets);
    let idx = 0;
    let meScore = 0;
    let mayScore = 0;
    let botTimer = null;
    let exited = false;
    const stopTimer = () => { if (botTimer) clearTimeout(botTimer); botTimer = null; };

    function show() {
      stopTimer();
      if (exited) return;
      if (idx >= queue.length) return resolve(true);

      const target = queue[idx];
      const extras = shuffle(allKana.filter(k => k.id !== target.id && !targets.some(t => t.id === k.id)));
      const board = shuffle([target, ...targets.filter(t => t.id !== target.id), ...extras].slice(0, 5));
      let over = false;
      let firstWrong = false;

      root.innerHTML = `
        <div class="screen game-screen">
          <div class="top-bar">
            <button class="icon-btn" id="btn-k-back" aria-label="Quay lại">◀</button>
            <div class="karuta-score">🧒 <strong>${meScore}</strong> · VS · ☁️ <strong>${mayScore}</strong></div>
            <button class="icon-btn" id="btn-k-hear" aria-label="Nghe lại">🔊</button>
          </div>
          <div class="card karuta-board">
            <p class="prompt">Chạm nhanh thẻ chữ vừa nghe trước Bé Mây nhé!</p>
            ${target.meaning_vi ? `<div class="meaning-pill">${target.emoji || ''} ${target.meaning_vi}</div>` : ''}
            <div class="karuta-grid">
              ${board.map(k => `
                <button class="karuta-card" data-id="${k.id}">
                  <span class="karuta-char">${k.char}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      `;

      const speak = () => audio.playKana(target);
      root.querySelector('#btn-k-back').onclick = () => { exited = true; stopTimer(); if (onBack) onBack(); resolve(false); };
      root.querySelector('#btn-k-hear').onclick = speak;

      botTimer = setTimeout(async () => {
        if (over || exited) return;
        over = true;
        mayScore++;
        const right = root.querySelector(`.karuta-card[data-id="${target.id}"]`);
        if (right) right.classList.add('hint-blink');
        audio.playSfx('wrong');
        storage.recordStat(target.id, false);
        await audio.playEncourage();
        setTimeout(() => { idx++; show(); }, 600);
      }, 6500);

      root.querySelectorAll('.karuta-card').forEach(btn => {
        btn.onclick = async () => {
          if (over || exited) return;
          if (btn.dataset.id === target.id) {
            over = true;
            stopTimer();
            meScore++;
            btn.classList.add('correct');
            audio.playSfx('correct');
            storage.recordStat(target.id, !firstWrong);
            await audio.playPraise();
            setTimeout(() => { idx++; show(); }, 350);
          } else {
            firstWrong = true;
            audio.playSfx('wrong');
            btn.classList.remove('shake');
            void btn.offsetWidth;
            btn.classList.add('shake');
          }
        };
      });

      setTimeout(speak, 200);
    }

    show();
  });
}
