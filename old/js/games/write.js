/**
 * js/games/write.js
 * Trò chơi Tập Viết (Write) - luyện viết theo đúng thứ tự nét chuẩn Nhật Bản (KanjiVG)
 * và chế độ viết tự do có lưới ô vuông genkōyōshi cho mọi bài học (Hiragana, Katakana, Kanji Lớp 1).
 */

import { UI } from '../core/ui.js';

function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function unitVec(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.001) return null;
  return { x: dx / len, y: dy / len };
}

function dot(u, v) {
  return u.x * v.x + u.y * v.y;
}

function polylineLength(pts) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += dist(pts[i - 1], pts[i]);
  }
  return len;
}

function samplePolyline(pts, count = 16) {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: count }, () => ({ ...pts[0] }));
  const total = polylineLength(pts);
  if (total < 0.001) return Array.from({ length: count }, () => ({ ...pts[0] }));

  const res = [];
  for (let i = 0; i < count; i++) {
    const targetDist = (i / (count - 1)) * total;
    let acc = 0;
    let added = false;
    for (let j = 1; j < pts.length; j++) {
      const seg = dist(pts[j - 1], pts[j]);
      if (acc + seg >= targetDist) {
        const t = seg > 0 ? (targetDist - acc) / seg : 0;
        res.push({
          x: pts[j - 1].x + (pts[j].x - pts[j - 1].x) * t,
          y: pts[j - 1].y + (pts[j].y - pts[j - 1].y) * t
        });
        added = true;
        break;
      }
      acc += seg;
    }
    if (!added) res.push({ ...pts[pts.length - 1] });
  }
  return res;
}

