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


def score_stroke(drawn, target, near=12, min_cov=0.70, min_pre=0.70):
    N = 32
    t_len = polyline_len(target)
    d_len = polyline_len(drawn)
    is_short = t_len < 36
    eff_near = max(near + 6, 18) if is_short else near
    min_r = 0.60 if is_short else min_cov
    min_p = 0.60 if is_short else min_pre
    if d_len < (max(1.5, t_len * 0.22) if is_short else max(2, t_len * 0.25)):
        return False, "too_short"
    T = sample_polyline(target, N)
    D = sample_polyline(drawn, N)
    cov = sum(1 for tp in T if min(dist(tp, dp) for dp in D) <= eff_near) / N
    pre = sum(1 for dp in D if min(dist(dp, tp) for tp in T) <= eff_near) / N
    sd, ed = dist(D[0], T[0]), dist(D[-1], T[-1])
    dir_ok = True
    if is_short:
        dir_ok = sd <= eff_near * 1.9
        tip = T[round((N - 1) * 0.75)]
        tl, dl = dist(T[0], tip), dist(D[0], D[-1])
        if dir_ok and tl > 1e-4 and dl > 1e-4:
            vt = ((tip[0] - T[0][0]) / tl, (tip[1] - T[0][1]) / tl)
            vd = ((D[-1][0] - D[0][0]) / dl, (D[-1][1] - D[0][1]) / dl)
            if vd[0] * vt[0] + vd[1] * vt[1] < 0.20:
                dir_ok = False
        if dir_ok and d_len > max(52, t_len * 2.6):
            return False, "precision"
    else:
        dir_ok = sd <= eff_near * 2.2
        if dir_ok and dist(T[0], T[-1]) > 15:
            if sd >= dist(D[0], T[-1]) and ed >= dist(D[-1], T[0]):
                dir_ok = False
        if dir_ok:
            step = 4
            limit = max(1, int((N - 1) * 0.90) - step)
            good, sum_cos, cnt = 0, 0.0, 0
            for k in range(limit + 1):
                dl = dist(D[k], D[k + step])
                if dl < 1e-4:
                    continue
                vd = ((D[k + step][0] - D[k][0]) / dl, (D[k + step][1] - D[k][1]) / dl)
                best = -1.0
                for j in range(max(0, k - 4), min(N - step, k + 5)):
                    tl = dist(T[j], T[j + step])
                    if tl >= 1e-4:
                        vt = ((T[j + step][0] - T[j][0]) / tl, (T[j + step][1] - T[j][1]) / tl)
                        best = max(best, vd[0] * vt[0] + vd[1] * vt[1])
                if best >= 0.15:
                    good += 1
                sum_cos += best
                cnt += 1
            if not cnt or sum_cos / cnt < 0.58 or good / cnt < 0.85:
                dir_ok = False
    if not dir_ok:
        return False, "direction"
    if cov < min_r:
        return False, "coverage"
    if pre < min_p:
        return False, "precision"
    return True, "ok"


