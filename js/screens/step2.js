/**
 * js/screens/step2.js — Bước 2: Học Từ Vựng Hiragana (123 từ từ old/) & Lối vào mở rộng Katakana / Kanji Lớp 1.
 */

import { runVocabCards, runVocabQuiz } from '../games/vocab_quiz.js';
import { runWordBuilder } from '../games/word_builder.js';

const STAGES = [
  { id: 's1', title: 'Chặng 1: Hàng A', lessons: ['L1'] },
  { id: 's2', title: 'Chặng 2: Hàng KA', lessons: ['L2'] },
  { id: 's3', title: 'Chặng 3: Hàng SA', lessons: ['L3'] },
  { id: 's4', title: 'Chặng 4: Hàng TA', lessons: ['L4'] },
  { id: 's5', title: 'Chặng 5: Hàng NA - HA', lessons: ['L5', 'L6'] },
  { id: 's6', title: 'Chặng 6: Hàng MA - N', lessons: ['L7', 'L8', 'L9', 'L10'] },
  { id: 's7', title: 'Chặng 7: Biến âm (GA - PA)', lessons: ['L11', 'L12', 'L13', 'L14', 'L15'] }
];

let cachedVocab = null;

async function loadHiraVocab() {
  if (cachedVocab) return cachedVocab;
  const res = await fetch(`old/data/vocabulary_ja.json?v=${Date.now()}`);
  if (!res.ok) throw new Error('Không tải được danh sách từ vựng');
  const raw = await res.json();
  cachedVocab = (raw.words || []).filter(w => (w.script || 'hiragana') === 'hiragana');
  return cachedVocab;
}

export async function renderStep2({ root, allKana, audio, onGoStep1 }) {
  root.innerHTML = `
    <div class="screen home-screen">
      <div class="step-tabs">
        <button class="step-tab" id="tab-step1">🌸 Bước 1: 46 Hiragana</button>
        <button class="step-tab active" id="tab-step2">📚 Bước 2: Từ vựng & Mở rộng</button>
      </div>
      <div class="card" style="text-align:center;">Đang tải 123 từ vựng Hiragana...</div>
    </div>
  `;
  root.querySelector('#tab-step1').onclick = () => { audio.playSfx('click'); onGoStep1(); };

  let words = [];
  try {
    words = await loadHiraVocab();
  } catch (e) {
    root.querySelector('.card').textContent = `Lỗi tải từ vựng: ${e.message}`;
    return;
  }

  const allChars = allKana.map(k => k.char);
  const backToStep2 = () => renderStep2({ root, allKana, audio, onGoStep1 });

  root.innerHTML = `
    <div class="screen home-screen">
      <div class="step-tabs">
        <button class="step-tab" id="tab-step1">🌸 Bước 1: 46 Hiragana</button>
        <button class="step-tab active" id="tab-step2">📚 Bước 2: Từ vựng & Mở rộng</button>
      </div>

      <section class="card">
        <h2 class="step2-title">📚 Học & Ghép 123 từ vựng Hiragana</h2>
        <p class="sub">Dùng lại toàn bộ từ vựng và giọng đọc chuẩn (thường / chậm) từ bản trước.</p>
        <div class="vocab-stages">
          ${STAGES.map(st => {
            const list = words.filter(w => st.lessons.includes(w.unlock_lesson));
            return `
              <div class="vocab-stage-card" data-stage="${st.id}">
                <div class="vs-head">
                  <strong>${st.title}</strong>
                  <span class="vs-count">${list.length} từ</span>
                </div>
                <div class="vs-actions">
                  <button class="soft-btn vs-btn" data-mode="cards" data-stage="${st.id}">📇 Thẻ từ</button>
                  <button class="soft-btn vs-btn" data-mode="quiz" data-stage="${st.id}">👂 Nghe chọn</button>
                  <button class="soft-btn vs-btn vs-primary" data-mode="build" data-stage="${st.id}">🧩 Ghép từ</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <section class="card">
        <h3 class="step2-title">🚅 Mở rộng nâng cao (Bản đầy đủ cũ)</h3>
        <p class="sub">Khi bé đã quen Hiragana và từ vựng, có thể mở tiếp Katakana, Kanji Lớp 1 và Sổ Sticker.</p>
        <div class="ext-links">
          <a class="soft-btn" href="old/index.html#/chart/katakana">🚀 Katakana (71 chữ)</a>
          <a class="soft-btn" href="old/index.html#/chart/kanji">🏯 Kanji Lớp 1 (80 chữ)</a>
          <a class="soft-btn" href="old/index.html#/home">🚅 Bản đồ Shinkansen cũ</a>
        </div>
      </section>
    </div>
  `;

  root.querySelector('#tab-step1').onclick = () => { audio.playSfx('click'); onGoStep1(); };

  root.querySelectorAll('.vs-btn').forEach(btn => {
    btn.onclick = async () => {
      audio.unlock();
      audio.playSfx('click');
      const st = STAGES.find(s => s.id === btn.dataset.stage);
      const stageWords = words.filter(w => st.lessons.includes(w.unlock_lesson));
      const mode = btn.dataset.mode;
      let completed = false;
      if (mode === 'cards') {
        completed = await runVocabCards({ root, words: stageWords, audio, onBack: backToStep2 });
      } else if (mode === 'quiz') {
        completed = await runVocabQuiz({ root, words: stageWords, allWords: words, audio, onBack: backToStep2 });
      } else {
        completed = await runWordBuilder({ root, words: stageWords, allKanaChars: allChars, audio, onBack: backToStep2 });
      }
      if (completed) backToStep2();
    };
  });
}
