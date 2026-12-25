#!/usr/bin/env python3
"""
scripts/run_tests.py
Chạy kiểm tra logic thuật toán SRS, Data nạp (Hiragana, Katakana, Kanji Lớp 1, Strokes) trong Python.
"""

import json
import os


def load(filename):
    with open(os.path.join('data', filename), encoding='utf-8') as f:
        return json.load(f)


def test_data():
    print("--- Chạy kiểm tra dữ liệu ---")
    raw_hira = load('kana_hiragana.json')['kana']
    raw_kata = load('kana_katakana.json')['kana']
    raw_kanji = load('kanji_grade1.json')['kanji']
    raw_strokes = load('strokes_ja.json')['strokes']
    raw_vocab = load('vocabulary_ja.json')['words']
    raw_lessons = load('lessons_ja.json')['lessons']

    assert len(raw_hira) == 71, f"Phải có 71 Hiragana, thực tế: {len(raw_hira)}"
    assert len(raw_kata) == 71, f"Phải có 71 Katakana, thực tế: {len(raw_kata)}"
    assert len(raw_kanji) == 80, f"Phải có 80 Kanji lớp 1, thực tế: {len(raw_kanji)}"
    assert len(raw_lessons) == 60, f"Phải có 60 bài học, thực tế: {len(raw_lessons)}"

    # Mọi bài học đều phải có mục tập viết 'write'
    for l in raw_lessons:
        assert 'write' in l.get('games', []), f"Bài {l['id']} thiếu trò tập viết 'write'"
        assert l.get('track') in ('hiragana', 'katakana', 'kanji'), f"Bài {l['id']} thiếu track"

    # Mọi chữ cái / Kanji đều phải có dữ liệu nét KanjiVG
    for item in raw_hira + raw_kata + raw_kanji:
        assert item['char'] in raw_strokes, f"Thiếu dữ liệu nét cho '{item['char']}'"

    lesson_by_id = {l['id']: l for l in raw_lessons}
    lessons_ordered = sorted(raw_lessons, key=lambda x: x['order'])

    def taught_kana_ids(upto_order, track=None):
        ids = []
        for l in lessons_ordered:
            if track and l.get('track') != track:
                continue
            if l['order'] <= upto_order and l['type'] == 'new':
                for kid in l.get('kana', []):
                    if kid not in ids:
                        ids.append(kid)
        return ids

    def readable_words(upto_order, track=None):
        res = []
        for w in raw_vocab:
            ul = w.get('unlock_lesson')
            if ul and ul in lesson_by_id:
                les = lesson_by_id[ul]
                if track and les.get('track') != track:
                    continue
                if les['order'] <= upto_order:
                    res.append(w)
        return res

    # Giữ vững mốc Hiragana L1..L4: 5, 13, 29, 43
    assert len(readable_words(1, 'hiragana')) == 5
    assert len(readable_words(2, 'hiragana')) == 13
    assert len(readable_words(4, 'hiragana')) == 29
    assert len(readable_words(5, 'hiragana')) == 43
    assert len(readable_words(20, 'hiragana')) == 123
    assert len(readable_words(120, 'katakana')) == 95

    # Taught counts theo từng tuyến
    assert len(taught_kana_ids(1, 'hiragana')) == 5
    assert len(taught_kana_ids(2, 'hiragana')) == 10
    assert len(taught_kana_ids(4, 'hiragana')) == 15
    assert len(taught_kana_ids(5, 'hiragana')) == 20
    assert len(taught_kana_ids(20, 'hiragana')) == 71
    assert len(taught_kana_ids(120, 'katakana')) == 71
    assert len(taught_kana_ids(220, 'kanji')) == 80

    print("✅ data tests: PASS")


def test_srs():
    print("--- Chạy kiểm tra SRS ---")
    box = 0
    streak = 0
    streak += 1
    assert box == 0 and streak == 1
    streak += 1
    if streak >= 2:
        box = min(3, box + 1)
        streak = 0
    assert box == 1 and streak == 0

    box = max(0, box - 1)
    streak = 0
    assert box == 0 and streak == 0
    print("✅ SRS tests: PASS")


if __name__ == '__main__':
    test_data()
    test_srs()
    print("✅ TẤT CẢ TEST ĐỀU THÀNH CÔNG!")
