#!/usr/bin/env python3
"""
scripts/build_art.py — Ghép nét KanjiVG (data/strokes.json) và trang trí (data/art_decor.json) -> art/*.svg

Cách dùng:
    python scripts/build_art.py       # tạo đủ 46 file art/*.svg
    python scripts/build_art.py ね    # tạo lại riêng 1 chữ
    python scripts/build_art.py ne    # tạo lại riêng theo romaji
"""
import html
import json
import os
import sys

KANA_PATH = os.path.join("data", "kana.json")
STROKES_PATH = os.path.join("data", "strokes.json")
DECOR_PATH = os.path.join("data", "art_decor.json")
OUT_DIR = "art"


def shape_to_svg(s: dict) -> str:
    tag = s["t"]
    attrs = " ".join(f'{k}="{html.escape(str(v), quote=True)}"' for k, v in s.items() if k != "t")
    return f'  <{tag} {attrs} />'


def build_svg(k: dict, stroke_paths: list, decor: dict) -> str:
    bg = decor.get("bg", "#ffffff")
    shapes = decor.get("shapes", [])
    if len(shapes) > 8:
        raise ValueError(f"{k['char']}: {len(shapes)} khối trang trí (> 8)")

    decor_lines = "\n".join(shape_to_svg(s) for s in shapes)
    kana_lines = "\n".join(
        f'  <path d="{d}" fill="none" stroke="#1e293b" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" />'
        for d in stroke_paths
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 109 109" role="img" aria-label="{html.escape(k["char"] + " - " + k["image_vi"])}">\n'
        f'  <rect width="109" height="109" rx="18" fill="{bg}" />\n'
        f'  <g class="decor">\n{decor_lines}\n  </g>\n'
        f'  <g class="kana-strokes">\n{kana_lines}\n  </g>\n'
        f'</svg>\n'
    )


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    kana_list = json.load(open(KANA_PATH, encoding="utf-8"))["kana"]
    strokes = json.load(open(STROKES_PATH, encoding="utf-8"))["strokes"]
    decors = json.load(open(DECOR_PATH, encoding="utf-8"))["decor"]

    if args:
        targets = []
        for a in args:
            hit = next((k for k in kana_list if k["char"] == a or k["romaji"] == a or k["id"] == a), None)
            if not hit:
                raise SystemExit(f"Không tìm thấy chữ '{a}' trong {KANA_PATH}")
            targets.append(hit)
    else:
        targets = kana_list

    os.makedirs(OUT_DIR, exist_ok=True)
    for k in targets:
        ch = k["char"]
        if ch not in strokes:
            raise SystemExit(f"Thiếu nét cho '{ch}' trong {STROKES_PATH}")
        decor = decors.get(ch, {"bg": "#ffffff", "shapes": []})
        svg = build_svg(k, strokes[ch]["paths"], decor)
        out_path = os.path.join(OUT_DIR, f"{k['romaji']}.svg")
        with open(out_path, "w", encoding="utf-8", newline="\n") as f:
            f.write(svg)
        print(f"  tạo {out_path} ({ch} - {k['image_vi']}, {len(decor.get('shapes', []))} khối)")
    print(f"✅ Đã xuất {len(targets)} file SVG vào {OUT_DIR}/")


if __name__ == "__main__":
    main()