def test_scoring_logic():
    # Kiểm tra thresholds thực tế trong js/writing/score.js
    js_src = open("js/writing/score.js", encoding="utf-8").read()
    for token in ("samplePoints: 32", "nearGuided: 12", "nearFree: 16", "shortStrokeLen: 36", "minCoverage: 0.70", "minPrecision: 0.70"):
        if token not in js_src:
            err(f"[score.js] thiếu cấu hình '{token}'")

    # Test nét mẫu ngang (15, 50) -> (90, 50)
    target = [(15, 50), (90, 50)]
    ok, r = score_stroke([(17, 52), (88, 49)], target, near=12)
    assert ok and r == "ok", f"Test viết đúng lỗi: {(ok, r)}"

    ok, r = score_stroke([(88, 50), (17, 50)], target, near=12)
    assert not ok and r == "direction", f"Test ngược hướng lỗi: {(ok, r)}"

    ok, r = score_stroke([(15, 50), (50, 50)], target, near=12)
    assert not ok and r == "coverage", f"Test viết thiếu lỗi: {(ok, r)}"

    scribble = [(15, 50), (50, 50), (50, 15), (90, 15), (90, 90), (20, 90), (90, 50)]
    ok, r = score_stroke(scribble, target, near=12)
    assert not ok, f"Test tô nguệch ngoạc phải fail: {(ok, r)}"

    # Test nét nhỏ có móc ngược kiểu KanjiVG (như う nét 1 / え nét 1)
    u_stroke1 = [(42, 15.5), (50, 17.5), (56, 18.5), (61, 19), (55, 24)]
    ok, r = score_stroke([(42, 16), (60, 19)], u_stroke1, near=12)
    assert ok and r == "ok", f"Test nét nhỏ thẳng (う1) phải đạt: {(ok, r)}"
    ok, r = score_stroke([(60, 19), (42, 16)], u_stroke1, near=12)
    assert not ok and r == "direction", f"Test nét nhỏ ngược hướng (う1) phải rớt: {(ok, r)}"

    # Test chế độ không mẫu: lệch nhỏ hơn nhưng co giãn khớp khung với ngưỡng 16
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
    ok_free = all(score_stroke(scaled[i], target_two[i], near=16)[0] for i in range(2))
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

    # 5. Kiểm tra dữ liệu Bước 2 (từ vựng), Katakana (71), Kanji Lớp 1 (80) & thuật toán chấm nét
    vocab_path = os.path.join("old", "data", "vocabulary_ja.json")
    if not os.path.exists(vocab_path):
        err(f"[step2] thiếu {vocab_path}")
    else:
        hw = [w for w in json.load(open(vocab_path, encoding="utf-8")).get("words", []) if w.get("script", "hiragana") == "hiragana"]
        if len(hw) < 100:
            err(f"[step2] số từ Hiragana quá ít: {len(hw)}")

    kata_path = os.path.join("old", "data", "kana_katakana.json")
    kanji_path = os.path.join("old", "data", "kanji_grade1.json")
    old_strokes_path = os.path.join("old", "data", "strokes_ja.json")
    if not (os.path.exists(kata_path) and os.path.exists(kanji_path) and os.path.exists(old_strokes_path)):
        err("[extra] thiếu dữ liệu Katakana/Kanji/strokes trong old/data/")
    else:
        kata_list = json.load(open(kata_path, encoding="utf-8")).get("kana", [])
        kanji_list = json.load(open(kanji_path, encoding="utf-8")).get("kanji", [])
        old_strokes = json.load(open(old_strokes_path, encoding="utf-8")).get("strokes", {})
        if len(kata_list) != 71:
            err(f"[katakana] cần 71 chữ, có {len(kata_list)}")
        if len(kanji_list) != 80:
            err(f"[kanji] cần 80 chữ, có {len(kanji_list)}")
        missing_k = [x["char"] for x in kata_list + kanji_list if x["char"] not in old_strokes]
        if missing_k:
            err(f"[strokes_ja] thiếu nét cho {missing_k[:5]}")

    test_scoring_logic()

    # 6. Cảnh báo file JS dài hơn ~220 dòng & cấm liên kết Shinkansen cũ
    for root_dir, _, files in os.walk("js"):
        for fn in files:
            if fn.endswith(".js"):
                path = os.path.join(root_dir, fn)
                src = open(path, encoding="utf-8").read()
                lines = src.count("\n") + (1 if src and not src.endswith("\n") else 0)
                if lines > 220:
                    warn(f"[size] {path}: {lines} dòng (nên tách nhỏ ≤ 220 dòng)")
                if "old/index.html" in src or "Shinkansen" in src:
                    err(f"[cleanup] {path} còn liên kết cũ (old/index.html / Shinkansen)")

    print(f"Chữ: {len(kana)}/46 | Nét: {len(strokes)}/46 | Ngày lộ trình: {len(schedule)}")
    for w in WARNINGS:
        print("  ⚠️", w)
    for e in ERRORS:
        print("  ❌", e)
    print("✅ CHECK PASS" if not ERRORS else f"❌ {len(ERRORS)} lỗi")
    sys.exit(1 if ERRORS else 0)


if __name__ == "__main__":
    main()
