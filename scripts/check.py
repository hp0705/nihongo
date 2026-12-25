#!/usr/bin/env python3
"""
scripts/check.py — Kiểm tra toàn bộ dữ liệu, 46 hình tượng SVG, 46 âm thanh,
lộ trình 2 học 1 ôn, độ dài file JS và chạy thử thuật toán chấm điểm tập viết.

Cách dùng:
    python scripts/check.py
"""
import json
import math
import os
import re
import sys
import xml.etree.ElementTree as ET

ERRORS = []
WARNINGS = []


def err(msg):
    ERRORS.append(msg)


def warn(msg):
    WARNINGS.append(msg)


def dist(a, b):
    return math.hypot(b[0] - a[0], b[1] - a[1])


def polyline_len(pts):
    return sum(dist(pts[i - 1], pts[i]) for i in range(1, len(pts)))


def sample_polyline(pts, n=32):
    total = polyline_len(pts)
    if total < 1e-4:
        return [pts[0]] * n
    out = [pts[0]]
    si, ss = 0, 0.0
    for i in range(1, n - 1):
        target = (i / (n - 1)) * total
        while si < len(pts) - 2 and ss + dist(pts[si], pts[si + 1]) < target:
            ss += dist(pts[si], pts[si + 1])
            si += 1
        a, b = pts[si], pts[si + 1]
        sl = dist(a, b)
        t = (target - ss) / sl if sl > 1e-4 else 0.0
        out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    out.append(pts[-1])
    return out


def score_stroke(drawn, target, near=10, min_cov=0.70, min_pre=0.70):
    N = 32
    t_len = polyline_len(target)
    if polyline_len(drawn) < max(2, t_len * 0.25):
        return False, "too_short"
    T = sample_polyline(target, N)
    D = sample_polyline(drawn, N)
    cov = sum(1 for tp in T if min(dist(tp, dp) for dp in D) <= near) / N
    pre = sum(1 for dp in D if min(dist(dp, tp) for tp in T) <= near) / N
    sd, ed = dist(D[0], T[0]), dist(D[-1], T[-1])
    dir_ok = sd <= near * 2.2
    if dir_ok and dist(T[0], T[-1]) > 15:
        if sd >= dist(D[0], T[-1]) and ed >= dist(D[-1], T[0]):
            dir_ok = False
    if dir_ok:
        min_cos, sum_cos, cnt = 1.0, 0.0, 0
        for k in range(N - 1):
            dl = dist(D[k], D[k + 1])
            if dl < 1e-4:
                continue
            vd = ((D[k + 1][0] - D[k][0]) / dl, (D[k + 1][1] - D[k][1]) / dl)
            best = -1.0
            for j in range(max(0, k - 3), min(N - 1, k + 4)):
                tl = dist(T[j], T[j + 1])
                if tl >= 1e-4:
                    vt = ((T[j + 1][0] - T[j][0]) / tl, (T[j + 1][1] - T[j][1]) / tl)
                    best = max(best, vd[0] * vt[0] + vd[1] * vt[1])
            min_cos = min(min_cos, best)
            sum_cos += best
            cnt += 1
        if min_cos < 0.15 or (cnt and sum_cos / cnt < 0.65):
            dir_ok = False
    if not dir_ok:
        return False, "direction"
    if cov < min_cov:
        return False, "coverage"
    if pre < min_pre:
        return False, "precision"
    return True, "ok"


def test_scoring_logic():
    # Kiểm tra thresholds thực tế trong js/writing/score.js
    js_src = open("js/writing/score.js", encoding="utf-8").read()
    for token in ("samplePoints: 32", "nearGuided: 10", "nearFree: 14", "minCoverage: 0.70", "minPrecision: 0.70"):
        if token not in js_src:
            err(f"[score.js] thiếu cấu hình '{token}'")

    # Test nét mẫu ngang (15, 50) -> (90, 50)
    target = [(15, 50), (90, 50)]
    ok, r = score_stroke([(17, 52), (88, 49)], target, near=10)
    assert ok and r == "ok", f"Test viết đúng lỗi: {(ok, r)}"

    ok, r = score_stroke([(88, 50), (17, 50)], target, near=10)
    assert not ok and r == "direction", f"Test ngược hướng lỗi: {(ok, r)}"

    ok, r = score_stroke([(15, 50), (50, 50)], target, near=10)
    assert not ok and r == "coverage", f"Test viết thiếu lỗi: {(ok, r)}"

    scribble = [(15, 50), (50, 50), (50, 15), (90, 15), (90, 90), (20, 90), (90, 50)]
    ok, r = score_stroke(scribble, target, near=10)
    assert not ok, f"Test tô nguệch ngoạc phải fail: {(ok, r)}"

    # Test chế độ không mẫu: lệch nhỏ hơn nhưng co giãn khớp khung với ngưỡng 14
    def norm(strokes_u, strokes_t):
        def b(ss):
            xs = [p[0] for s in ss for p in s]
            ys = [p[1] for s in ss for p in s]
            return min(xs), min(ys), max(xs), max(ys)
        ux0, uy0, ux1, uy1 = b(strokes_u)
        tx0, ty0, tx1, ty1 = b(strokes_t)
        scale = max(tx1 - tx0, ty1 - ty0, 10) / max(ux1 - ux0, uy1 - uy0, 10)
        ucx, ucy = (ux0 + ux1) / 2, (uy0 + uy1) / 2
        tcx, tcy = (tx0 + tx1) / 2, (ty0 + ty1) / 2
        return [[(tcx + (p[0] - ucx) * scale, tcy + (p[1] - ucy) * scale) for p in s] for s in strokes_u]

    small_user = [[(20, 20), (50, 20)], [(20, 40), (50, 40)]]
    target_two = [[(15, 30), (90, 30)], [(15, 75), (90, 75)]]
    scaled = norm(small_user, target_two)
    ok_free = all(score_stroke(scaled[i], target_two[i], near=14)[0] for i in range(2))
    assert ok_free, "Test không mẫu co giãn phải pass!"


