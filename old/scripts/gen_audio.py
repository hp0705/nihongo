#!/usr/bin/env python3
"""
scripts/gen_audio.py - Tạo file âm thanh tiếng Nhật (mp3) song song cho chữ, từ, Kanji và lời khen.

Cách dùng:
    python scripts/gen_audio.py                 # tạo mọi âm còn thiếu của các chữ/từ/kanji ĐANG DẠY
    python scripts/gen_audio.py --all           # tạo tất cả kể cả chưa gán bài
    python scripts/gen_audio.py --force         # tạo lại tất cả
    python scripts/gen_audio.py --only ashi ka  # chỉ các mục có romaji/id này
"""
import argparse
import asyncio
import hashlib
import json
import os
import sys


def load(n):
    with open(os.path.join('data', n), encoding='utf-8') as f:
        return json.load(f)


async def synth(text, voice, rate, path):
    import edge_tts
    os.makedirs(os.path.dirname(path), exist_ok=True)
    await edge_tts.Communicate(text, voice, rate=rate).save(path)


def plan(args):
    hira = load('kana_hiragana.json')['kana']
    kata = load('kana_katakana.json')['kana']
    kanji = load('kanji_grade1.json')['kanji']
    words = load('vocabulary_ja.json')['words']
    lessons = load('lessons_ja.json')['lessons']
    ui = load('ui_voice.json')['phrases']
    taught = {k for l in lessons if l['type'] == 'new' for k in l['kana']}

    items = []
    seen_paths = set()

    def add_item(key, text, path, rate):
        if path in seen_paths:
            return
        seen_paths.add(path)
        items.append((key, text, path, rate))

    for k in hira + kata:
        if args.all or k['id'] in taught:
            add_item(k['romaji'], k.get('tts_text') or (k['char'] + '、'), k['audio']['normal'], '+0%')

    for kj in kanji:
        if args.all or kj['id'] in taught:
            t = kj.get('tts_text') or (kj['reading_kana'] + '、')
            add_item(kj['id'], t, kj['audio']['normal'], '+0%')

    for w in words:
        if args.all or w.get('unlock_lesson') or any(w['id'] in l.get('intro_words', []) for l in lessons):
            t = w.get('tts_text') or w['word']
            add_item(w['romaji'], t, w['audio']['normal'], '+0%')
            add_item(w['romaji'] + '_slow', t, w['audio']['slow'], '-30%')

    for p in ui:
        add_item(p['id'], p.get('tts_text') or p['text'], p['audio']['normal'], '+0%')

    if args.only:
        items = [i for i in items if i[0] in args.only or i[0].replace('_slow', '') in args.only]
    return items


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voice', default='ja-JP-NanamiNeural')
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--only', nargs='*')
    ap.add_argument('--concurrency', type=int, default=6)
    args = ap.parse_args()

    mpath = 'assets/audio/ja/_manifest.json'
    man = json.load(open(mpath, encoding='utf-8')) if os.path.exists(mpath) else {}
    items = plan(args)
    made, skipped, failed = 0, 0, []

    to_run = []
    for key, text, path, rate in items:
        sig = hashlib.sha1(f'{args.voice}|{rate}|{text}'.encode('utf-8')).hexdigest()[:12]
        if not args.force and os.path.exists(path) and os.path.getsize(path) > 500 and man.get(path) == sig:
            skipped += 1
        else:
            to_run.append((key, text, path, rate, sig))

    print(f'Tổng mục: {len(items)} | Đã có (bỏ qua): {skipped} | Cần tạo: {len(to_run)}')
    sem = asyncio.Semaphore(max(1, args.concurrency))

    async def worker(item):
        nonlocal made
        key, text, path, rate, sig = item
        async with sem:
            last_err = None
            for attempt in range(3):
                try:
                    await synth(text, args.voice, rate, path)
                    if os.path.getsize(path) < 500:
                        raise RuntimeError('file quá nhỏ')
                    man[path] = sig
                    made += 1
                    print('  tạo', path, '<-', text)
                    return
                except Exception as e:
                    last_err = e
                    await asyncio.sleep(0.5 * (attempt + 1))
            failed.append((path, str(last_err)))
            print('  LỖI', path, last_err)

    await asyncio.gather(*(worker(it) for it in to_run))

    os.makedirs(os.path.dirname(mpath), exist_ok=True)
    with open(mpath, 'w', encoding='utf-8') as f:
        json.dump(man, f, ensure_ascii=False, indent=2)
    print(f'Xong: tạo {made}, bỏ qua {skipped}, lỗi {len(failed)}. Giọng: {args.voice}')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    asyncio.run(main())
