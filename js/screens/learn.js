/**
 * js/screens/learn.js — Màn hình 2: Học chữ (xem hình tượng SVG + chữ đậm + tên hình + nghe âm đọc).
 */

export function runLearn({ root, kanaList, audio, onDone, onBack }) {
  return new Promise((resolve) => {
    let idx = 0;

    function show() {
      if (idx >= kanaList.length) {
        if (onDone) onDone();
        return resolve(true);
      }
      const item = kanaList[idx];
      root.innerHTML = `
        <div class="screen learn-screen">
          <div class="top-bar">
            <button class="icon-btn" id="btn-l-back" aria-label="Quay lại">◀</button>
            <div class="dots">
              ${kanaList.map((_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'cur' : ''}"></i>`).join('')}
            </div>
            <div class="step-spacer"></div>
          </div>

          <div class="card learn-card">
            <button class="learn-art-btn" id="btn-l-art" aria-label="Nghe âm ${item.char}">
              <img src="${item.art}" alt="${item.char} - ${item.image_vi}" />
            </button>
            <div class="learn-char">${item.char}</div>
            <div class="learn-image-name">${item.image_vi}</div>
            <div class="learn-romaji">${item.romaji} · ${item.hint_vi}</div>
            <div class="learn-actions">
              <button class="soft-btn" id="btn-l-hear">🔊 Nghe lại</button>
              <button class="big-btn primary" id="btn-l-next">
                ${idx === kanaList.length - 1 ? 'Chơi ngay ▶' : 'Chữ tiếp ➔'}
              </button>
            </div>
          </div>
        </div>
      `;

      const speak = () => audio.playKana(item);
      root.querySelector('#btn-l-back').onclick = () => { if (onBack) onBack(); resolve(false); };
      root.querySelector('#btn-l-art').onclick = speak;
      root.querySelector('#btn-l-hear').onclick = speak;
      root.querySelector('#btn-l-next').onclick = () => {
        audio.playSfx('click');
        idx++;
        show();
      };

      setTimeout(speak, 200);
    }

    show();
  });
}
