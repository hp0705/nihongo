/**
 * js/writing/guides.js — Vẽ lớp nét mờ, chấm xanh bắt đầu, mũi tên hướng viết và hoạt ảnh vẽ mẫu.
 */

import { THRESHOLDS } from './score.js';

export function sampleSvgPath(measureEl, d, n = THRESHOLDS.samplePoints) {
  measureEl.setAttribute('d', d);
  const len = measureEl.getTotalLength();
  return Array.from({ length: n }, (_, i) => {
    const p = measureEl.getPointAtLength((i / (n - 1)) * len);
    return { x: p.x, y: p.y };
  });
}

function arrowHtml(measureEl, d) {
  measureEl.setAttribute('d', d);
  const len = measureEl.getTotalLength();
  if (len < 6) return '';
  const tip = measureEl.getPointAtLength(len * 0.9);
  const prev = measureEl.getPointAtLength(Math.max(0, len * 0.9 - 4));
  const deg = Math.atan2(tip.y - prev.y, tip.x - prev.x) * (180 / Math.PI);
  return `<polygon points="-4.5,-3.4 4.5,0 -4.5,3.4" fill="#0284c7" transform="translate(${tip.x.toFixed(1)},${tip.y.toFixed(1)}) rotate(${deg.toFixed(1)})"/>`;
}

export function renderGuides({ guided, doneChar, paths, starts, strokeIdx, ghostG, guideG, measureEl }) {
  if (!guided || doneChar) {
    ghostG.innerHTML = '';
    guideG.innerHTML = '';
    return;
  }
  ghostG.innerHTML = paths.map(d => `<path d="${d}" fill="none" stroke="#cbd5e1" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  const curD = paths[strokeIdx];
  const st = starts[strokeIdx] || [54.5, 54.5];
  guideG.innerHTML = curD
    ? `<path d="${curD}" fill="none" stroke="#7dd3fc" stroke-width="5" stroke-dasharray="4 5" stroke-linecap="round"/>${arrowHtml(measureEl, curD)}<circle cx="${st[0]}" cy="${st[1]}" r="6.5" fill="#0284c7" stroke="#fff" stroke-width="1.6"/><text x="${st[0]}" y="${st[1] + 2.3}" text-anchor="middle" font-size="6.5" font-weight="900" fill="#fff">${strokeIdx + 1}</text>`
    : '';
}

export function playDemo({ paths, singleIdx = null, demoG, timers, clearTimers }) {
  clearTimers();
  demoG.innerHTML = '';
  const list = singleIdx === null ? paths.map((d, i) => [d, i]) : [[paths[singleIdx], singleIdx]];
  list.forEach(([d], order) => {
    timers.push(setTimeout(() => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', '#0ea5e9');
      p.setAttribute('stroke-width', '7');
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('stroke-linejoin', 'round');
      demoG.appendChild(p);
      const len = p.getTotalLength();
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = len;
      p.getBoundingClientRect();
      p.style.transition = 'stroke-dashoffset 600ms ease';
      p.style.strokeDashoffset = 0;
    }, order * 700));
  });
  timers.push(setTimeout(() => { demoG.innerHTML = ''; }, list.length * 700 + 800));
}
