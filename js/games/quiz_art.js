/**
 * js/games/quiz_art.js — Trò "Nhìn hình đoán chữ": ẩn nét chữ trên SVG,
 * khi bé chọn đúng thì nét chữ hiện lên khớp ngay trên hình tượng!
 */

const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
const svgCache = new Map();

async function loadInlineSvg(path) {
  if (svgCache.has(path)) return svgCache.get(path);
  try {
    const res = await fetch(path);
    const text = res.ok ? await res.text() : '';
    svgCache.set(path, text);
    return text;
  } catch {
    return '';
  }
}

export function runQuizArt({ root, targets, allKana, audio, storage, onBack }) {
  return new Promise((resolve) => {
    const queue = shuffle(targets);
    let idx = 0;

    async function show() {
      if (idx >= queue.length) return resolve(true);
      const target = queue[idx];
      const pool = shuffle(allKana.filter(k => k.id !== target.id));
      const same = shuffle(targets.filter(k => k.id !== target.id));
      const dist = [...same, ...pool].filter((v, i, a) => a.findIndex(x => x.id === v.id) === i).slice(0, 2);
      const choices = shuffle([target, ...dist]);
      const svgText = await loadInlineSvg(target.art);
      let answered = false;
      let firstWrong = false;

      root.innerHTML = `
        <div class="screen game-screen">
          <div class="top-bar">
            <button class="icon-btn" id="btn-q-back" aria-label="Quay lại">◀</button>
            <div class="dots">${queue.map((_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'cur' : ''}"></i>`).join('')}</div>
            <button class="icon-btn" id="btn-q-hear" aria-label="Nghe gợi ý">🔊</button>
          </div>
          <div class="card quiz-card">
            <p class="prompt">Hình <strong>${target.image_vi}</strong> giống chữ nào?</p>
            <div class="quiz-art-box quiz-hide-strokes" id="quiz-art-box">
              ${svgText || `<img src="${target.art}" alt="${target.image_vi}" />`}
            </div>
            <div class="listen-grid">
              ${choices.map(c => `<button class="choice-tile" data-id="${c.id}">${c.char}</button>`).join('')}
            </div>
          </div>
        </div>
      `;

      const speak = () => audio.playKana(target);
      const artBox = root.querySelector('#quiz-art-box');
      root.querySelector('#btn-q-back').onclick = () => { if (onBack) onBack(); resolve(false); };
      root.querySelector('#btn-q-hear').onclick = speak;

      root.querySelectorAll('.choice-tile').forEach(btn => {
        btn.onclick = async () => {
          if (answered) return;
          if (btn.dataset.id === target.id) {
            answered = true;
            btn.classList.add('correct');
            artBox.classList.remove('quiz-hide-strokes');
            audio.playSfx('correct');
            storage.recordStat(target.id, !firstWrong);
            await speak();
            await audio.playPraise();
            setTimeout(() => { idx++; show(); }, 450);
          } else {
            firstWrong = true;
            audio.playSfx('wrong');
            btn.classList.remove('shake');
            void btn.offsetWidth;
            btn.classList.add('shake');
            const right = root.querySelector(`.choice-tile[data-id="${target.id}"]`);
            if (right) right.classList.add('hint-blink');
          }
        };
      });
    }

    show();
  });
}
