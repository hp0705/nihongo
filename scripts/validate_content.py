#!/usr/bin/env python3
"""
scripts/validate_content.py - Kiểm tra (và tự tính) dữ liệu học của app Nihongo Adventure.

Cách dùng (chạy ở thư mục gốc repo):
    python scripts/validate_content.py              # chỉ kiểm tra
    python scripts/validate_content.py --fix        # kiểm tra + ghi các trường tự tính (kana_ids, unlock_lesson, lesson)
    python scripts/validate_content.py --check-audio  # kiểm tra thêm: file âm thanh có tồn tại không

Thoát với mã 1 nếu có LỖI (cảnh báo không làm fail), để GitHub Actions chặn commit sai.
"""
import json
import os
import sys

D = 'data'


def load(name):
    with open(os.path.join(D, name), encoding='utf-8') as f:
        return json.load(f)


def save(name, obj):
    with open(os.path.join(D, name), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write('\n')


# ---- Bộ đổi Hiragana & Katakana -> romaji Hepburn ----
BASE_HIRA = {
    'あ':'a','い':'i','う':'u','え':'e','お':'o','か':'ka','き':'ki','く':'ku','け':'ke','こ':'ko',
    'さ':'sa','し':'shi','す':'su','せ':'se','そ':'so','た':'ta','ち':'chi','つ':'tsu','て':'te','と':'to',
    'な':'na','に':'ni','ぬ':'nu','ね':'ne','の':'no','は':'ha','ひ':'hi','ふ':'fu','へ':'he','ほ':'ho',
    'ま':'ma','み':'mi','む':'mu','め':'me','も':'mo','や':'ya','ゆ':'yu','よ':'yo',
    'ら':'ra','り':'ri','る':'ru','れ':'re','ろ':'ro','わ':'wa','を':'wo','ん':'n',
    'が':'ga','ぎ':'gi','ぐ':'gu','げ':'ge','ご':'go','ざ':'za','じ':'ji','ず':'zu','ぜ':'ze','ぞ':'zo',
    'だ':'da','ぢ':'ji','づ':'zu','で':'de','ど':'do','ば':'ba','び':'bi','ぶ':'bu','べ':'be','ぼ':'bo',
    'ぱ':'pa','ぴ':'pi','ぷ':'pu','ぺ':'pe','ぽ':'po'
}
BASE_KATA = {
    'ア':'a','イ':'i','ウ':'u','エ':'e','オ':'o','カ':'ka','キ':'ki','ク':'ku','ケ':'ke','コ':'ko',
    'サ':'sa','シ':'shi','ス':'su','セ':'se','ソ':'so','タ':'ta','チ':'chi','ツ':'tsu','テ':'te','ト':'to',
    'ナ':'na','ニ':'ni','ヌ':'nu','ネ':'ne','ノ':'no','ハ':'ha','ヒ':'hi','フ':'fu','ヘ':'he','ホ':'ho',
    'マ':'ma','ミ':'mi','ム':'mu','メ':'me','モ':'mo','ヤ':'ya','ユ':'yu','ヨ':'yo',
    'ラ':'ra','リ':'ri','ル':'ru','レ':'re','ロ':'ro','ワ':'wa','ヲ':'wo','ン':'n',
    'ガ':'ga','ギ':'gi','グ':'gu','ゲ':'ge','ゴ':'go','ザ':'za','ジ':'ji','ズ':'zu','ゼ':'ze','ゾ':'zo',
    'ダ':'da','ヂ':'ji','ヅ':'zu','デ':'de','ド':'do','バ':'ba','ビ':'bi','ブ':'bu','ベ':'be','ボ':'bo',
    'パ':'pa','ピ':'pi','プ':'pu','ペ':'pe','ポ':'po'
}
BASE = {**BASE_HIRA, **BASE_KATA}
YOON = {'ゃ':'a','ゅ':'u','ょ':'o','ャ':'a','ュ':'u','ョ':'o'}


def to_romaji(s):
    out = []
    i = 0
    sokuon = False
    while i < len(s):
        c = s[i]
        if c in ('っ', 'ッ'):
            sokuon = True
            i += 1
            continue
        if c == 'ー':
            out.append(out[-1][-1] if out else '')
            i += 1
            continue
        if c not in BASE:
            return None
        r = BASE[c]
        if i + 1 < len(s) and s[i + 1] in YOON:
            y = YOON[s[i + 1]]
            if r in ('shi', 'chi', 'ji'):
                r = r[:-1] + y
            else:
                r = r[:-1] + 'y' + y
            i += 1
        if sokuon:
            r = ('t' if r.startswith('ch') else r[0]) + r
            sokuon = False
        out.append(r)
        i += 1
    return ''.join(out)


errors, warnings = [], []


def err(m):
    errors.append(m)


def warn(m):
    warnings.append(m)


def main():
    fix = '--fix' in sys.argv
    check_audio = '--check-audio' in sys.argv

    hira_d = load('kana_hiragana.json')
    kata_d = load('kana_katakana.json')
    kanji_d = load('kanji_grade1.json')
    strokes_d = load('strokes_ja.json')
    vocab_d = load('vocabulary_ja.json')
    les_d = load('lessons_ja.json')
    cfg = load('game_config.json')
    ui = load('ui_voice.json')

    hira = hira_d['kana']
    kata = kata_d['kana']
    kanji = kanji_d['kanji']
    strokes = strokes_d.get('strokes', {})
    words = vocab_d['words']
    lessons = les_d['lessons']

    # 1. Kiểm tra chữ cái (Hiragana, Katakana, Kanji)
    all_items = {}
    by_char_script = {'hiragana': {}, 'katakana': {}}

    for script_name, items in (('hiragana', hira), ('katakana', kata)):
        for k in items:
            if k['id'] in all_items:
                err(f"[{script_name}] trùng id {k['id']}")
            all_items[k['id']] = k
            by_char_script[script_name][k['char']] = k
            exp = to_romaji(k['char'])
            if exp is None:
                err(f"[{script_name}] {k['id']}: ký tự '{k['char']}' chưa hỗ trợ")
            elif exp != k['romaji']:
                err(f"[{script_name}] {k['char']}: romaji ghi '{k['romaji']}' nhưng quy tắc cho '{exp}'")
            if not isinstance(k.get('stroke_count'), int):
                err(f"[{script_name}] {k['id']} thiếu stroke_count")
            if k['char'] not in strokes:
                err(f"[{script_name}] {k['char']} thiếu dữ liệu nét trong strokes_ja.json")
            elif len(strokes[k['char']]['paths']) != k['stroke_count']:
                warn(f"[{script_name}] {k['char']}: stroke_count={k['stroke_count']} khác KanjiVG={len(strokes[k['char']]['paths'])}")

    for kj in kanji:
        if kj['id'] in all_items:
            err(f"[kanji] trùng id {kj['id']}")
        all_items[kj['id']] = kj
        exp = to_romaji(kj['reading_kana'])
        if exp is None:
            err(f"[kanji] {kj['id']} ({kj['char']}): reading_kana '{kj['reading_kana']}' không hợp lệ")
        elif exp != kj['romaji']:
            err(f"[kanji] {kj['char']}: romaji ghi '{kj['romaji']}' nhưng quy tắc cho '{exp}'")
        for f in ('meaning_vi', 'emoji', 'story_vi'):
            if not kj.get(f):
                err(f"[kanji] {kj['char']} thiếu '{f}'")
        if not isinstance(kj.get('stroke_count'), int):
            err(f"[kanji] {kj['id']} thiếu stroke_count")
        if kj['char'] not in strokes:
            err(f"[kanji] {kj['char']} thiếu dữ liệu nét trong strokes_ja.json")
        elif len(strokes[kj['char']]['paths']) != kj['stroke_count']:
            warn(f"[kanji] {kj['char']}: stroke_count={kj['stroke_count']} khác KanjiVG={len(strokes[kj['char']]['paths'])}")

    def decompose(text, script):
        """Tách từ thành danh sách id chữ theo đúng script (bỏ qua っ, ッ, ー)."""
        table = by_char_script[script]
        maxlen = max(len(c) for c in table)
        ids = []
        i = 0
        while i < len(text):
            if text[i] in ('っ', 'ッ', 'ー'):
                i += 1
                continue
            for n in range(maxlen, 0, -1):
                seg = text[i:i + n]
                if seg in table:
                    ids.append(table[seg]['id'])
                    i += n
                    break
            else:
                return None, text[i]
        return ids, None

    # 2. Bài học
    lid = {}
    learned_at = {}  # item_id -> lesson order
    for l in sorted(lessons, key=lambda x: x['order']):
        if l['id'] in lid:
            err(f"[bài] trùng id {l['id']}")
        lid[l['id']] = l
    orders = [l['order'] for l in lessons]
    if len(orders) != len(set(orders)):
        err("[bài] có 'order' bị trùng")

    allowed_games = ('meet', 'write', 'listen_pick', 'bubble_pop', 'karuta', 'word_builder', 'memory', 'trace', 'shiritori')
    for l in sorted(lessons, key=lambda x: x['order']):
        track = l.get('track')
        if track not in ('hiragana', 'katakana', 'kanji'):
            err(f"[bài {l['id']}] thiếu hoặc sai track '{track}'")
        if 'write' not in l.get('games', []):
            err(f"[bài {l['id']}] thiếu mục tập viết ('write') trong games")
        if l['type'] == 'new':
            for k in l['kana']:
                if k not in all_items:
                    err(f"[bài {l['id']}] chữ '{k}' không tồn tại")
                elif all_items[k].get('script') != track:
                    err(f"[bài {l['id']}] chữ '{k}' khác tuyến '{track}'")
                elif k in learned_at:
                    err(f"[bài {l['id']}] chữ {all_items[k]['char']} đã học ở bài khác")
                else:
                    learned_at[k] = l['order']
            if len(l['kana']) > 6:
                warn(f"[bài {l['id']}] {len(l['kana'])} chữ/bài hơi nhiều cho bé (nên ≤ 5)")
        elif l['type'] == 'review':
            for r in l['review_of']:
                if r not in lid:
                    err(f"[bài {l['id']}] review_of '{r}' không tồn tại")
                elif lid[r].get('track') != track:
                    err(f"[bài {l['id']}] review_of '{r}' khác tuyến '{track}'")
        for g in l.get('games', []):
            if g not in allowed_games:
                err(f"[bài {l['id']}] trò chơi lạ '{g}'")

    # 3. Từ vựng
    wid = {}
    roma_by_script = {'hiragana': {}, 'katakana': {}}
    audio_paths_seen = {}

    for w in words:
        if w['id'] in wid:
            err(f"[từ] trùng id {w['id']}")
        wid[w['id']] = w
        script = w.get('script', 'hiragana')
        if script not in ('hiragana', 'katakana'):
            err(f"[từ] {w['id']} sai script '{script}'")
            continue
        if w['romaji'] in roma_by_script[script]:
            err(f"[từ] trùng romaji '{w['romaji']}' trong {script} ({w['word']} / {roma_by_script[script][w['romaji']]})")
        roma_by_script[script][w['romaji']] = w['word']

        aud_n = w.get('audio', {}).get('normal')
        if aud_n in audio_paths_seen:
            err(f"[từ] trùng đường dẫn âm thanh '{aud_n}' ({w['id']} / {audio_paths_seen[aud_n]})")
        audio_paths_seen[aud_n] = w['id']

        exp = to_romaji(w['word'])
        if exp is None:
            err(f"[từ] {w['word']}: chứa ký tự chưa hỗ trợ")
        elif exp != w['romaji']:
            err(f"[từ] {w['word']}: romaji ghi '{w['romaji']}' nhưng quy tắc cho '{exp}'")
        for f in ('vi', 'emoji', 'category'):
            if not w.get(f):
                err(f"[từ] {w['word']} thiếu '{f}'")
        ids, bad = decompose(w['word'], script)
        if ids is None:
            err(f"[từ] {w['word']}: chữ '{bad}' chưa có trong bảng {script}")
            continue
        w['kana_ids'] = ids
        known = [learned_at.get(i) for i in ids]
        if all(k is not None for k in known):
            need = max(known)
            w['unlock_lesson'] = next(l['id'] for l in lessons if l['order'] == need)
        else:
            w['unlock_lesson'] = None

    # 4. Kiểm tra anchor_word_id & intro_words
    for l in lessons:
        if l['type'] != 'new':
            continue
        for fw in l.get('intro_words', []):
            if fw not in wid:
                err(f"[bài {l['id']}] intro_word '{fw}' không tồn tại")
        if l['track'] in ('hiragana', 'katakana'):
            for k in l['kana']:
                if not all_items[k].get('anchor_word_id'):
                    # Cho phép ヲ không có từ minh họa
                    if k != 'k_wo':
                        warn(f"[bài {l['id']}] chữ {all_items[k]['char']} chưa có anchor_word_id")

    for k in hira + kata:
        a = k.get('anchor_word_id')
        if a and a not in wid:
            err(f"[kana] {k['char']}: anchor_word_id '{a}' không tồn tại")

    # 5. Đếm từ chơi được theo tuyến
    for l in sorted(lessons, key=lambda x: x['order']):
        track = l.get('track')
        n = sum(
            1 for w in words
            if w.get('unlock_lesson')
            and lid[w['unlock_lesson']].get('track') == track
            and lid[w['unlock_lesson']]['order'] <= l['order']
        )
        l['_playable_words'] = n
    for w in words:
        if w.get('unlock_lesson') is None:
            warn(f"[từ] {w['word']} chưa mở khoá ở bài nào")

    # 6. Cấu hình game
    st = [x['stars_needed'] for x in cfg['levels']]
    if st != sorted(st) or st[0] != 0:
        err("[game_config] levels.stars_needed phải tăng dần và bắt đầu từ 0")

    # 7. Âm thanh
    if check_audio:
        paths = []
        seen_audio = set()
        for item in hira + kata + kanji:
            p = item.get('audio', {}).get('normal')
            if p and p not in seen_audio:
                seen_audio.add(p)
                paths.append(p)
        for w in words:
            if w.get('unlock_lesson'):
                for p in (w['audio']['normal'], w['audio']['slow']):
                    if p not in seen_audio:
                        seen_audio.add(p)
                        paths.append(p)
        for p in ui['phrases']:
            ap = p['audio']['normal']
            if ap not in seen_audio:
                seen_audio.add(ap)
                paths.append(ap)
        miss = [p for p in paths if not os.path.exists(p)]
        for p in miss:
            err(f"[âm thanh] thiếu file {p}")
        print(f"      âm thanh: {len(paths)-len(miss)}/{len(paths)} file có sẵn")

    # 8. Ghi các trường tự tính
    if fix:
        for k in hira:
            k['lesson'] = next((l['id'] for l in lessons if l['type'] == 'new' and k['id'] in l['kana']), None)
        for k in kata:
            k['lesson'] = next((l['id'] for l in lessons if l['type'] == 'new' and k['id'] in l['kana']), None)
        for kj in kanji:
            kj['lesson'] = next((l['id'] for l in lessons if l['type'] == 'new' and kj['id'] in l['kana']), None)
        for l in lessons:
            l.pop('_playable_words', None)
        save('kana_hiragana.json', hira_d)
        save('kana_katakana.json', kata_d)
        save('kanji_grade1.json', kanji_d)
        save('vocabulary_ja.json', vocab_d)
        print("      đã ghi lesson, words.kana_ids, words.unlock_lesson")

    # 9. Báo cáo
    nw = sum(1 for w in words if w.get('unlock_lesson'))
    print(f"Hiragana: {len(hira)} | Katakana: {len(kata)} | Kanji lớp 1: {len(kanji)} | Từ chơi được: {nw}/{len(words)} | Bài: {len(lessons)}")
    for l in sorted(lessons, key=lambda x: x['order']):
        if '_playable_words' in l and l['track'] != 'kanji':
            print(f"   {l['id']:>3} ({l['track']}): {l['_playable_words']} từ đọc được tích luỹ")
    for w in warnings:
        print("  ⚠️ ", w)
    for e in errors:
        print("  ❌", e)
    print("✅ DỮ LIỆU ĐẠT CHUẨN" if not errors else f"❌ {len(errors)} lỗi")
    sys.exit(1 if errors else 0)


if __name__ == '__main__':
    main()