def main():
    kana = json.load(open("data/kana.json", encoding="utf-8"))["kana"]
    strokes = json.load(open("data/strokes.json", encoding="utf-8"))["strokes"]
    schedule = json.load(open("data/schedule.json", encoding="utf-8"))["days"]
    decors = json.load(open("data/art_decor.json", encoding="utf-8"))["decor"]
    praise = json.load(open("data/praise.json", encoding="utf-8"))

    # 1. Đủ 46 chữ & nét
    if len(kana) != 46:
        err(f"[kana.json] cần 46 chữ, có {len(kana)}")
    kana_ids = {k["id"] for k in kana}
    if len(kana_ids) != 46:
        err("[kana.json] bị trùng id")

    # 2. Đủ 46 SVG + audio + strokes
    for k in kana:
        ch, rom = k["char"], k["romaji"]
        if ch not in strokes or not strokes[ch].get("paths"):
            err(f"[strokes.json] thiếu nét cho '{ch}'")
        if len(decors.get(ch, {}).get("shapes", [])) > 8:
            err(f"[art_decor.json] '{ch}' quá 8 khối trang trí")
        if not os.path.exists(k["art"]):
            err(f"[art] thiếu {k['art']}")
        else:
            root = ET.parse(k["art"]).getroot()
            kana_g = next((e for e in root if e.attrib.get("class") == "kana-strokes"), None)
            if kana_g is None:
                err(f"[{k['art']}] thiếu nhóm class='kana-strokes'")
            else:
                for p in kana_g:
                    if "transform" in p.attrib:
                        err(f"[{k['art']}] không được transform nét chữ KanjiVG")
        if not os.path.exists(k["audio"]):
            err(f"[audio] thiếu {k['audio']}")

    if not os.path.exists("art/preview.html"):
        err("[art] thiếu trang duyệt art/preview.html")

    # 3. Âm thanh lời khen
    for p in praise.get("praise", []) + praise.get("encourage", []):
        if not os.path.exists(p["audio"]):
            err(f"[praise] thiếu {p['audio']}")

    # 4. Lộ trình 2 học 1 ôn
    learned = []
    days_by_num = {d["day"]: d for d in schedule}
    for d in schedule:
        if d["type"] == "learn":
            learned.extend(d["kana_ids"])
            if not (2 <= len(d["kana_ids"]) <= 3):
                warn(f"[schedule] ngày {d['day']} có {len(d['kana_ids'])} chữ")
        elif d["type"] == "review":
            ro = d.get("review_of", [])
            if len(ro) != 2:
                err(f"[schedule] ngày ôn {d['day']} phải ôn 2 ngày học trước")
            for r in ro:
                if r not in days_by_num or days_by_num[r]["type"] != "learn":
                    err(f"[schedule] ngày ôn {d['day']} trỏ tới ngày không hợp lệ: {r}")
    if set(learned) != kana_ids or len(learned) != 46:
        err(f"[schedule] lộ trình phải phủ đúng 46 chữ duy nhất (thực tế: {len(learned)}/{len(set(learned))})")

    # 5. Kiểm tra thuật toán chấm nét
    test_scoring_logic()

    # 6. Cảnh báo file JS dài hơn ~220 dòng (mỗi file một việc, tiết kiệm token)
    for root_dir, _, files in os.walk("js"):
        for fn in files:
            if fn.endswith(".js"):
                path = os.path.join(root_dir, fn)
                lines = sum(1 for _ in open(path, encoding="utf-8"))
                if lines > 220:
                    warn(f"[size] {path}: {lines} dòng (nên tách nhỏ ≤ 220 dòng)")

    print(f"Chữ: {len(kana)}/46 | Nét: {len(strokes)}/46 | Ngày lộ trình: {len(schedule)}")
    for w in WARNINGS:
        print("  ⚠️", w)
    for e in ERRORS:
        print("  ❌", e)
    print("✅ CHECK PASS" if not ERRORS else f"❌ {len(ERRORS)} lỗi")
    sys.exit(1 if ERRORS else 0)


if __name__ == "__main__":
    main()
