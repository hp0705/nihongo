/**
 * js/games/listen.js — Trò "Nghe chọn chữ": nghe âm, chạm 1 trong 3 chữ.
 * Khi sai: phát lại âm và làm chữ đúng nhấp nháy.
 */

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export function runListen({ root, targets, allKana, audio, storage, onBack }) {
  return new Promise((resolve) => {
    const queue = shuffle(targets);
    let idx = 0;

    function show() {
      if (idx >= queue.length) return resolve(true);
      const target = queue[idx];
      const pool = shuffle(allKana.filter(k => k.id !== target.id));
      const sameDayDistractors = targets.filter(k => k.id !== target.id);
      const picked = [...shuffle(sameDayDistractors), ...pool].filter((v, i, a) => a.findIndex(x => x.id === v.id) === i).slice(0, 2);
      const choices = shuffle([target, ...picked]);
      let answered = false;

      root.innerHTML = `
        <div class="screen game-screen">
          <div class="top-bar">
            <button class="icon-btn" id="btn-g-back" aria-label="Quay lại">◀</button>
            <div class="dots">${queue.map((_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'cur' : ''}"></i>`).join('')}</div>
            <button class="icon-btn" id="btn-g-hear" aria-label="Nghe lại">🔊</button>
          </div>
          <div class="card game-card">
            <p class="prompt">Bé nghe và chạm đúng chữ nhé!</p>
            <button class="speaker-big" id="btn-g-hear2" aria-label="Nghe âm">🔊 Nghe</button>
            ${target.meaning_vi ? `<div class="meaning-pill">${target.emoji || ''} ${target.meaning_vi}</div>` : ''}
            <div class="listen-grid">
              ${choices.map(c => `<button class="choice-tile" data-id="${c.id}">${c.char}</button>`).join('')}
            </div>
          </div>
        </div>
      `;

      const speak = () => audio.playKana(target);
      root.querySelector('#btn-g-back').onclick = () => { if (onBack) onBack(); resolve(false); };
      root.querySelector('#btn-g-hear').onclick = speak;
      root.querySelector('#btn-g-hear2').onclick = speak;

      let firstWrong = false;
      root.querySelectorAll('.choice-tile').forEach(btn => {
        btn.onclick = async () => {
          if (answered) return;
          if (btn.dataset.id === target.id) {
            answered = true;
            btn.classList.add('correct');
            audio.playSfx('correct');
            storage.recordStat(target.id, !firstWrong);
            await audio.playPraise();
            setTimeout(() => { idx++; show(); }, 350);
          } else {
            firstWrong = true;
            audio.playSfx('wrong');
            btn.classList.add('shake');
            setTimeout(() => btn.classList.remove('shake'), 450);
            const rightBtn = root.querySelector(`.choice-tile[data-id="${target.id}"]`);
            if (rightBtn) rightBtn.classList.add('hint-blink');
            await speak();
          }
        };
      });

      setTimeout(speak, 200);
    }

    show();
  });
}