export default {
  id: 'write',

  async start(ctx, params = {}) {
    const { data, audio, progress, srs, rng, root, lesson, settings, onExit } = ctx;
    root.innerHTML = '';

    // Xác định danh sách ký tự cần tập viết
    let charIds = Array.isArray(params.charIds) && params.charIds.length > 0
      ? [...params.charIds]
      : data.getLessonItems(lesson);

    if (lesson?.type === 'review' && charIds.length > 5 && !params.charIds) {
      charIds = srs.pickItems(charIds, progress.state.kana, 5, { rng });
    }

    if (charIds.length === 0) {
      return { stars: 3, correct: 0, wrong: 0, answers: [] };
    }

    const writeCfg = data.config?.games?.write || {};
    const colors = writeCfg.colors || ['#0f172a', '#0284c7', '#e11d48', '#059669'];
    const demoStrokeMs = writeCfg.demo_stroke_ms || 600;
    const minOverlap = writeCfg.min_overlap ?? 0.70;
    const overlapRadius = writeCfg.overlap_radius ?? 15;

    const answers = [];
    let totalCorrect = 0;
    let totalWrong = 0;

    return new Promise((resolve) => {
      let isExited = false;
      let currentIndex = 0;
      let demoTimers = [];
      let activeColor = colors[0];
      let mode = 'guided'; // 'guided' | 'freehand'
      let showGhost = true;

      function clearDemoTimers() {
        demoTimers.forEach(t => clearTimeout(t));
        demoTimers = [];
      }

      function handleExit() {
        clearDemoTimers();
        isExited = true;
        if (onExit) onExit();
        resolve(null);
      }

      function renderHeader(step, total) {
        return `
          <div class="game-header">
            <button class="btn-exit-hold" id="btn-game-exit" aria-label="Thoát">
              <span class="exit-icon">✖</span>
              <div class="exit-fill" id="exit-progress-fill"></div>
            </button>
            <div class="game-progress-bar">
              ${Array.from({ length: total }, (_, i) => `
                <div class="progress-dot ${i < step ? 'done' : (i === step ? 'current' : '')}"></div>
              `).join('')}
            </div>
            <button class="btn-audio-replay-small" id="btn-replay-header" aria-label="Nghe phát âm">🔊</button>
          </div>
        `;
      }

      function bindExitButton() {
        const btn = root.querySelector('#btn-game-exit');
        const fill = root.querySelector('#exit-progress-fill');
        if (!btn || !fill) return;

        let startTime = 0;
        let animId = null;

        function startHold(e) {
          e.preventDefault();
          startTime = Date.now();
          fill.style.width = '0%';
          function step() {
            const elapsed = Date.now() - startTime;
            const pct = Math.min(100, (elapsed / 1000) * 100);
            fill.style.width = `${pct}%`;
            if (elapsed >= 1000) {
              cancelAnimationFrame(animId);
              handleExit();
            } else {
              animId = requestAnimationFrame(step);
            }
          }
          animId = requestAnimationFrame(step);
        }

        function endHold() {
          if (animId) cancelAnimationFrame(animId);
          fill.style.width = '0%';
        }

        btn.addEventListener('pointerdown', startHold);
        btn.addEventListener('pointerup', endHold);
        btn.addEventListener('pointerleave', endHold);
        btn.addEventListener('pointercancel', endHold);
      }

      function renderCharInfoHtml(item) {
        const isKanji = item.script === 'kanji';
        const isKata = item.script === 'katakana';
        const anchorWord = !isKanji && item.anchor_word_id ? data.wordById[item.anchor_word_id] : null;
        const hiraPair = isKata && item.hiragana_pair ? data.kanaById[item.hiragana_pair] : null;

        if (isKanji) {
          return `
            <div class="write-info-card write-info-kanji">
              <div class="write-char-header">
                <div class="write-sample-char">${item.char}</div>
                <div class="write-meta">
                  <div class="write-kanji-meaning">${item.emoji || '✨'} ${item.meaning_vi}</div>
                  <div class="write-reading-pills">
                    <span class="reading-pill kun">Đọc: ${item.reading_display || item.reading_kana}</span>
                    ${item.on && item.on !== '-' ? `<span class="reading-pill on">On: ${item.on}</span>` : ''}
                  </div>
                  ${settings.romaji ? `<div class="write-romaji">${item.romaji}</div>` : ''}
                </div>
              </div>
              ${item.story_vi ? `<p class="write-story">💡 ${item.story_vi}</p>` : ''}
              ${item.example_kanji ? `
                <div class="write-example-pill">
                  <span>Ví dụ: <strong>${item.example_kanji}</strong> (${item.example_word}) — ${item.example_vi}</span>
                </div>
              ` : ''}
            </div>
          `;
        }

        return `
          <div class="write-info-card">
            <div class="write-char-header">
              <div class="write-sample-char">${item.char}</div>
              <div class="write-meta">
                ${settings.romaji ? `<div class="write-romaji-big">${item.romaji}</div>` : ''}
                ${settings.vi_hint && item.vi_hint ? `<div class="write-vi-hint">${item.vi_hint}</div>` : ''}
                ${hiraPair ? `<div class="write-pair-badge">Giống Hiragana: <strong>${hiraPair.char}</strong></div>` : ''}
              </div>
            </div>
            ${anchorWord ? `
              <div class="write-anchor-mini" id="btn-play-write-anchor">
                <span class="anchor-mini-emoji">${anchorWord.emoji || '✨'}</span>
                <span class="anchor-mini-word">${anchorWord.word}</span>
                <span class="anchor-mini-vi">— ${anchorWord.vi}</span>
                <span class="anchor-mini-spk">🔊</span>
              </div>
            ` : ''}
          </div>
        `;
      }

      function showCharacter(idx) {
        if (isExited) return;
        clearDemoTimers();

        if (idx >= charIds.length) {
          let stars = 1;
          if (totalWrong <= 2) stars = 3;
          else if (totalWrong <= 5) stars = 2;
          resolve({
            stars,
            correct: totalCorrect,
            wrong: totalWrong,
            answers
          });
          return;
        }

        const itemId = charIds[idx];
        const item = data.kanaById[itemId];
        const strokeData = data.strokesByChar?.[item.char];
        const strokePaths = strokeData?.paths || [];
        const strokeStarts = strokeData?.starts || [];
        const hasStrokeData = strokePaths.length > 0;

        if (!hasStrokeData) {
          mode = 'freehand';
        }

        let currentStrokeIdx = 0;
        let wrongOnChar = 0;
        let wrongOnStroke = 0;
        let isCompleted = false;
        let completedGuidedStrokes = []; // Giữ nguyên nét thật của bé ở chế độ tập theo nét [{ points, color }]
        let freehandStrokes = []; // Mảng các nét vẽ tự do [{ points, color }]
        let activeStrokePts = null;

        root.innerHTML = `
          <div class="game-container write-game">
            ${renderHeader(idx, charIds.length)}

            <div class="write-layout">
              <!-- Cột trái: Thông tin chữ & điều khiển -->
              <div class="write-side-panel">
                ${renderCharInfoHtml(item)}

                <div class="write-mode-tabs">
                  <button class="write-mode-btn ${mode === 'guided' ? 'active' : ''}" id="btn-mode-guided" ${!hasStrokeData ? 'disabled' : ''}>
                    ✨ Tập theo nét
                  </button>
                  <button class="write-mode-btn ${mode === 'freehand' ? 'active' : ''}" id="btn-mode-free">
                    🖍️ Viết tự do
                  </button>
                </div>

                <div class="write-status-bar" id="write-status-bar">
                  ${mode === 'guided'
                    ? `<span>Nét <strong id="stroke-num-cur">1</strong> / <strong>${strokePaths.length}</strong> — Viết theo số ① nhé!</span>`
                    : `<span>Bé hãy tự viết chữ <strong>${item.char}</strong> thật đẹp nhé!</span>`}
                </div>

                <div class="write-actions-row">
                  ${hasStrokeData ? `
                    <button class="btn-write-tool" id="btn-demo-strokes">▶ Xem mẫu viết</button>
                  ` : ''}
                  <button class="btn-write-tool" id="btn-toggle-ghost">
                    ${showGhost ? '🙈 Ẩn mẫu' : '👁️ Hiện mẫu'}
                  </button>
                  <button class="btn-write-tool" id="btn-undo-stroke">↩️ Hoàn tác</button>
                  <button class="btn-write-tool" id="btn-clear-board">🗑️ Xoá</button>
                </div>

                <div class="write-colors-row" aria-label="Chọn màu bút">
                  <span class="colors-label">Màu bút:</span>
                  ${colors.map(c => `
                    <button class="color-dot ${c === activeColor ? 'active' : ''}" data-color="${c}" style="background:${c}" aria-label="Màu ${c}"></button>
                  `).join('')}
                </div>
              </div>

              <!-- Cột phải: Ô vuông tập viết Genkōyōshi -->
              <div class="write-board-panel">
                <div class="genkouyoushi-box" id="genkou-box">
                  <div class="genkou-grid-lines">
                    <div class="grid-cross-v"></div>
                    <div class="grid-cross-h"></div>
                    <div class="grid-diag-1"></div>
                    <div class="grid-diag-2"></div>
                  </div>

                  ${!hasStrokeData ? `<div class="write-fallback-ghost">${item.char}</div>` : ''}

                  <svg class="write-svg-overlay" id="write-svg" viewBox="0 0 109 109" aria-hidden="true">
                    <g id="svg-ghost-layer"></g>
                    <g id="svg-done-layer"></g>
                    <g id="svg-guide-layer"></g>
                    <g id="svg-demo-layer"></g>
                    <path id="svg-measure-path" d="" fill="none" stroke="none"></path>
                  </svg>

                  <canvas class="write-canvas" id="write-canvas"></canvas>
                </div>

                <div class="write-bottom-cta">
                  <button class="btn-primary ${mode === 'guided' && hasStrokeData ? 'disabled' : ''}" id="btn-write-done" ${mode === 'guided' && hasStrokeData ? 'disabled' : ''}>
                    ${mode === 'freehand' ? '✅ Xong chữ này!' : 'Chữ tiếp theo ➔'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        `;

        bindExitButton();

        const replayBtn = root.querySelector('#btn-replay-header');
        const anchorMini = root.querySelector('#btn-play-write-anchor');
        const genkouBox = root.querySelector('#genkou-box');
        const canvas = root.querySelector('#write-canvas');
        const ctx2d = canvas.getContext('2d');
        const ghostLayer = root.querySelector('#svg-ghost-layer');
        const doneLayer = root.querySelector('#svg-done-layer');
        const guideLayer = root.querySelector('#svg-guide-layer');
        const demoLayer = root.querySelector('#svg-demo-layer');
        const measurePath = root.querySelector('#svg-measure-path');
        const statusBar = root.querySelector('#write-status-bar');
        const doneBtn = root.querySelector('#btn-write-done');
        const undoBtn = root.querySelector('#btn-undo-stroke');
        const ghostBtn = root.querySelector('#btn-toggle-ghost');
        const modeGuidedBtn = root.querySelector('#btn-mode-guided');
        const modeFreeBtn = root.querySelector('#btn-mode-free');

        async function playItemVoice() {
          if (replayBtn) replayBtn.classList.add('pulse');
          const kind = item.script === 'kanji' ? 'kanji' : 'kana';
          const path = audio.audioFor(kind, item);
          await audio.play(path, { fallbackText: audio.ttsTextFor(item) });
          if (replayBtn) replayBtn.classList.remove('pulse');
        }

        if (replayBtn) {
          replayBtn.onclick = () => {
            audio.playSfx('click');
            playItemVoice();
          };
        }

        if (anchorMini) {
          anchorMini.onclick = () => {
            const aw = data.wordById[item.anchor_word_id];
            if (!aw) return;
            audio.playSfx('click');
            audio.play(audio.audioFor('word', aw, 'normal'), { fallbackText: aw.word });
          };
        }

        setTimeout(() => {
          if (!isExited) playItemVoice();
        }, 250);

        // Kích thước canvas chuẩn theo CSS & devicePixelRatio
        function resizeCanvas() {
          const rect = genkouBox.getBoundingClientRect();
          const size = Math.max(220, Math.round(rect.width));
          const dpr = window.devicePixelRatio || 1;
          canvas.width = size * dpr;
          canvas.height = size * dpr;
          ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
          redrawCanvas();
        }

        function toVgCoords(clientX, clientY) {
          const rect = canvas.getBoundingClientRect();
          return {
            x: ((clientX - rect.left) / rect.width) * 109,
            y: ((clientY - rect.top) / rect.height) * 109
          };
        }

        function drawStrokeListOnCanvas(list) {
          const rect = canvas.getBoundingClientRect();
          const scale = rect.width / 109;
          ctx2d.lineCap = 'round';
          ctx2d.lineJoin = 'round';
          for (const st of list) {
            if (!st.points || st.points.length === 0) continue;
            ctx2d.strokeStyle = st.color || activeColor;
            ctx2d.lineWidth = Math.max(8, 7.5 * scale);
            ctx2d.beginPath();
            ctx2d.moveTo(st.points[0].x * scale, st.points[0].y * scale);
            for (let i = 1; i < st.points.length; i++) {
              ctx2d.lineTo(st.points[i].x * scale, st.points[i].y * scale);
            }
            ctx2d.stroke();
          }
        }

        function redrawCanvas() {
          const rect = canvas.getBoundingClientRect();
          ctx2d.clearRect(0, 0, rect.width, rect.height);
          if (mode === 'freehand') {
            drawStrokeListOnCanvas(freehandStrokes);
          } else {
            drawStrokeListOnCanvas(completedGuidedStrokes);
          }
          if (activeStrokePts && activeStrokePts.length > 0) {
            drawStrokeListOnCanvas([{ points: activeStrokePts, color: activeColor }]);
          }
        }

        function buildArrowHeadSvg(d) {
          measurePath.setAttribute('d', d);
          const totalLen = measurePath.getTotalLength();
          if (totalLen < 6) return '';
          const tipPos = Math.min(totalLen, totalLen * 0.92);
          const prevPos = Math.max(0, tipPos - 4);
          const tip = measurePath.getPointAtLength(tipPos);
          const prev = measurePath.getPointAtLength(prevPos);
          const angle = Math.atan2(tip.y - prev.y, tip.x - prev.x) * (180 / Math.PI);
          return `<polygon points="-4,-3.2 4,0 -4,3.2" fill="#e11d48" transform="translate(${tip.x.toFixed(1)}, ${tip.y.toFixed(1)}) rotate(${angle.toFixed(1)})" />`;
        }

        function renderSvgLayers() {
          if (!hasStrokeData) {
            const fb = root.querySelector('.write-fallback-ghost');
            if (fb) fb.style.opacity = showGhost ? '0.18' : '0';
            return;
          }

          // Ghost layer (chữ mẫu mờ)
          ghostLayer.innerHTML = showGhost
            ? strokePaths.map(d => `
                <path d="${d}" fill="none" stroke="#cbd5e1" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" />
              `).join('')
            : '';

          // Giữ nguyên nét viết thật của bé trên <canvas>, không vẽ đè SVG chuẩn vào doneLayer
          doneLayer.innerHTML = '';

          if (mode === 'guided' && !isCompleted && currentStrokeIdx < strokePaths.length) {
            const curD = strokePaths[currentStrokeIdx];
            const startPt = strokeStarts[currentStrokeIdx] || [54.5, 54.5];
            const arrowHtml = buildArrowHeadSvg(curD);
            guideLayer.innerHTML = `
              <path class="guide-active-stroke" d="${curD}" fill="none" stroke="#fb7185" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="4 5" opacity="0.85" />
              ${arrowHtml}
              <circle cx="${startPt[0]}" cy="${startPt[1]}" r="6.8" fill="#e11d48" stroke="#ffffff" stroke-width="1.5" class="guide-start-badge" />
              <text x="${startPt[0]}" y="${startPt[1] + 2.4}" text-anchor="middle" font-size="6.8" font-weight="900" fill="#ffffff">${currentStrokeIdx + 1}</text>
            `;
          } else {
            guideLayer.innerHTML = '';
          }
        }

        function playDemoAnimation() {
          if (!hasStrokeData) return;
          clearDemoTimers();
          demoLayer.innerHTML = '';
          audio.playSfx('click');

          strokePaths.forEach((d, i) => {
            const startDelay = i * (demoStrokeMs + 140);
            const t = setTimeout(() => {
              if (isExited) return;
              const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
              p.setAttribute('d', d);
              p.setAttribute('fill', 'none');
              p.setAttribute('stroke', '#0ea5e9');
              p.setAttribute('stroke-width', '7.2');
              p.setAttribute('stroke-linecap', 'round');
              p.setAttribute('stroke-linejoin', 'round');
              demoLayer.appendChild(p);

              const len = p.getTotalLength();
              p.style.strokeDasharray = `${len}`;
              p.style.strokeDashoffset = `${len}`;
              p.getBoundingClientRect();
              p.style.transition = `stroke-dashoffset ${demoStrokeMs}ms ease-in-out`;
              p.style.strokeDashoffset = '0';

              const st = strokeStarts[i] || [54.5, 54.5];
              const badge = document.createElementNS('http://www.w3.org/2000/svg', 'g');
              badge.innerHTML = `
                <circle cx="${st[0]}" cy="${st[1]}" r="6.2" fill="#0284c7" stroke="#fff" stroke-width="1.2" />
                <text x="${st[0]}" y="${st[1] + 2.2}" text-anchor="middle" font-size="6.2" font-weight="900" fill="#fff">${i + 1}</text>
              `;
              demoLayer.appendChild(badge);
            }, startDelay);
            demoTimers.push(t);
          });

          const endDelay = strokePaths.length * (demoStrokeMs + 140) + 900;
          demoTimers.push(setTimeout(() => {
            demoLayer.innerHTML = '';
          }, endDelay));
        }

        function sampleTargetStroke(d, count = 16) {
          measurePath.setAttribute('d', d);
          const totalLen = measurePath.getTotalLength();
          const pts = [];
          for (let i = 0; i < count; i++) {
            const pt = measurePath.getPointAtLength((i / (count - 1)) * totalLen);
            pts.push({ x: pt.x, y: pt.y });
          }
          return { pts, totalLen };
        }

        function evaluateGuidedStroke(drawnPts) {
          if (drawnPts.length < 2) {
            return { ok: false, overlapPct: 0, reason: 'too_short' };
          }
          const SAMPLE_COUNT = 24;
          const d = strokePaths[currentStrokeIdx];
          const { pts: targetPts, totalLen: targetLen } = sampleTargetStroke(d, SAMPLE_COUNT);
          const drawnLen = polylineLength(drawnPts);
          const sampledDrawn = samplePolyline(drawnPts, SAMPLE_COUNT);

          // Tính độ trùng nét 2 chiều (tỷ lệ phủ nét chuẩn & tỷ lệ điểm vẽ bám sát nét chuẩn)
          let coveredTarget = 0;
          for (const tp of targetPts) {
            let minD = Infinity;
            for (const dp of sampledDrawn) {
              const dd = dist(tp, dp);
              if (dd < minD) minD = dd;
            }
            if (minD <= overlapRadius) coveredTarget++;
          }

          let onTrackDrawn = 0;
          for (const dp of sampledDrawn) {
            let minD = Infinity;
            for (const tp of targetPts) {
              const dd = dist(dp, tp);
              if (dd < minD) minD = dd;
            }
            if (minD <= overlapRadius) onTrackDrawn++;
          }

          const targetRatio = coveredTarget / targetPts.length;
          const drawnRatio = onTrackDrawn / sampledDrawn.length;
          const overlapRatio = Math.min(targetRatio, drawnRatio);
          const overlapPct = Math.round(overlapRatio * 100);

          const drawnStart = drawnPts[0];
          const drawnEnd = drawnPts[drawnPts.length - 1];
          const targetStart = targetPts[0];
          const targetEnd = targetPts[targetPts.length - 1];
          const startDist = dist(drawnStart, targetStart);
          const endDist = dist(drawnEnd, targetEnd);
          const isClosed = dist(targetStart, targetEnd) <= 15;

          // Nét ngắn / nét chấm
          if (targetLen < 18) {
            if (drawnLen < Math.max(2, targetLen * 0.45)) {
              return { ok: false, overlapPct, reason: 'too_short' };
            }
            const vDrawn = unitVec(drawnStart, drawnEnd);
            const vTarget = unitVec(targetStart, targetEnd);
            if (vDrawn && vTarget) {
              if (dot(vDrawn, vTarget) < 0.50) {
                return { ok: false, overlapPct, reason: 'direction' };
              }
            }
            if (!isClosed && dist(targetStart, targetEnd) > 6) {
              if (startDist >= dist(drawnStart, targetEnd) || endDist >= dist(drawnEnd, targetStart)) {
                return { ok: false, overlapPct, reason: 'direction' };
              }
            }
            if (drawnLen > Math.max(36, targetLen * 2.2) || startDist > 20 || endDist > 22 || overlapRatio < minOverlap) {
              return { ok: false, overlapPct, reason: 'overlap' };
            }
            return { ok: true, overlapPct, reason: 'ok' };
          }

          if (drawnLen < targetLen * 0.40) {
            return { ok: false, overlapPct, reason: 'too_short' };
          }

          // Kiểm tra đầu-cuối chống viết ngược với nét không khép kín
          if (!isClosed) {
            if (startDist >= dist(drawnStart, targetEnd) || endDist >= dist(drawnEnd, targetStart)) {
              return { ok: false, overlapPct, reason: 'direction' };
            }
          }

          // Kiểm tra hướng viết liên tục theo từng đoạn trên toàn bộ nét
          let minSegCos = Infinity;
          let sumSegCos = 0;
          let segCount = 0;
          for (let k = 0; k < SAMPLE_COUNT - 1; k++) {
            const vD = unitVec(sampledDrawn[k], sampledDrawn[k + 1]);
            if (!vD) continue;
            let bestCos = -1;
            const jMin = Math.max(0, k - 2);
            const jMax = Math.min(SAMPLE_COUNT - 2, k + 2);
            for (let j = jMin; j <= jMax; j++) {
              const vT = unitVec(targetPts[j], targetPts[j + 1]);
              if (vT) {
                const c = dot(vD, vT);
                if (c > bestCos) bestCos = c;
              }
            }
            if (bestCos < minSegCos) minSegCos = bestCos;
            sumSegCos += bestCos;
            segCount++;
          }
          const avgSegCos = segCount > 0 ? sumSegCos / segCount : 0;

          if (minSegCos < 0.10 || avgSegCos < 0.70) {
            return { ok: false, overlapPct, reason: 'direction' };
          }

          if (startDist > 22 || endDist > 24 || drawnLen < targetLen * 0.65 || drawnLen > targetLen * 1.65) {
            return { ok: false, overlapPct, reason: 'overlap' };
          }

          if (overlapRatio < minOverlap) {
            return { ok: false, overlapPct, reason: 'overlap' };
          }

          return { ok: true, overlapPct, reason: 'ok' };
        }

        function completeCurrentCharacter() {
          if (isCompleted) return;
          isCompleted = true;
          totalCorrect++;
          const isFirstTry = wrongOnChar === 0;
          answers.push({ kind: 'kana', id: item.id, correct: isFirstTry });
          progress.recordAnswer('kana', item.id, isFirstTry, data.config.mastery);

          statusBar.innerHTML = `<span class="write-done-msg">🎉 Tuyệt vời! Bé đã viết xong chữ <strong>${item.char}</strong>!</span>`;
          doneBtn.disabled = false;
          doneBtn.classList.remove('disabled');
          doneBtn.classList.add('glow');
          genkouBox.classList.add('write-success-flash');

          playItemVoice().then(() => {
            const phrase = audio.getPraisePhrase(data);
            if (phrase && !isExited) {
              UI.showCheerBubble(phrase.text, phrase.vi, 'celebrate');
              audio.play(audio.audioFor('ui', phrase), { fallbackText: phrase.text });
            }
          });
        }

        // Pointer events trên Canvas
        let drawing = false;

        canvas.addEventListener('pointerdown', (e) => {
          if (isCompleted && mode === 'guided') return;
          e.preventDefault();
          canvas.setPointerCapture?.(e.pointerId);
          clearDemoTimers();
          demoLayer.innerHTML = '';
          drawing = true;
          activeStrokePts = [toVgCoords(e.clientX, e.clientY)];
          redrawCanvas();
        });

        canvas.addEventListener('pointermove', (e) => {
          if (!drawing || !activeStrokePts) return;
          e.preventDefault();
          const pt = toVgCoords(e.clientX, e.clientY);
          const last = activeStrokePts[activeStrokePts.length - 1];
          if (dist(pt, last) >= 1.2) {
            activeStrokePts.push(pt);
            redrawCanvas();
          }
        });

        function finishPointerStroke(e) {
          if (!drawing) return;
          drawing = false;
          const drawn = activeStrokePts || [];
          activeStrokePts = null;

          if (mode === 'freehand') {
            if (drawn.length >= 2 || polylineLength(drawn) >= 1) {
              freehandStrokes.push({ points: drawn, color: activeColor });
              audio.playSfx('click');
            }
            redrawCanvas();
            return;
          }

          // Guided mode: lưu nguyên nét thật của bé khi đạt >= 70% trùng nét & đúng hướng hoàn toàn
          const evalRes = evaluateGuidedStroke(drawn);
          if (evalRes.ok) {
            audio.playSfx('correct');
            completedGuidedStrokes.push({ points: drawn, color: activeColor });
            currentStrokeIdx++;
            wrongOnStroke = 0;
            redrawCanvas();
            renderSvgLayers();

            if (currentStrokeIdx >= strokePaths.length) {
              completeCurrentCharacter();
            } else {
              statusBar.innerHTML = `<span>🌟 Đạt <strong>${evalRes.overlapPct}%</strong> & đúng hướng! Viết nét <strong id="stroke-num-cur">${currentStrokeIdx + 1}</strong> / <strong>${strokePaths.length}</strong> nhé!</span>`;
            }
          } else {
            if (polylineLength(drawn) >= 2) {
              wrongOnChar++;
              wrongOnStroke++;
              totalWrong++;
              audio.playSfx('wrong');
              genkouBox.classList.add('shake');
              setTimeout(() => genkouBox.classList.remove('shake'), 450);

              if (evalRes.reason === 'direction') {
                statusBar.innerHTML = `<span style="color:#e11d48">🔄 Sai hướng viết rồi! Bé viết theo chiều mũi tên từ chấm đỏ ① nhé!</span>`;
              } else if (evalRes.reason === 'overlap') {
                statusBar.innerHTML = `<span style="color:#d97706">✏️ Mới trùng <strong>${evalRes.overlapPct}%</strong> nét (cần ≥ 70%). Bé viết bám sát nét mẫu hơn nhé!</span>`;
              } else {
                statusBar.innerHTML = `<span>Thử lại nét <strong>${currentStrokeIdx + 1}</strong> dài và rõ hơn từ chấm đỏ ① nhé!</span>`;
              }

              if (wrongOnStroke >= 2) {
                playDemoAnimation();
              }
            }
            redrawCanvas();
          }
        }

        canvas.addEventListener('pointerup', finishPointerStroke);
        canvas.addEventListener('pointercancel', finishPointerStroke);

        // Chuyển chế độ Tập theo nét / Viết tự do
        if (modeGuidedBtn) {
          modeGuidedBtn.onclick = () => {
            if (!hasStrokeData || mode === 'guided') return;
            audio.playSfx('click');
            mode = 'guided';
            currentStrokeIdx = 0;
            isCompleted = false;
            freehandStrokes = [];
            showCharacter(idx);
          };
        }

        if (modeFreeBtn) {
          modeFreeBtn.onclick = () => {
            if (mode === 'freehand') return;
            audio.playSfx('click');
            mode = 'freehand';
            isCompleted = false;
            showCharacter(idx);
          };
        }

        const demoBtn = root.querySelector('#btn-demo-strokes');
        if (demoBtn) demoBtn.onclick = playDemoAnimation;

        ghostBtn.onclick = () => {
          audio.playSfx('click');
          showGhost = !showGhost;
          ghostBtn.textContent = showGhost ? '🙈 Ẩn mẫu' : '👁️ Hiện mẫu';
          renderSvgLayers();
        };

        undoBtn.onclick = () => {
          if (mode === 'freehand') {
            if (freehandStrokes.length === 0) return;
            audio.playSfx('click');
            freehandStrokes.pop();
            redrawCanvas();
          } else {
            if (completedGuidedStrokes.length === 0 || isCompleted) return;
            audio.playSfx('click');
            completedGuidedStrokes.pop();
            currentStrokeIdx = Math.max(0, currentStrokeIdx - 1);
            renderSvgLayers();
            redrawCanvas();
            statusBar.innerHTML = `<span>Nét <strong id="stroke-num-cur">${currentStrokeIdx + 1}</strong> / <strong>${strokePaths.length}</strong> — Viết theo số ① nhé!</span>`;
          }
        };

        root.querySelector('#btn-clear-board').onclick = () => {
          audio.playSfx('click');
          clearDemoTimers();
          demoLayer.innerHTML = '';
          if (mode === 'freehand') {
            freehandStrokes = [];
            redrawCanvas();
          } else {
            completedGuidedStrokes = [];
            currentStrokeIdx = 0;
            isCompleted = false;
            doneBtn.disabled = true;
            doneBtn.classList.add('disabled');
            doneBtn.classList.remove('glow');
            genkouBox.classList.remove('write-success-flash');
            renderSvgLayers();
            redrawCanvas();
            statusBar.innerHTML = `<span>Nét <strong id="stroke-num-cur">1</strong> / <strong>${strokePaths.length}</strong> — Viết theo số ① nhé!</span>`;
          }
        };

        root.querySelectorAll('.color-dot').forEach(dot => {
          dot.onclick = () => {
            audio.playSfx('click');
            activeColor = dot.dataset.color;
            root.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
            dot.classList.add('active');
            renderSvgLayers();
          };
        });

        doneBtn.onclick = () => {
          if (mode === 'freehand') {
            if (freehandStrokes.length === 0) {
              audio.playSfx('wrong');
              statusBar.innerHTML = `<span style="color:#e11d48">Bé hãy viết thử chữ <strong>${item.char}</strong> vào ô trước đã nhé!</span>`;
              genkouBox.classList.add('shake');
              setTimeout(() => genkouBox.classList.remove('shake'), 450);
              return;
            }
            if (!isCompleted) {
              isCompleted = true;
              totalCorrect++;
              answers.push({ kind: 'kana', id: item.id, correct: true });
              progress.recordAnswer('kana', item.id, true, data.config.mastery);
            }
          }
          if (!isCompleted) return;
          audio.playSfx('click');
          currentIndex++;
          showCharacter(currentIndex);
        };

        renderSvgLayers();
        requestAnimationFrame(resizeCanvas);
      }

      showCharacter(0);
    });
  }
};
