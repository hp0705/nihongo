/**
 * js/games/memory.js — Trò "Lật thẻ trí nhớ": ghép cặp chữ Hiragana và hình tượng SVG.
 */

const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

export function runMemory({ root, targets, allKana, audio, storage, onBack }) {
  return new Promise((resolve) => {
    const items = targets.slice(0, 5);
    const deck = shuffle([
      ...items.map(k => ({ uid: `c_${k.id}`, id: k.id, kind: 'char', k })),
      ...items.map(k => ({ uid: `a_${k.id}`, id: k.id, kind: 'art', k }))
    ]);

    let first = null;
    let locked = false;
    const matched = new Set();
    let timer = null;

    root.innerHTML = `
      <div class="screen game-screen">
        <div class="top-bar">
          <button class="icon-btn" id="btn-mem-back" aria-label="Quay lại">◀</button>
          <div class="game-heading">🃏 Lật thẻ trí nhớ</div>
          <div class="mem-score" id="mem-score">0/${items.length}</div>
        </div>
        <div class="card mem-card">
          <p class="prompt">Tìm cặp chữ và hình giống nhau nhé!</p>
          <div class="mem-grid ${deck.length <= 8 ? 'cols-4' : 'cols-5'}">
            ${deck.map((c, i) => `
              <button class="mem-tile" data-i="${i}" aria-label="Lật thẻ ${i + 1}">
                <span class="mem-back">🌸</span>
                <span class="mem-front">
                  ${c.kind === 'char'
                    ? `<strong class="mem-char">${c.k.char}</strong>`
                    : `<img src="${c.k.art}" alt="${c.k.image_vi}" /><small>${c.k.image_vi}</small>`}
                </span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    root.querySelector('#btn-mem-back').onclick = () => {
      clearTimeout(timer);
      if (onBack) onBack();
      resolve(false);
    };

    const scoreEl = root.querySelector('#mem-score');
    const btns = [...root.querySelectorAll('.mem-tile')];

    btns.forEach(btn => {
      btn.onclick = async () => {
        if (locked) return;
        const i = Number(btn.dataset.i);
        const card = deck[i];
        if (matched.has(card.id) || btn.classList.contains('flipped')) return;

        btn.classList.add('flipped');
        audio.playSfx('click');
        audio.playKana(card.k);

        if (!first) {
          first = { btn, card };
          return;
        }

        locked = true;
        if (first.card.id === card.id) {
          matched.add(card.id);
          first.btn.classList.add('matched');
          btn.classList.add('matched');
          scoreEl.textContent = `${matched.size}/${items.length}`;
          audio.playSfx('correct');
          storage.recordStat(card.id, true);
          first = null;
          locked = false;
          if (matched.size >= items.length) {
            await audio.playPraise();
            timer = setTimeout(() => resolve(true), 400);
          }
        } else {
          const prevBtn = first.btn;
          first = null;
          audio.playSfx('wrong');
          timer = setTimeout(() => {
            prevBtn.classList.remove('flipped');
            btn.classList.remove('flipped');
            locked = false;
          }, 700);
        }
      };
    });
  });
}
