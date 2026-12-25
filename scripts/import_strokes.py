#!/usr/bin/env python3
"""
scripts/import_strokes.py — KanjiVG (hoặc old/data/strokes_ja.json) -> data/strokes.json

Cách dùng:
    python scripts/import_strokes.py          # xuất toàn bộ 46 chữ Hiragana
    python scripts/import_strokes.py ね       # cập nhật riêng 1 chữ
    python scripts/import_strokes.py ne       # cập nhật riêng theo romaji
    python scripts/import_strokes.py --fetch  # tải lại trực tiếp từ KanjiVG
"""
import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET

KANJIVG_URL = "https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/{code:05x}.svg"
KANA_PATH = os.path.join("data", "kana.json")
OLD_STROKES_PATH = os.path.join("old", "data", "strokes_ja.json")
OUT_PATH = os.path.join("data", "strokes.json")


def compact_path(d: str) -> str:
    d = re.sub(r"\s+", " ", d.strip())
    return re.sub(r"(-?\d+\.\d+)", lambda m: f"{float(m.group(1)):.1f}".rstrip("0").rstrip("."), d)


def parse_start(d: str):
    m = re.match(r"^\s*[Mm]\s*(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)", d)
    if not m:
        return [54.5, 54.5]
    return [round(float(m.group(1)), 1), round(float(m.group(2)), 1)]


def fetch_kanjivg(ch: str):
    url = KANJIVG_URL.format(code=ord(ch))
    req = urllib.request.Request(url, headers={"User-Agent": "MayHiragana/1.0"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        svg_text = resp.read().decode("utf-8")
    start = svg_text.find("<svg")
    if start == -1:
        raise RuntimeError(f"Không thấy <svg> cho '{ch}'")
    root = ET.fromstring(svg_text[start:])
    paths, starts = [], []
    for elem in root.iter():
        if elem.tag.split("}")[-1] == "path" and elem.attrib.get("d"):
            cd = compact_path(elem.attrib["d"])
            paths.append(cd)
            starts.append(parse_start(cd))
    if not paths:
        raise RuntimeError(f"Không có nét cho '{ch}'")
    return {"paths": paths, "starts": starts}


def resolve_targets(kana_list, args):
    if not args:
        return kana_list
    targets = []
    for a in args:
        hit = next((k for k in kana_list if k["char"] == a or k["romaji"] == a or k["id"] == a), None)
        if not hit:
            raise SystemExit(f"Không tìm thấy chữ '{a}' trong {KANA_PATH}")
        targets.append(hit)
    return targets


def main():
    raw_args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force_fetch = "--fetch" in sys.argv[1:]

    with open(KANA_PATH, encoding="utf-8") as f:
        kana_list = json.load(f)["kana"]

    old_strokes = {}
    if not force_fetch and os.path.exists(OLD_STROKES_PATH):
        with open(OLD_STROKES_PATH, encoding="utf-8") as f:
            old_strokes = json.load(f).get("strokes", {})

    existing = {}
    if os.path.exists(OUT_PATH):
        with open(OUT_PATH, encoding="utf-8") as f:
            existing = json.load(f).get("strokes", {})

    targets = resolve_targets(kana_list, raw_args)
    for k in targets:
        ch = k["char"]
        if not force_fetch and ch in old_strokes:
            entry = old_strokes[ch]
            existing[ch] = {
                "paths": [compact_path(p) for p in entry["paths"]],
                "starts": entry.get("starts") or [parse_start(p) for p in entry["paths"]],
            }
            src = "old"
        else:
            existing[ch] = fetch_kanjivg(ch)
            src = "kanjivg"
        print(f"  {ch} ({k['romaji']}): {len(existing[ch]['paths'])} nét [{src}]")

    ordered = {k["char"]: existing[k["char"]] for k in kana_list if k["char"] in existing}
    out = {
        "version": "1.0.0",
        "source": "KanjiVG by Ulrich Apel (CC BY-SA 3.0)",
        "viewBox": 109,
        "strokes": ordered,
    }
    os.makedirs("data", exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8", newline="\n") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print(f"✅ Đã lưu {len(ordered)}/46 chữ vào {OUT_PATH}")


if __name__ == "__main__":
    main()
