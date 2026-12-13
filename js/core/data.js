/**
 * js/core/data.js
 * Nạp và xử lý toàn bộ dữ liệu học từ các file JSON trong thư mục data/.
 * Hỗ trợ đầy đủ 3 tuyến: Hiragana (71), Katakana (71), Kanji Lớp 1 (80) và dữ liệu nét KanjiVG.
 */

export async function loadAll(basePath = './data', fetchFn = (typeof fetch !== 'undefined' ? fetch : null)) {
  if (!fetchFn) {
    throw new Error('Cần môi trường có hỗ trợ fetch hoặc truyền custom fetchFn');
  }

  const files = [
    'kana_hiragana.json',
    'kana_katakana.json',
    'kanji_grade1.json',
    'strokes_ja.json',
    'vocabulary_ja.json',
    'lessons_ja.json',
    'game_config.json',
    'ui_voice.json'
  ];

  const now = Date.now();
  const results = await Promise.all(
    files.map(async (filename) => {
      const url = `${basePath}/${filename}?v=${now}`;
      const res = await fetchFn(url);
      if (!res.ok) {
        throw new Error(`Không thể nạp file ${filename}: HTTP ${res.status}`);
      }
      return res.json();
    })
  );

  const [rawHira, rawKata, rawKanji, rawStrokes, rawVocab, rawLessons, rawConfig, rawUi] = results;

  if (!rawHira?.kana || !Array.isArray(rawHira.kana)) {
    throw new Error('Dữ liệu kana_hiragana.json không đúng định dạng (thiếu mảng kana)');
  }
  if (!rawKata?.kana || !Array.isArray(rawKata.kana)) {
    throw new Error('Dữ liệu kana_katakana.json không đúng định dạng (thiếu mảng kana)');
  }
  if (!rawKanji?.kanji || !Array.isArray(rawKanji.kanji)) {
    throw new Error('Dữ liệu kanji_grade1.json không đúng định dạng (thiếu mảng kanji)');
  }
  if (!rawStrokes?.strokes || typeof rawStrokes.strokes !== 'object') {
    throw new Error('Dữ liệu strokes_ja.json không đúng định dạng (thiếu strokes)');
  }
  if (!rawVocab?.words || !Array.isArray(rawVocab.words)) {
    throw new Error('Dữ liệu vocabulary_ja.json không đúng định dạng (thiếu mảng words)');
  }
  if (!rawLessons?.lessons || !Array.isArray(rawLessons.lessons)) {
    throw new Error('Dữ liệu lessons_ja.json không đúng định dạng (thiếu mảng lessons)');
  }
  if (!rawConfig?.session || !rawConfig?.levels || !rawConfig?.games) {
    throw new Error('Dữ liệu game_config.json thiếu các trường cấu hình cốt lõi');
  }
  if (!rawUi?.phrases || !Array.isArray(rawUi.phrases)) {
    throw new Error('Dữ liệu ui_voice.json không đúng định dạng (thiếu mảng phrases)');
  }

  const hiraganaList = rawHira.kana;
  const katakanaList = rawKata.kana;
  const kanjiList = rawKanji.kanji;
  const kanaList = [...hiraganaList, ...katakanaList, ...kanjiList];
  const strokesByChar = rawStrokes.strokes;
  const wordList = rawVocab.words;
  const lessonList = rawLessons.lessons;
  const config = rawConfig;
  const uiPhrases = rawUi.phrases;

  // Tạo các bảng tra cứu
  const kanaById = Object.fromEntries(kanaList.map(k => [k.id, k]));
  const wordById = Object.fromEntries(wordList.map(w => [w.id, w]));
  const lessonById = Object.fromEntries(lessonList.map(l => [l.id, l]));
  const uiPhraseById = Object.fromEntries(uiPhrases.map(p => [p.id, p]));

  // Sắp xếp bài học theo order tăng dần
  const lessonsOrdered = [...lessonList].sort((a, b) => a.order - b.order);
  const lessonsByTrack = {
    hiragana: lessonsOrdered.filter(l => (l.track || 'hiragana') === 'hiragana'),
    katakana: lessonsOrdered.filter(l => l.track === 'katakana'),
    kanji: lessonsOrdered.filter(l => l.track === 'kanji')
  };

  /**
   * Tập ID các chữ đã dạy tính tới bài có order <= uptoLessonOrder.
   * Nếu truyền track ('hiragana' | 'katakana' | 'kanji'), chỉ lấy chữ của tuyến đó.
   */
  function taughtKanaIds(uptoLessonOrder, track = null) {
    const ids = new Set();
    for (const l of lessonsOrdered) {
      if (track && (l.track || 'hiragana') !== track) continue;
      if (l.order <= uptoLessonOrder && l.type === 'new' && Array.isArray(l.kana)) {
        for (const kId of l.kana) {
          ids.add(kId);
        }
      }
    }
    return Array.from(ids);
  }

  /**
   * Danh sách từ vựng đọc được tính tới bài có order <= uptoLessonOrder.
   * Nếu truyền track, chỉ lấy từ vựng của tuyến đó.
   */
  function readableWords(uptoLessonOrder, track = null) {
    return wordList.filter(w => {
      if (!w.unlock_lesson) return false;
      const lesson = lessonById[w.unlock_lesson];
      if (!lesson) return false;
      if (track && (lesson.track || 'hiragana') !== track) return false;
      return lesson.order <= uptoLessonOrder;
    });
  }

  /**
   * Lấy danh sách ID chữ của một bài học (cả bài new và bài review)
   */
  function getLessonItems(lesson) {
    if (!lesson) return [];
    if (lesson.type === 'new' && Array.isArray(lesson.kana)) {
      return [...lesson.kana];
    }
    if (lesson.type === 'review' && Array.isArray(lesson.review_of)) {
      const ids = [];
      for (const revId of lesson.review_of) {
        const revLesson = lessonById[revId];
        if (revLesson?.kana) {
          for (const kId of revLesson.kana) {
            if (!ids.includes(kId)) ids.push(kId);
          }
        }
      }
      return ids;
    }
    return [];
  }

  return {
    raw: {
      kana: rawHira,
      hiragana: rawHira,
      katakana: rawKata,
      kanji: rawKanji,
      strokes: rawStrokes,
      vocab: rawVocab,
      lessons: rawLessons,
      config: rawConfig,
      ui: rawUi
    },
    hiraganaList,
    katakanaList,
    kanjiList,
    kanaList,
    strokesByChar,
    wordList,
    lessonList,
    lessonsOrdered,
    lessonsByTrack,
    kanaById,
    wordById,
    lessonById,
    config,
    uiPhrases,
    uiPhraseById,
    taughtKanaIds,
    readableWords,
    getLessonItems
  };
}
