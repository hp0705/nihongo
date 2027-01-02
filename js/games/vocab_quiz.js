/**
 * js/games/vocab_quiz.js — Học thẻ từ vựng (nghe thường/chậm) & trò Nghe chọn từ vựng.
 */

const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
const wordAudio = (w, slow = false) => `old/${slow ? (w.audio?.slow || w.audio?.normal) : w.audio?.normal}`;

export function runVocabCards({ root, words, audio, onBack }) {
  return new Promise((resolve) => {
    let idx = 0;

    function show() {
      if (idx >= words.length) return resolve(true);
      const w = words[idx];
      root.innerHTML = `
        <div class="screen learn-screen">
          <div class="top-bar">
            <button class="icon-btn" id="btn-vc-back" aria-label="Quay lại">◀</button>
            <div class="game-heading">📇 Từ ${idx + 1}/${words.length}</div>
            <div class="step-spacer"></div>
          </div>
          <div class="card learn-card">
            <div class="vocab-emoji-big">${w.emoji || '✨'}</div>
            <div class="learn-char vocab-word-big">${w.word}</div>
            <div class="learn-image-name">${w.vi}</div>
            <div class="learn-romaji">${w.romaji}${w.kanji ? ` · ${w.kanji}` : ''}</div>
            <div class="vocab-audio-row">
              <button class="soft-btn" id="btn-vc-normal">🔊 Nghe</button>
              <button class="soft-btn" id="btn-vc-slow">🐢 Chậm</button>
            </div>
            <button class="big-btn primary" id="btn-vc-next">${idx === words.length - 1 ? 'Xong chặng! ✓' : 'Từ tiếp ➔'}</button>
          </div>
        </div>
      `;

      const speak = (slow = false) => audio.playFile(wordAudio(w, slow), w.word);
      root.querySelector('#btn-vc-back').onclick = () => { if (onBack) onBack(); resolve(false); };
      root.querySelector('#btn-vc-normal').onclick = () => speak(false);
      root.querySelector('#btn-vc-slow').onclick = () => speak(true);
      root.querySelector('#btn-vc-next').onclick = () => { audio.playSfx('click'); idx++; show(); };
      setTimeout(() => speak(false), 200);
    }

    show();
  });
}

export function runVocabQuiz({ root, words, allWords, audio, onBack }) {
  return new Promise((resolve) => {
    const queue = shuffle(words).slice(0, 8);
    let idx = 0;

    function show() {
      if (idx >= queue.length) return resolve(true);
      const target = queue[idx];
      const pool = shuffle(allWords.filter(w => w.id !== target.id));
      const same = shuffle(words.filter(w => w.id !== target.id));
      const dist = [...same, ...pool].filter((v, i, a) => a.findIndex(x => x.id === v.id) === i).slice(0, 3);
      const choices = shuffle([target, ...dist]);
      let answered = false;

      root.innerHTML = `
        <div class="screen game-screen">
          <div class="top-bar">
            <button class="icon-btn" id="btn-vq-back" aria-label="Quay lại">◀</button>
            <div class="dots">${queue.map((_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'cur' : ''}"></i>`).join('')}</div>
            <button class="icon-btn" id="btn-vq-slow" aria-label="Nghe chậm">🐢</button>
          </div>
          <div class="card game-card">
            <p class="prompt">Bé nghe và chọn đúng từ vựng nhé!</p>
            <button class="speaker-big" id="btn-vq-hear">🔊 Nghe từ</button>
            <div class="vocab-choice-grid">
              ${choices.map(c => `
                <button class="vocab-choice-card" data-id="${c.id}">
                  <span class="vc-emoji">${c.emoji || '✨'}</span>
                  <strong class="vc-word">${c.word}</strong>
                  <small class="vc-vi">${c.vi}</small>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      `;

      const speak = (slow = false) => audio.playFile(wordAudio(target, slow), target.word);
      root.querySelector('#btn-vq-back').onclick = () => { if (onBack) onBack(); resolve(false); };
      root.querySelector('#btn-vq-hear').onclick = () => speak(false);
      root.querySelector('#btn-vq-slow').onclick = () => speak(true);

      root.querySelectorAll('.vocab-choice-card').forEach(btn => {
        btn.onclick = async () => {
          if (answered) return;
          if (btn.dataset.id === target.id) {
            answered = true;
            btn.classList.add('correct');
            audio.playSfx('correct');
            await audio.playPraise();
            setTimeout(() => { idx++; show(); }, 350);
          } else {
            audio.playSfx('wrong');
            btn.classList.remove('shake');
            void btn.offsetWidth;
            btn.classList.add('shake');
            const right = root.querySelector(`.vocab-choice-card[data-id="${target.id}"]`);
            if (right) right.classList.add('hint-blink');
            await speak(true);
          }
        };
      });

      setTimeout(() => speak(false), 200);
    }

    show();
  });
}
