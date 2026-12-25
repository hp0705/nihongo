/**
 * js/games/bubble.js — Trò "Bong bóng": chạm bong bóng mang chữ vừa nghe.
 * Khi sai: bong bóng lắc, không trừ điểm.
 */

const COLORS = ['#f472b6', '#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#fb923c'];
const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

export function runBubble({ root, targets, allKana, audio, storage, onBack }) {
  return new Promise((resolve) => {
    const queue = shuffle(targets);
    let idx = 0;
    let rafId = null;
    let exited = false;
    const stop = () => { if (rafId) cancelAnimationFrame(rafId); rafId = null; };

    function show() {
      stop();
      if (exited) return;
      if (idx >= queue.length) return resolve(true);
      const target = queue[idx];
      const extraPool = shuffle(allKana.filter(k => k.id !== target.id && !targets.some(t => t.id === k.id)));
      const bubbleItems = shuffle([target, ...targets.filter(t => t.id !== target.id), ...extraPool].slice(0, 5));
      let doneRound = false;
      let firstWrong = false;

      root.innerHTML = `
        <div class="screen game-screen">
          <div class="top-bar">
            <button class="icon-btn" id="btn-b-back" aria-label="Quay lại">◀</button>
            <div class="dots">${queue.map((_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'cur' : ''}"></i>`).join('')}</div>
            <button class="icon-btn" id="btn-b-hear" aria-label="Nghe lại">🔊</button>
          </div>
          <div class="card bubble-stage" id="bubble-stage">
            <div class="bubble-prompt">Chạm bóng mang chữ vừa nghe!</div>
          </div>
        </div>
      `;

      const stage = root.querySelector('#bubble-stage');
      const speak = () => audio.playKana(target);
      root.querySelector('#btn-b-back').onclick = () => { exited = true; stop(); if (onBack) onBack(); resolve(false); };
      root.querySelector('#btn-b-hear').onclick = speak;

      const W = stage.clientWidth || 340;
      const H = stage.clientHeight || 420;
      const bubbles = bubbleItems.map((k, i) => {
        const el = document.createElement('button');
        el.className = 'bubble';
        el.style.background = COLORS[i % COLORS.length];
        el.textContent = k.char;
        stage.appendChild(el);
        const size = 84;
        const x = 16 + (i * Math.max(20, (W - size - 32) / Math.max(1, bubbleItems.length - 1)));
        const y = 70 + (i % 3) * 95;
        return {
          k, el, size,
          x: Math.min(W - size - 10, x),
          y: Math.min(H - size - 10, y),
          vx: (Math.random() - 0.5) * 0.9,
          vy: -(0.55 + Math.random() * 0.5),
          popped: false
        };
      });

      bubbles.forEach(b => {
        b.el.onclick = async () => {
          if (doneRound || b.popped) return;
          if (b.k.id === target.id) {
            doneRound = true;
            b.popped = true;
            b.el.classList.add('pop');
            audio.playSfx('pop');
            audio.playSfx('correct');
            storage.recordStat(target.id, !firstWrong);
            await audio.playPraise();
            setTimeout(() => { idx++; show(); }, 350);
          } else {
            firstWrong = true;
            audio.playSfx('wrong');
            b.el.classList.remove('shake');
            void b.el.offsetWidth;
            b.el.classList.add('shake');
          }
        };
      });

      function tick() {
        if (doneRound || exited) return;
        const cw = stage.clientWidth || W;
        const ch = stage.clientHeight || H;
        for (const b of bubbles) {
          if (b.popped) continue;
          b.x += b.vx;
          b.y += b.vy;
          if (b.y < -b.size) b.y = ch + 8;
          if (b.x < 6) { b.x = 6; b.vx = Math.abs(b.vx); }
          if (b.x > cw - b.size - 6) { b.x = cw - b.size - 6; b.vx = -Math.abs(b.vx); }
          b.el.style.transform = `translate3d(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px,0)`;
        }
        rafId = requestAnimationFrame(tick);
      }

      rafId = requestAnimationFrame(tick);
      setTimeout(speak, 200);
    }

    show();
  });
}
