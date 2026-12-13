#!/usr/bin/env python3
"""
scripts/fetch_strokes.py
Tải dữ liệu thứ tự nét chuẩn từ KanjiVG (CC BY-SA 3.0) cho toàn bộ
Hiragana (71), Katakana (71) và Kanji lớp 1 (80), lưu vào data/strokes_ja.json.

Chạy từ thư mục gốc repo:
    python scripts/fetch_strokes.py
"""

import concurrent.futures
import json
import os
import re
import urllib.request
import xml.etree.ElementTree as ET

KANJIVG_URL = "https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/{code:05x}.svg"

HIRAGANA_CHARS = list(
    "あいうえおかきくけこさしすせそたちつてと"
    "なにぬねのはひふへほまみむめもやゆよらりるれろわをん"
    "がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ"
)

KATAKANA_CHARS = list(
    "アイウエオカキクケコサシスセソタチツテト"
    "ナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン"
    "ガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポ"
)

KANJI_GRADE1_CHARS = list(
    "一二三四五六七八九十百千円年名"
    "日月火水木山川田土石天空雨夕気"
    "花草竹林森犬虫貝生休人男女子王"
    "目耳口手足上下左右中大小白赤青"
    "学校本文字車糸玉金音見立入出力"
    "早先正村町"
)


def compact_path(d: str) -> str:
    """Rút gọn số thập phân trong SVG path d xuống 1 chữ số thập phân để file gọn."""
    d = re.sub(r"\s+", " ", d.strip())
    return re.sub(r"(-?\d+\.\d+)", lambda m: f"{float(m.group(1)):.1f}".rstrip("0").rstrip("."), d)


def parse_start_point(d: str):
    """Lấy tọa độ [x, y] điểm bắt đầu của lệnh M/m đầu tiên trong path."""
    m = re.match(r"^\s*[Mm]\s*(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)", d)
    if not m:
        return [54.5, 54.5]
    return [round(float(m.group(1)), 1), round(float(m.group(2)), 1)]


def fetch_char_stroke(ch: str):
    code = ord(ch)
    url = KANJIVG_URL.format(code=code)
    req = urllib.request.Request(url, headers={"User-Agent": "NihongoAdventure/2.0"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        svg_text = resp.read().decode("utf-8")

    # Parse XML (KanjiVG đôi khi có DOCTYPE nên bỏ header trước <svg)
    svg_start = svg_text.find("<svg")
    if svg_start == -1:
        raise RuntimeError(f"Không tìm thấy thẻ <svg> cho '{ch}' ({code:05x})")
    root = ET.fromstring(svg_text[svg_start:])

    paths = []
    starts = []
    # KanjiVG đặt toàn bộ nét theo thứ tự trong <g id="kvg:StrokePaths_...">
    # Tránh lấy các <text> trong kvg:StrokeNumbers_...
    for elem in root.iter():
        tag = elem.tag.split("}")[-1]
        if tag == "path":
            d = elem.attrib.get("d")
            if d:
                cd = compact_path(d)
                paths.append(cd)
                starts.append(parse_start_point(cd))

    if not paths:
        raise RuntimeError(f"Không có nét nào cho '{ch}' ({code:05x})")

    return ch, {"paths": paths, "starts": starts}


def main():
    all_chars = HIRAGANA_CHARS + KATAKANA_CHARS + KANJI_GRADE1_CHARS
    assert len(HIRAGANA_CHARS) == 71, len(HIRAGANA_CHARS)
    assert len(KATAKANA_CHARS) == 71, len(KATAKANA_CHARS)
    assert len(KANJI_GRADE1_CHARS) == 80, len(KANJI_GRADE1_CHARS)
    assert len(set(all_chars)) == 222, "Có ký tự trùng!"

    print(f"Đang tải dữ liệu nét KanjiVG cho {len(all_chars)} ký tự...")
    strokes = {}
    errors = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as ex:
        fut_map = {ex.submit(fetch_char_stroke, ch): ch for ch in all_chars}
        for fut in concurrent.futures.as_completed(fut_map):
            ch = fut_map[fut]
            try:
                c, data = fut.result()
                strokes[c] = data
            except Exception as e:
                errors.append((ch, str(e)))

    if errors:
        print(f"❌ Lỗi khi tải {len(errors)} ký tự:")
        for ch, err in errors:
            print(f"  - {ch} (U+{ord(ch):04X}): {err}")
        raise SystemExit(1)

    ordered_strokes = {ch: strokes[ch] for ch in all_chars}
    out = {
        "version": "1.0.0",
        "source": "KanjiVG by Ulrich Apel (CC BY-SA 3.0)",
        "viewBox": 109,
        "strokes": ordered_strokes,
    }

    os.makedirs("data", exist_ok=True)
    out_path = os.path.join("data", "strokes_ja.json")
    with open(out_path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")

    size_kb = os.path.getsize(out_path) / 1024
    print(f"✅ Đã lưu {len(ordered_strokes)} ký tự vào {out_path} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
