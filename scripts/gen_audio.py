#!/usr/bin/env python3
"""
scripts/gen_audio.py — Tạo file mp3 còn thiếu từ data/kana.json và data/praise.json bằng edge-tts.

Cách dùng:
    python scripts/gen_audio.py          # tạo mọi mp3 còn thiếu
    python scripts/gen_audio.py ね       # tạo riêng 1 chữ
    python scripts/gen_audio.py --force  # tạo lại tất cả
"""
import asyncio
import json
import os
import sys

VOICE = "ja-JP-NanamiNeural"


async def synth(text: str, path: str):
    import edge_tts
    os.makedirs(os.path.dirname(path), exist_ok=True)
    await edge_tts.Communicate(text, VOICE).save(path)


async def main():
    raw_args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv[1:]

    kana_list = json.load(open("data/kana.json", encoding="utf-8"))["kana"]
    praise_data = json.load(open("data/praise.json", encoding="utf-8"))

    items = []
    if raw_args:
        for a in raw_args:
            k = next((x for x in kana_list if x["char"] == a or x["romaji"] == a or x["id"] == a), None)
            if not k:
                raise SystemExit(f"Không tìm thấy chữ '{a}' trong data/kana.json")
            items.append((k["char"] + "、", k["audio"]))
    else:
        for k in kana_list:
            items.append((k["char"] + "、", k["audio"]))
        for p in praise_data.get("praise", []) + praise_data.get("encourage", []):
            items.append((p["text"], p["audio"]))
        for key in ("hello", "start"):
            if key in praise_data:
                items.append((praise_data[key]["text"], praise_data[key]["audio"]))

    made, skipped = 0, 0
    for text, path in items:
        if not force and os.path.exists(path) and os.path.getsize(path) > 500:
            skipped += 1
            continue
        await synth(text, path)
        made += 1
        print(f"  tạo {path} <- {text}")
    print(f"✅ Xong: tạo {made}, bỏ qua {skipped} (giọng {VOICE})")


if __name__ == "__main__":
    asyncio.run(main())
