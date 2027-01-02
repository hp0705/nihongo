/**
 * js/writing/score.js — Hàm thuần chấm điểm tập viết Hiragana (không phụ thuộc DOM).
 * Nới lỏng hợp lý cho nét nhỏ/ngắn để bé 4 tuổi dễ viết đúng mà vẫn chặn viết ngược / tô bừa.
 */

export const THRESHOLDS = {
  samplePoints: 32,
  nearGuided: 12,
  nearFree: 16,
  shortStrokeLen: 36,
  shortNearBoost: 6,
  shortMinOverlap: 0.60,
  minCoverage: 0.70,
  minPrecision: 0.70,
  minDirDot: 0.15,
  minDirRatio: 0.85,
  minAvgDirDot: 0.58,
  startDistFactor: 2.2,
  maxWrongBeforeDemo: 3
};

export const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

export function polylineLength(pts) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i]);
  return len;
}

export function samplePolyline(pts, n = THRESHOLDS.samplePoints) {
  if (!pts || pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: n }, () => ({ x: pts[0].x, y: pts[0].y }));
  const total = polylineLength(pts);
  if (total < 1e-4) return Array.from({ length: n }, () => ({ x: pts[0].x, y: pts[0].y }));

  const out = [{ x: pts[0].x, y: pts[0].y }];
  let segIdx = 0;
  let segStart = 0;
  for (let i = 1; i < n - 1; i++) {
    const target = (i / (n - 1)) * total;
    while (segIdx < pts.length - 2) {
      const segLen = dist(pts[segIdx], pts[segIdx + 1]);
      if (segStart + segLen >= target) break;
      segStart += segLen;
      segIdx++;
    }
    const a = pts[segIdx];
    const b = pts[segIdx + 1];
    const segLen = dist(a, b);
    const t = segLen > 1e-4 ? (target - segStart) / segLen : 0;
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
  return out;
}

function unitVec(a, b) {
  const d = dist(a, b);
  return d < 1e-4 ? null : { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
}

function minDistToSet(p, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const d = dist(p, pts[i]);
    if (d < best) best = d;
  }
  return best;
}

export function scoreStroke(drawnPts, targetPts, near = THRESHOLDS.nearGuided) {
  if (!drawnPts || drawnPts.length < 2 || !targetPts || targetPts.length < 2) {
    return { ok: false, coverage: 0, precision: 0, directionOk: false, startDist: Infinity, reason: 'too_short' };
  }
  const tLen = polylineLength(targetPts);
  const dLen = polylineLength(drawnPts);
  const isShort = tLen < THRESHOLDS.shortStrokeLen;
  const effNear = isShort ? Math.max(near + THRESHOLDS.shortNearBoost, 18) : near;
  const minRatio = isShort ? THRESHOLDS.shortMinOverlap : THRESHOLDS.minCoverage;
  const minPrec = isShort ? THRESHOLDS.shortMinOverlap : THRESHOLDS.minPrecision;

  const minLen = isShort ? Math.max(1.5, tLen * 0.22) : Math.max(2, tLen * 0.25);
  if (dLen < minLen) {
    return { ok: false, coverage: 0, precision: 0, directionOk: false, startDist: dist(drawnPts[0], targetPts[0]), reason: 'too_short' };
  }

  const N = THRESHOLDS.samplePoints;
  const T = samplePolyline(targetPts, N);
  const D = samplePolyline(drawnPts, N);

  let covHit = 0;
  for (const tp of T) if (minDistToSet(tp, D) <= effNear) covHit++;
  let preHit = 0;
  for (const dp of D) if (minDistToSet(dp, T) <= effNear) preHit++;

  const coverage = covHit / N;
  const precision = preHit / N;
  const startDist = dist(D[0], T[0]);
  const endDist = dist(D[N - 1], T[N - 1]);
  const isClosed = dist(T[0], T[N - 1]) <= 15;

  let directionOk = true;
  if (isShort) {
    directionOk = startDist <= effNear * 1.9;
    const tipIdx = Math.round((N - 1) * 0.75);
    const vt = unitVec(T[0], T[tipIdx]) || unitVec(T[0], T[N - 1]);
    const vd = unitVec(D[0], D[N - 1]);
    if (directionOk && vt && vd && (vd.x * vt.x + vd.y * vt.y) < 0.20) {
      directionOk = false;
    }
    if (directionOk && dLen > Math.max(52, tLen * 2.6)) {
      return { ok: false, coverage, precision: 0, directionOk: true, startDist, reason: 'precision' };
    }
  } else {
    directionOk = startDist <= effNear * THRESHOLDS.startDistFactor;
    if (directionOk && !isClosed && dist(T[0], T[N - 1]) > 8) {
      if (startDist >= dist(D[0], T[N - 1]) && endDist >= dist(D[N - 1], T[0])) {
        directionOk = false;
      }
    }
    if (directionOk) {
      const step = 4;
      const limit = Math.max(1, Math.floor((N - 1) * 0.90) - step);
      let good = 0, sumCos = 0, count = 0;
      for (let k = 0; k <= limit; k++) {
        const vd = unitVec(D[k], D[k + step]);
        if (!vd) continue;
        let best = -1;
        for (let j = Math.max(0, k - 4); j <= Math.min(N - 1 - step, k + 4); j++) {
          const vt = unitVec(T[j], T[j + step]);
          if (vt) best = Math.max(best, vd.x * vt.x + vd.y * vt.y);
        }
        if (best >= THRESHOLDS.minDirDot) good++;
        sumCos += best;
        count++;
      }
      const avgCos = count ? sumCos / count : 0;
      const okRatio = count ? good / count : 0;
      if (avgCos < THRESHOLDS.minAvgDirDot || okRatio < THRESHOLDS.minDirRatio) {
        directionOk = false;
      }
    }
  }

  let reason = 'ok';
  if (!directionOk) reason = 'direction';
  else if (coverage < minRatio) reason = 'coverage';
  else if (precision < minPrec) reason = 'precision';

  return { ok: reason === 'ok', coverage, precision, directionOk, startDist, reason };
}

function getBounds(strokes) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const s of strokes) {
    for (const p of s) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
  }
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
}

export function normalizeStrokesToBox(userStrokes, targetStrokes) {
  const ub = getBounds(userStrokes);
  const tb = getBounds(targetStrokes);
  const scale = Math.max(tb.w, tb.h, 10) / Math.max(ub.w, ub.h, 10);
  return userStrokes.map(s => s.map(p => ({
    x: tb.cx + (p.x - ub.cx) * scale,
    y: tb.cy + (p.y - ub.cy) * scale
  })));
}

export function scoreFreeCharacter(userStrokes, targetStrokes) {
  if (!userStrokes || userStrokes.length !== targetStrokes.length) {
    return { ok: false, failedIndices: [], details: [], reason: 'stroke_count' };
  }
  const scaled = normalizeStrokesToBox(userStrokes, targetStrokes);
  const details = targetStrokes.map((tPts, i) => scoreStroke(scaled[i], tPts, THRESHOLDS.nearFree));
  const failedIndices = details.map((d, i) => (d.ok ? -1 : i)).filter(i => i >= 0);
  return { ok: failedIndices.length === 0, failedIndices, details, reason: failedIndices.length === 0 ? 'ok' : 'stroke_fail' };
}
