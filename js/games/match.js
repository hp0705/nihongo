/**
 * js/games/match.js — Trò "Ghép hình": kéo thẻ chữ vào hình tượng SVG tương ứng (hỗ trợ cả chạm-chọn).
 * Khi sai: mảnh lắc và quay về chỗ cũ.
 */

const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

export function runMatch({ root, targets, allKana, audio, storage, onBack }) {
  return new Promise((resolve) => {
    const items = targets.slice(0, 4);
    const matched = new Set();
    let selectedId = null;

    const tileOrder = shuffle(items);
    const slotOrder = shuffle(items);

    root.innerHTML = `
      <div class="screen game-screen">
        <div class="top-bar">
          <button class="icon-btn" id="btn-m-back" aria-label="Quay lại">◀</button>
          <div class="game-heading">Ghép chữ vào hình</div>
          <div class="step-spacer"></div>
        </div>
        <div class="card match-card">
          <p class="prompt">Kéo (hoặc chạm) chữ đặt vào đúng hình nhé!</p>
          <div class="match-slots">
            ${slotOrder.map(k => `
              <div class="match-slot" data-id="${k.id}">
                <img src="${k.art}" alt="${k.image_vi}" />
                <span class="slot-label">${k.image_vi}</span>
                <span class="slot-drop" id="drop-${k.id}">?</span>
              </div>
            `).join('')}
          </div>
          <div class="match-tiles" id="match-tiles">
            ${tileOrder.map(k => `<button class="drag-tile" data-id="${k.id}">${k.char}</button>`).join('')}
          </div>
        </div>
      </div>
    `;

    root.querySelector('#btn-m-back').onclick = () => { if (onBack) onBack(); resolve(false); };

    const tiles = [...root.querySelectorAll('.drag-tile')];
    const slots = [...root.querySelectorAll('.match-slot')];

    async function tryMatch(tileEl, slotEl) {
      const tid = tileEl.dataset.id;
      const sid = slotEl.dataset.id;
      if (matched.has(sid) || matched.has(tid)) return;

      if (tid === sid) {
        matched.add(tid);
        selectedId = null;
        tileEl.classList.add('used');
        tileEl.disabled = true;
        slotEl.classList.add('matched');
        slotEl.querySelector('.slot-drop').textContent = tileEl.textContent;
        audio.playSfx('correct');
        storage.recordStat(tid, true);
        const item = allKana.find(k => k.id === tid);
        await audio.playKana(item);
        if (matched.size >= items.length) {
          await audio.playPraise();
          setTimeout(() => resolve(true), 400);
        }
      } else {
        audio.playSfx('wrong');
        storage.recordStat(tid, false);
        tileEl.classList.remove('selected', 'shake');
        void tileEl.offsetWidth;
        tileEl.classList.add('shake');
        tileEl.style.transform = '';
        selectedId = null;
      }
    }

    slots.forEach(slot => {
      slot.onclick = () => {
        if (!selectedId) return;
        const tile = root.querySelector(`.drag-tile[data-id="${selectedId}"]`);
        if (tile) tryMatch(tile, slot);
      };
    });

    tiles.forEach(tile => {
      let sx = 0, sy = 0, dragging = false, moved = false;
      tile.addEventListener('pointerdown', (e) => {
        if (tile.disabled) return;
        e.preventDefault();
        dragging = true;
        moved = false;
        sx = e.clientX;
        sy = e.clientY;
        tile.setPointerCapture?.(e.pointerId);
        tile.classList.add('dragging');
      });
      tile.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - sx;
        const dy = e.clientY - sy;
        if (Math.hypot(dx, dy) > 6) moved = true;
        tile.style.transform = `translate3d(${dx}px,${dy}px,0)`;
      });
      tile.addEventListener('pointerup', (e) => {
        if (!dragging) return;
        dragging = false;
        tile.classList.remove('dragging');
        if (!moved) {
          tile.style.transform = '';
          tiles.forEach(t => t.classList.remove('selected'));
          selectedId = tile.dataset.id;
          tile.classList.add('selected');
          const item = allKana.find(k => k.id === selectedId);
          audio.playKana(item);
          return;
        }
        const hitSlot = slots.find(s => {
          const r = s.getBoundingClientRect();
          return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        });
        tile.style.transform = '';
        if (hitSlot) tryMatch(tile, hitSlot);
      });
      tile.addEventListener('pointercancel', () => { dragging = false; tile.classList.remove('dragging'); tile.style.transform = ''; });
    });
  });
}
