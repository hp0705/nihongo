/**
 * js/data_extra.js — Nạp & cache dữ liệu Katakana (71), Kanji Lớp 1 (80) và bộ nét KanjiVG từ old/.
 */

let cachedStrokes = null;
let cachedKata = null;
let cachedKanji = null;
let cachedWords = null;

async function fetchJson(path) {
  const res = await fetch(`${path}?v=${Date.now()}`);
  if (!res.ok) throw new Error(`Không tải được ${path} (HTTP ${res.status})`);
  return res.json();
}

export async function loadExtraStrokes() {
  if (cachedStrokes) return cachedStrokes;
  const raw = await fetchJson('old/data/strokes_ja.json');
  cachedStrokes = raw.strokes || {};
  return cachedStrokes;
}

export async function loadKataData() {
  if (cachedKata) return { list: cachedKata, wordsById: cachedWords };
  const [kataRaw, vocabRaw] = await Promise.all([
    fetchJson('old/data/kana_katakana.json'),
    fetchJson('old/data/vocabulary_ja.json')
  ]);
  const wordsById = {};
  for (const w of vocabRaw.words || []) {
    wordsById[w.id] = {
      ...w,
      audio_normal: w.audio?.normal ? `old/${w.audio.normal}` : ''
    };
  }
  const list = (kataRaw.kana || []).map(k => ({
    ...k,
    audio: k.audio?.normal ? `old/${k.audio.normal}` : '',
    image_vi: k.vi_hint || k.romaji,
    hira_char: String.fromCharCode(k.char.charCodeAt(0) - 0x60),
    anchor: wordsById[k.anchor_word_id] || null
  }));
  cachedWords = wordsById;
  cachedKata = list;
  return { list, wordsById };
}

export async function loadKanjiData() {
  if (cachedKanji) return cachedKanji;
  const raw = await fetchJson('old/data/kanji_grade1.json');
  cachedKanji = (raw.kanji || []).map(kj => ({
    ...kj,
    audio: kj.audio?.normal ? `old/${kj.audio.normal}` : '',
    image_vi: `${kj.emoji || ''} ${kj.meaning_vi}`.trim()
  }));
  return cachedKanji;
}
