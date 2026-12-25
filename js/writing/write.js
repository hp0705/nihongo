/**
 * js/writing/write.js — Màn hình Tập viết tối giản: 1 ô viết lớn + đúng 3 nút (Xóa, Có mẫu/Không mẫu, Nghe).
 * Giữ nguyên nét thật của bé trên canvas; chấm ngay khi nhấc tay theo score.js.
 */

import { THRESHOLDS, dist, scoreStroke, scoreFreeCharacter } from './score.js';
import { sampleSvgPath, renderGuides, playDemo } from './guides.js';

export function runWrite({ root, kanaList, strokes, audio, storage, onDone, onBack }) {
  return new Promise((resolve) => {
    let idx = 0, guided = true, timers = [];
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    const finish = (val) => { clearTimers(); if (onDone) onDone(val); resolve(val); };

    function showChar() {
      clearTimers();
      if (idx >= kanaList.length) return finish(true);
      const item = kanaList[idx];
      const { paths = [], starts = [] } = strokes[item.char] || {};
      let strokeIdx = 0, wrongCount = 0, keptStrokes = [], fadingStrokes = [];
      let activePts = null, drawing = false, doneChar = false;

      root.innerHTML = `
        <div class="screen write-screen">
          <div class="top-bar">
            <button class="icon-btn" id="btn-w-back" aria-label="Quay lại">◀</button>
            <div class="write-title"><strong>${item.char}</strong> · ${item.image_vi} (${idx + 1}/${kanaList.length})</div>
            <div class="step-spacer"></div>
          </div>
          <div class="write-box-wrap">
            <div class="write-box" id="write-box">
              <div class="grid-v"></div><div class="grid-h"></div>
              <svg class="write-svg" viewBox="0 0 109 109" aria-hidden="true">
                <g id="w-ghost"></g><g id="w-guide"></g><g id="w-demo"></g>
                <path id="w-measure" fill="none" stroke="none"></path>
              </svg>
              <canvas id="w-canvas"></canvas>
            </div>
          </div>
          <div class="write-msg" id="w-msg">${guided ? `Viết nét 1/${paths.length} từ chấm xanh` : `Tự viết đủ ${paths.length} nét nhé`}</div>
          <div class="write-btns-3">
            <button class="w-btn" id="btn-w-clear">🗑️ Xóa</button>
            <button class="w-btn" id="btn-w-mode">${guided ? '👁️ Có mẫu' : '⬜ Không mẫu'}</button>
            <button class="w-btn" id="btn-w-listen">🔊 Nghe</button>
          </div>
        </div>`;

      const box = root.querySelector('#write-box');
      const canvas = root.querySelector('#w-canvas');
      const ctx = canvas.getContext('2d');
      const ghostG = root.querySelector('#w-ghost');
      const guideG = root.querySelector('#w-guide');
      const demoG = root.querySelector('#w-demo');
      const measureEl = root.querySelector('#w-measure');
      const msgEl = root.querySelector('#w-msg');
      const modeBtn = root.querySelector('#btn-w-mode');
      const targetPtsList = paths.map(d => sampleSvgPath(measureEl, d));
      const speak = () => audio.playKana(item);
      const syncGuides = () => renderGuides({ guided, doneChar, paths, starts, strokeIdx, ghostG, guideG, measureEl });
      const hintMsg = () => { msgEl.textContent = guided ? `Viết nét 1/${paths.length} từ chấm xanh` : `Tự viết đủ ${paths.length} nét nhé`; };

      function strokePoly(pts, color, alpha = 1) {
        if (!pts || pts.length < 2) return;
        const scale = canvas.getBoundingClientRect().width / 109;
        ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(7, 7 * scale); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(pts[0].x * scale, pts[0].y * scale);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x * scale, pts[i].y * scale);
        ctx.stroke(); ctx.restore();
      }

      function redraw() {
        const r = canvas.getBoundingClientRect();
        ctx.clearRect(0, 0, r.width, r.height);
        for (const s of keptStrokes) strokePoly(s, '#1e293b', 1);
        for (const f of fadingStrokes) strokePoly(f.pts, '#e11d48', f.alpha);
        if (activePts) strokePoly(activePts, '#0284c7', 0.95);
      }

      function resize() {
        const size = Math.max(220, Math.round(box.getBoundingClientRect().width));
        const dpr = window.devicePixelRatio || 1;
        canvas.width = size * dpr; canvas.height = size * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); redraw();
      }

      function fadeWrong(ptsList) {
        const items = ptsList.map(pts => ({ pts, alpha: 0.9 }));
        fadingStrokes.push(...items);
        const tick = () => {
          let alive = false;
          for (const it of items) { it.alpha -= 0.08; if (it.alpha > 0) alive = true; }
          fadingStrokes = fadingStrokes.filter(f => f.alpha > 0);
          redraw();
          if (alive) timers.push(setTimeout(tick, 45));
        };
        tick();
      }

      const toVg = (cx, cy) => {
        const r = canvas.getBoundingClientRect();
        return { x: ((cx - r.left) / r.width) * 109, y: ((cy - r.top) / r.height) * 109 };
      };

      const resetBoard = () => {
        keptStrokes = []; fadingStrokes = []; strokeIdx = 0; wrongCount = 0; doneChar = false;
        syncGuides(); redraw(); hintMsg();
      };

      function celebrateNext() {
        doneChar = true; syncGuides(); audio.playSfx('correct');
        storage.recordStat(item.id, wrongCount === 0);
        msgEl.textContent = `Giỏi quá! Đã viết xong chữ ${item.char}`;
        speak();
        timers.push(setTimeout(() => { idx++; showChar(); }, 1050));
      }

      canvas.addEventListener('pointerdown', (e) => {
        if (doneChar) return;
        e.preventDefault(); canvas.setPointerCapture?.(e.pointerId);
        demoG.innerHTML = ''; drawing = true; activePts = [toVg(e.clientX, e.clientY)]; redraw();
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!drawing || !activePts) return;
        e.preventDefault();
        const pt = toVg(e.clientX, e.clientY);
        if (dist(pt, activePts[activePts.length - 1]) >= 1.2) { activePts.push(pt); redraw(); }
      });

      const endStroke = () => {
        if (!drawing) return;
        drawing = false;
        const drawn = activePts || []; activePts = null;
        if (drawn.length < 2) return redraw();

        if (guided) {
          const res = scoreStroke(drawn, targetPtsList[strokeIdx], THRESHOLDS.nearGuided);
          if (res.ok) {
            keptStrokes.push(drawn); strokeIdx++; wrongCount = 0;
            audio.playSfx('correct'); redraw(); syncGuides();
            if (strokeIdx >= paths.length) celebrateNext();
            else msgEl.textContent = `Đúng rồi! Viết nét ${strokeIdx + 1}/${paths.length}`;
          } else {
            wrongCount++; audio.playSfx('wrong'); fadeWrong([drawn]);
            msgEl.textContent = res.reason === 'direction'
              ? 'Sai hướng rồi, viết theo mũi tên nhé!'
              : `Chưa khớp nét (${Math.round(res.coverage * 100)}% / ${Math.round(res.precision * 100)}%)`;
            if (wrongCount >= THRESHOLDS.maxWrongBeforeDemo) {
              wrongCount = 0; playDemo({ paths, singleIdx: strokeIdx, demoG, timers, clearTimers });
            }
          }
          return;
        }

        keptStrokes.push(drawn); redraw();
        if (keptStrokes.length < paths.length) {
          msgEl.textContent = `Đã viết ${keptStrokes.length}/${paths.length} nét`;
          return;
        }
        const freeRes = scoreFreeCharacter(keptStrokes, targetPtsList);
        if (freeRes.ok) return celebrateNext();
        wrongCount++; audio.playSfx('wrong');
        fadeWrong(freeRes.failedIndices.map(i => keptStrokes[i]));
        keptStrokes = [];
        msgEl.textContent = 'Chưa đúng mẫu, thử viết lại cả chữ nhé!';
        if (wrongCount >= THRESHOLDS.maxWrongBeforeDemo) {
          wrongCount = 0; playDemo({ paths, singleIdx: null, demoG, timers, clearTimers });
        }
      };

      canvas.addEventListener('pointerup', endStroke);
      canvas.addEventListener('pointercancel', endStroke);
      root.querySelector('#btn-w-back').onclick = () => { clearTimers(); onBack ? onBack() : resolve(false); };
      root.querySelector('#btn-w-clear').onclick = () => { audio.playSfx('click'); resetBoard(); };
      modeBtn.onclick = () => {
        audio.playSfx('click'); guided = !guided;
        modeBtn.textContent = guided ? '👁️ Có mẫu' : '⬜ Không mẫu'; resetBoard();
      };
      root.querySelector('#btn-w-listen').onclick = () => { audio.playSfx('click'); speak(); };

      syncGuides(); requestAnimationFrame(resize);
      timers.push(setTimeout(speak, 250));
    }

    showChar();
  });
}
