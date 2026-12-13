/**
 * js/games/word_builder.js
 * Trò 5: "Ghép từ" - ghép các chữ rời thành từ vựng Hiragana/Katakana hoàn chỉnh,
 * hoặc ghép âm đọc Hiragana cho chữ Kanji Lớp 1.
 */

import { UI } from '../core/ui.js';

export default {
  id: 'word_builder',

  async start(ctx) {
    const { data, audio, progress, srs, rng, root, lesson, level = 1, settings, onExit } = ctx;
    root.innerHTML = '';

    const track = lesson.track || 'hiragana';
    const isKanjiTrack = track === 'kanji';
    const wbConfig = data.config?.games?.word_builder || {};
    const hintAfterWrong = wbConfig.hint_after_wrong || 2;
    const maxTilesByLevel = wbConfig.max_tiles?.[Math.min(level - 1, 2)] || 3;

    let poolIds = [];
    let kind = 'word';

    if (isKanjiTrack) {
      kind = 'kana';
      poolIds = data.taughtKanaIds(lesson.order, 'kanji');
    } else {
      kind = 'word';
      const readableWords = data.readableWords(lesson.order, track);
      poolIds = readableWords.map(w => w.id);
    }

    if (poolIds.length === 0) {
      return { stars: 3, correct: 0, wrong: 0, answers: [] };
    }

    const questionsCount = Math.min(poolIds.length, data.config?.session?.questions_per_game || 8);
    const progressMap = isKanjiTrack ? progress.state.kana : progress.state.words;
    const questions = srs.pickItems(poolIds, progressMap, questionsCount, {
      mustInclude: isKanjiTrack ? data.getLessonItems(lesson) : [],
      rng
    });

    const answers = [];
    let totalCorrect = 0;
    let totalWrong = 0;

    return new Promise((resolve) => {
      let isExited = false;
      let qIndex = 0;

      function handleExit() {
        isExited = true;
        if (onExit) onExit();
        resolve(null);
      }

      function renderHeader(currentStep, totalSteps) {
        return `
          <div class="game-header">
            <button class="btn-exit-hold" id="btn-game-exit" aria-label="Thoát">
              <span class="exit-icon">✖</span>
              <div class="exit-fill" id="exit-progress-fill"></div>
            </button>
            <div class="game-progress-bar">
              ${Array.from({ length: totalSteps }, (_, i) => `
                <div class="progress-dot ${i < currentStep ? 'done' : (i === currentStep ? 'current' : '')}"></div>
              `).join('')}
            </div>
            <button class="btn-audio-replay-small" id="btn-replay-header" aria-label="Nghe lại">🔊</button>
          </div>
        `;
      }

      function bindExitButton() {
        const btn = root.querySelector('#btn-game-exit');
        const fill = root.querySelector('#exit-progress-fill');
        if (!btn || !fill) return;

        let startTime = 0;
        let animId = null;

        function startHold(e) {
          e.preventDefault();
          startTime = Date.now();
          fill.style.width = '0%';
          function step() {
            const elapsed = Date.now() - startTime;
            const pct = Math.min(100, (elapsed / 1000) * 100);
            fill.style.width = `${pct}%`;
            if (elapsed >= 1000) {
              cancelAnimationFrame(animId);
              handleExit();
            } else {
              animId = requestAnimationFrame(step);
            }
          }
          animId = requestAnimationFrame(step);
        }

        function endHold() {
          if (animId) cancelAnimationFrame(animId);
          fill.style.width = '0%';
        }

        btn.addEventListener('pointerdown', startHold);
        btn.addEventListener('pointerup', endHold);
        btn.addEventListener('pointerleave', endHold);
        btn.addEventListener('pointercancel', endHold);
      }

      async function showQuestion(idx) {
        if (isExited) return;

        if (idx >= questions.length) {
          let stars = 1;
          if (totalWrong <= 1) stars = 3;
          else if (totalWrong <= 3) stars = 2;

          resolve({
            stars,
            correct: totalCorrect,
            wrong: totalWrong,
            answers
          });
          return;
        }

        const targetId = questions[idx];
        const targetItem = isKanjiTrack ? data.kanaById[targetId] : data.wordById[targetId];

        // Lấy chính xác từng ký tự cấu thành (bao gồm cả っ, ッ, ー nếu có trong từ)
        const targetText = isKanjiTrack ? targetItem.reading_kana : targetItem.word;
        const requiredChars = Array.from(targetText);

        // Chuẩn bị chữ nhiễu cùng hệ chữ (với Kanji thì dùng Hiragana để ghép âm đọc)
        const distractorPoolChars = isKanjiTrack
          ? data.hiraganaList.slice(0, 46).map(k => k.char)
          : data.taughtKanaIds(lesson.order, track).map(id => data.kanaById[id]?.char).filter(Boolean);

        const uniqueDistractors = distractorPoolChars.filter(ch => !requiredChars.includes(ch));
        const numDistractors = Math.max(1, Math.min(3, (maxTilesByLevel + 1) - requiredChars.length));
        const chosenDistractorChars = rng.shuffle(uniqueDistractors).slice(0, numDistractors);

        const tiles = [
          ...requiredChars.map((ch, i) => ({
            tileId: `req_${i}_${ch}`,
            char: ch
          })),
          ...chosenDistractorChars.map((ch, i) => ({
            tileId: `dist_${i}_${ch}`,
            char: ch
          }))
        ];

        const shuffledTiles = rng.shuffle(tiles);

        let currentSlotIndex = 0;
        let roundWrong = 0;
        let isWordCompleted = false;

        root.innerHTML = `
          <div class="game-container word-builder-game">
            ${renderHeader(idx, questions.length)}

            <div class="wb-target-card">
              ${isKanjiTrack ? `
                <div class="wb-kanji-hero" id="wb-emoji-anim">${targetItem.char}</div>
                <div class="wb-meaning">${targetItem.emoji || '✨'} ${targetItem.meaning_vi}</div>
                <div class="wb-sub-hint">Ghép âm đọc của chữ Kanji này nhé!</div>
              ` : `
                <div class="wb-emoji" id="wb-emoji-anim">${targetItem.emoji || '✨'}</div>
                <div class="wb-meaning">${targetItem.vi}</div>
              `}
              ${settings.romaji ? `<div class="wb-romaji">${targetItem.romaji}</div>` : ''}
            </div>

            <div class="wb-slots-row" id="wb-slots-row">
              ${requiredChars.map((ch, i) => `
                <div class="wb-slot ${i === 0 ? 'active' : ''}" data-index="${i}" data-expected-char="${ch}">
                  <span class="slot-placeholder">?</span>
                </div>
              `).join('')}
            </div>

            <div class="wb-tiles-tray" id="wb-tiles-tray">
              ${shuffledTiles.map(tile => `
                <button class="wb-tile" data-tile-id="${tile.tileId}" data-char="${tile.char}">
                  ${tile.char}
                </button>
              `).join('')}
            </div>
          </div>
        `;

        bindExitButton();

        const replayBtn = root.querySelector('#btn-replay-header');
        async function playTargetAudio(speed = 'normal') {
          if (replayBtn) replayBtn.classList.add('pulse');
          const audioKind = isKanjiTrack ? 'kanji' : 'word';
          const path = audio.audioFor(audioKind, targetItem, speed);
          await audio.play(path, { fallbackText: audio.ttsTextFor(targetItem) });
          if (replayBtn) replayBtn.classList.remove('pulse');
        }

        if (replayBtn) {
          replayBtn.onclick = () => {
            audio.playSfx('click');
            playTargetAudio('normal');
          };
        }

        setTimeout(() => playTargetAudio('normal'), 200);

        const slotEls = root.querySelectorAll('.wb-slot');
        const tileBtns = root.querySelectorAll('.wb-tile');

        function updateSlotHighlights() {
          slotEls.forEach((slot, i) => {
            if (i === currentSlotIndex) {
              slot.classList.add('active');
            } else {
              slot.classList.remove('active');
            }
          });
        }

        function checkNextHint() {
          if (roundWrong >= hintAfterWrong && currentSlotIndex < requiredChars.length) {
            const expectedChar = requiredChars[currentSlotIndex];
            tileBtns.forEach(btn => {
              if (btn.dataset.char === expectedChar && !btn.classList.contains('locked')) {
                btn.classList.add('hint-highlight');
              }
            });
          }
        }

        tileBtns.forEach(btn => {
          btn.onclick = async () => {
            if (isWordCompleted || btn.classList.contains('locked')) return;

            const char = btn.dataset.char;
            const expectedChar = requiredChars[currentSlotIndex];

            if (char === expectedChar) {
              audio.playSfx('correct');
              btn.classList.add('locked');
              btn.classList.remove('hint-highlight');

              const currentSlot = slotEls[currentSlotIndex];
              currentSlot.classList.remove('active');
              currentSlot.classList.add('filled');
              currentSlot.innerHTML = `<span class="slot-char">${char}</span>`;

              currentSlotIndex++;

              if (currentSlotIndex >= requiredChars.length) {
                isWordCompleted = true;
                totalCorrect++;
                const isFirstTry = roundWrong === 0;
                answers.push({ kind, id: targetId, correct: isFirstTry });
                progress.recordAnswer(kind, targetId, isFirstTry, data.config.mastery);

                const emojiEl = root.querySelector('#wb-emoji-anim');
                if (emojiEl) emojiEl.classList.add('celebrate-jump');

                playTargetAudio('normal').then(() => {
                  const phrase = audio.getPraisePhrase(data);
                  let praisePromise = Promise.resolve();
                  if (phrase) {
                    UI.showCheerBubble(phrase.text, phrase.vi, 'celebrate');
                    praisePromise = audio.play(audio.audioFor('ui', phrase), { fallbackText: phrase.text });
                  }
                  praisePromise.then(() => {
                    setTimeout(() => {
                      if (!isExited) {
                        qIndex++;
                        showQuestion(qIndex);
                      }
                    }, 400);
                  });
                });
              } else {
                updateSlotHighlights();
              }
            } else {
              roundWrong++;
              totalWrong++;
              audio.playSfx('wrong');
              btn.classList.add('shake', 'wrong');

              audio.playEncouragement(data).then(phrase => {
                if (phrase) UI.showCheerBubble(phrase.text, phrase.vi, 'yawn');
              });

              setTimeout(() => {
                btn.classList.remove('shake', 'wrong');
              }, 500);

              checkNextHint();
            }
          };
        });
      }

      showQuestion(0);
    });
  }
};
