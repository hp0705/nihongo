#!/usr/bin/env python3
"""
scripts/preview_art.py — Gộp 46 hình tượng SVG vào art/preview.html để duyệt nhanh.

Cách dùng:
    python scripts/preview_art.py
"""
import html
import json
import os

KANA_PATH = os.path.join("data", "kana.json")
STROKES_PATH = os.path.join("data", "strokes.json")
DECOR_PATH = os.path.join("data", "art_decor.json")
OUT_PATH = os.path.join("art", "preview.html")
ROW_ORDER = ["A", "KA", "SA", "TA", "NA", "HA", "MA", "YA", "RA", "WA", "N"]


def main():
    kana_list = json.load(open(KANA_PATH, encoding="utf-8"))["kana"]
    strokes = json.load(open(STROKES_PATH, encoding="utf-8"))["strokes"]
    decors = json.load(open(DECOR_PATH, encoding="utf-8"))["decor"]

    sections = []
    for row in ROW_ORDER:
        items = [k for k in kana_list if k["row"] == row]
        if not items:
            continue
        cards = []
        for k in items:
            n_strokes = len(strokes.get(k["char"], {}).get("paths", []))
            n_shapes = len(decors.get(k["char"], {}).get("shapes", []))
            cards.append(
                f'<div class="card">'
                f'<img src="{k["romaji"]}.svg" alt="{html.escape(k["char"])}" width="132" height="132" />'
                f'<div class="title">{k["char"]} <span>({k["romaji"]})</span></div>'
                f'<div class="img-label">{html.escape(k["image_vi"])}</div>'
                f'<div class="meta">{n_strokes} nét · {n_shapes} khối</div>'
                f'</div>'
            )
        sections.append(f'<section><h2>Hàng {row}</h2><div class="grid">{"".join(cards)}</div></section>')

    doc = f"""<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Duyệt 46 hình tượng Hiragana — Bé Mây</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@600;700;800&family=Zen+Maru+Gothic:wght@500;700;900&display=swap" rel="stylesheet" />
<style>
  * {{ -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }}
  img {{ -webkit-user-drag: none; pointer-events: none; }}
  body {{ font-family: 'Be Vietnam Pro', system-ui, sans-serif; background: #f8fafc; color: #1e293b; margin: 0; padding: 20px; }}
  header {{ max-width: 1080px; margin: 0 auto 16px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }}
  a.back {{ background: #0284c7; color: #fff; text-decoration: none; padding: 8px 16px; border-radius: 99px; font-weight: 700; }}
  section {{ max-width: 1080px; margin: 0 auto 20px; background: #fff; border-radius: 16px; padding: 14px 18px; box-shadow: 0 2px 8px rgba(0,0,0,.05); }}
  h2 {{ margin: 0 0 10px; font-size: 1rem; color: #0369a1; }}
  .grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }}
  .card {{ border: 1px solid #e2e8f0; border-radius: 14px; padding: 10px; text-align: center; background: #fcfdff; }}
  .card img {{ width: 128px; height: 128px; display: block; margin: 0 auto 6px; border-radius: 12px; }}
  .title {{ font-size: 1.2rem; font-weight: 800; }}
  .title span {{ font-size: .85rem; color: #64748b; font-weight: 600; }}
  .img-label {{ font-size: .88rem; color: #0f172a; font-weight: 700; margin-top: 2px; }}
  .meta {{ font-size: .75rem; color: #64748b; margin-top: 2px; }}
</style>
</head>
<body>
<header>
  <div><h1 style="margin:0;font-size:1.4rem;">🎨 Duyệt 46 hình tượng Hiragana</h1><p style="margin:4px 0 0;color:#64748b;font-size:.9rem;">Sửa riêng 1 chữ trong <code>data/art_decor.json</code> rồi chạy <code>python scripts/build_art.py &lt;chữ&gt;</code></p></div>
  <a class="back" href="../index.html">← Về app</a>
</header>
{"".join(sections)}
</body>
</html>
"""
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8", newline="\n") as f:
        f.write(doc)
    print(f"✅ Đã tạo trang duyệt {OUT_PATH} (46 hình)")


if __name__ == "__main__":
    main()
