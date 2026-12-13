/**
 * js/games/meet.js
 * Trò 1: "Gặp chữ" - học nhận diện chữ mới (Hiragana, Katakana đối chiếu, Kanji Lớp 1 tượng hình).
 */

import { UI } from '../core/ui.js';

export default {
  id: 'meet',

  async start(ctx) {
    const { data, audio, progress, rng, root, lesson, settings, onExit } = ctx;
    root.innerHTML = '';

    const lessonKanaIds = lesson.kana || [];
    if (lessonKanaIds.length === 0) {
      return { stars: 3, correct: 0, wrong: 0, answers: [] };
    }

    const track = lesson.track || 'hiragana';
    const isKanjiTrack = track === 'kanji';
    const answers = [];
    let totalWrong = 0;
    let totalCorrect = 0;

    return new Promise((resolve) => {
      let isExited = false;
      let exitTimer = null;

      function cleanup() {
        if (exitTimer) clearTimeout(exitTimer);
      }

      function handleExit() {
        cleanup();
        isExited = true;
        if (onExit) onExit();
        resolve(null);
      }

      function renderHeader(currentStep, totalSteps) {
        return `
          <div class="game-header">
            <button class="btn-exit-hold" id="btn-game-exit" aria-label="Thoát trò chơi">
              <span class="exit-icon">✖</span>
              <div class="exit-fill" id="exit-progress-fill"></div>
            </button>
            <div class="game-progress-bar">
              ${Array.from({ length: totalSteps }, (_, i) => `
                <div class="progress-dot ${i < currentStep ? 'done' : (i === currentStep ? 'current' : '')}"></div>
              `).join('')}
            </div>
            <div class="game-header-blank"></div>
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

      let cardIndex = 0;

      async function showCard(index) {
        if (isExited) return;
        if (index >= lessonKanaIds.length) {
          startMiniCheck(0);
          return;
        }

        const kanaId = lessonKanaIds[index];
        const item = data.kanaById[kanaId];
        const anchorWord = !isKanjiTrack && item.anchor_word_id ? data.wordById[item.anchor_word_id] : null;
        const hiraPair = track === 'katakana' && item.hiragana_pair ? data.kanaById[item.hiragana_pair] : null;

        let hasListened = false;

        let extraHtml = '';
        if (isKanjiTrack) {
          extraHtml = `
            <div class="kanji-meet-box">
              <div class="kanji-meaning-banner">
                <span class="kanji-emoji-big">${item.emoji || '✨'}</span>
                <div class="kanji-meaning-text">
                  <div class="kanji-meaning-vi">${item.meaning_vi}</div>
                  <div class="kanji-readings-row">
                    <span class="reading-pill kun">Kun: ${item.kun !== '-' ? item.kun : item.reading_kana}</span>
                    ${item.on && item.on !== '-' ? `<span class="reading-pill on">On: ${item.on}</span>` : ''}
                  </div>
                </div>
              </div>
              <p class="kanji-story-box">💡 ${item.story_vi}</p>
              ${item.example_kanji ? `
                <div class="kanji-example-row">
                  <span>Ví dụ: <strong>${item.example_kanji}</strong> (${item.example_word}) — ${item.example_vi}</span>
                </div>
              ` : ''}
            </div>
          `;
        } else if (anchorWord) {
          const chars = Array.from(anchorWord.word);
          const formattedChars = chars.map(c => (c === item.char ? `<span class="char-highlight">${c}</span>` : c)).join('');
          extraHtml = `
            <div class="anchor-word-box" id="btn-play-anchor-word" role="button" tabindex="0" aria-label="Nghe phát âm từ vựng ${anchorWord.word}">
              <div class="anchor-word-left">
                <span class="anchor-emoji">${anchorWord.emoji || '✨'}</span>
                <div class="anchor-text">
                  <div class="anchor-word-kana">${formattedChars}</div>
                  ${settings.romaji ? `<div class="anchor-word-romaji">${anchorWord.romaji}</div>` : ''}
                  <div class="anchor-word-vi">${anchorWord.vi}</div>
                </div>
              </div>
              <button class="btn-audio-word-speaker" id="btn-speaker-anchor-word" aria-label="Nghe phát âm từ ${anchorWord.word}">
                🔊
              </button>
            </div>
          `;
        }

        root.innerHTML = `
          <div class="game-container meet-game">
            ${renderHeader(index, lessonKanaIds.length * 2)}
            <div class="card-large">
              ${hiraPair ? `
                <div class="katakana-pair-badge">
                  Giống chữ Hiragana: <strong>${hiraPair.char}</strong> (${hiraPair.romaji})
                </div>
              ` : ''}

              <div class="kana-char-display ${isKanjiTrack ? 'kanji-display' : ''}">${item.char}</div>

              <div class="kana-details">
                ${isKanjiTrack
                  ? `<div class="kana-romaji">${item.reading_kana}${settings.romaji ? ` (${item.romaji})` : ''}</div>`
                  : `
                    ${settings.romaji ? `<div class="kana-romaji">${item.romaji}</div>` : ''}
                    ${settings.vi_hint && item.vi_hint ? `<div class="kana-vi-hint">(${item.vi_hint})</div>` : ''}
                  `}
              </div>

              <button class="btn-audio-huge" id="btn-play-kana" aria-label="Nghe phát âm">
                <span class="audio-wave">🔊</span>
                <span class="audio-hint-text">Chạm để nghe</span>
              </button>

              ${extraHtml}

              <button class="btn-primary btn-next-card disabled" id="btn-next-card" disabled>
                Tiếp theo ➔
              </button>
            </div>
          </div>
        `;

        bindExitButton();

        const playBtn = root.querySelector('#btn-play-kana');
        const nextBtn = root.querySelector('#btn-next-card');
        const anchorWordBtn = root.querySelector('#btn-play-anchor-word');
        const anchorSpeakerBtn = root.querySelector('#btn-speaker-anchor-word');

        function unlockNext() {
          if (!hasListened) {
            hasListened = true;
            nextBtn.classList.remove('disabled');
            nextBtn.removeAttribute('disabled');
            nextBtn.classList.add('glow');
          }
        }

        async function playItemAudio() {
          audio.playSfx('click');
          playBtn.classList.add('pulse');
          const kind = isKanjiTrack ? 'kanji' : 'kana';
          const path = audio.audioFor(kind, item);
          await audio.play(path, { fallbackText: audio.ttsTextFor(item) });
          playBtn.classList.remove('pulse');
          unlockNext();
        }

        async function playAnchorWordAudio() {
          if (!anchorWord) return;
          audio.playSfx('click');
          if (anchorSpeakerBtn) anchorSpeakerBtn.classList.add('pulse');
          if (anchorWordBtn) anchorWordBtn.classList.add('pulse');
          const path = audio.audioFor('word', anchorWord, 'normal');
          await audio.play(path, { fallbackText: anchorWord.word });
          if (anchorSpeakerBtn) anchorSpeakerBtn.classList.remove('pulse');
          if (anchorWordBtn) anchorWordBtn.classList.remove('pulse');
          unlockNext();
        }

        playBtn.onclick = playItemAudio;
        if (anchorWordBtn) {
          anchorWordBtn.onclick = (e) => {
            e.stopPropagation();
            playAnchorWordAudio();
          };
        }
        if (anchorSpeakerBtn) {
          anchorSpeakerBtn.onclick = (e) => {
            e.stopPropagation();
            playAnchorWordAudio();
          };
        }

        setTimeout(async () => {
          if (isExited) return;
          await playItemAudio();
          if (anchorWord && !isExited) {
            setTimeout(playAnchorWordAudio, 400);
          }
        }, 300);

        nextBtn.onclick = () => {
          if (!hasListened) return;
          audio.playSfx('click');
          cardIndex++;
          showCard(cardIndex);
        };
      }

      let checkIndex = 0;

      async function showMiniCheck(index) {
        if (isExited) return;
        if (index >= lessonKanaIds.length) {
          finishGame();
          return;
        }

        const targetId = lessonKanaIds[index];
        const targetItem = data.kanaById[targetId];

        const allPool = Array.from(new Set([...lessonKanaIds, ...data.taughtKanaIds(lesson.order, track)]));
        const distractors = ctx.srs.makeDistractors(targetId, allPool, 2, 'kana', rng, data);
        const choices = rng.shuffle([targetId, ...distractors]);

        let wrongCountForThisQuestion = 0;
        let isQuestionAnswered = false;

        root.innerHTML = `
          <div class="game-container meet-check-game">
            ${renderHeader(lessonKanaIds.length + index, lessonKanaIds.length * 2)}
            <div class="question-instruction">
              <span class="instruction-text">${isKanjiTrack ? 'Bé hãy chọn chữ Kanji đúng:' : 'Bé hãy chọn chữ:'}</span>
              <button class="btn-audio-replay" id="btn-replay" aria-label="Nghe lại">🔊</button>
            </div>

            <div class="target-prompt">
              ${isKanjiTrack
                ? `<span class="prompt-kanji-hint">${targetItem.emoji || '✨'} ${targetItem.meaning_vi}</span>`
                : `<span class="prompt-speaker-icon">👂</span><span class="prompt-hint-romaji">${settings.romaji ? targetItem.romaji : '???'}</span>`}
            </div>

            <div class="choices-grid choices-3">
              ${choices.map(id => {
                const k = data.kanaById[id];
                return `
                  <button class="choice-card" data-id="${id}">
                    <span class="choice-char">${k.char}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `;

        bindExitButton();

        const replayBtn = root.querySelector('#btn-replay');
        async function playTargetVoice() {
          replayBtn.classList.add('pulse');
          const kind = isKanjiTrack ? 'kanji' : 'kana';
          const path = audio.audioFor(kind, targetItem);
          await audio.play(path, { fallbackText: audio.ttsTextFor(targetItem) });
          replayBtn.classList.remove('pulse');
        }

        replayBtn.onclick = playTargetVoice;
        setTimeout(playTargetVoice, 200);

        const choiceBtns = root.querySelectorAll('.choice-card');
        choiceBtns.forEach(btn => {
          btn.onclick = async () => {
            if (isQuestionAnswered) return;
            const chosenId = btn.dataset.id;

            if (chosenId === targetId) {
              isQuestionAnswered = true;
              btn.classList.add('correct');
              audio.playSfx('correct');
              totalCorrect++;
              const isFirstTryCorrect = wrongCountForThisQuestion === 0;
              answers.push({ kind: 'kana', id: targetId, correct: isFirstTryCorrect });
              progress.recordAnswer('kana', targetId, isFirstTryCorrect, data.config.mastery);

              const phrase = audio.getPraisePhrase(data);
              let praisePromise = Promise.resolve();
              if (phrase) {
                UI.showCheerBubble(phrase.text, phrase.vi, 'celebrate');
                praisePromise = audio.play(audio.audioFor('ui', phrase), { fallbackText: phrase.text });
              }

              praisePromise.then(() => {
                setTimeout(() => {
                  if (!isExited) {
                    checkIndex++;
                    showMiniCheck(checkIndex);
                  }
                }, 400);
              });
            } else {
              wrongCountForThisQuestion++;
              totalWrong++;
              btn.classList.add('shake', 'wrong');
              audio.playSfx('wrong');

              const phrase = audio.getEncouragePhrase(data);
              if (phrase) {
                UI.showCheerBubble(phrase.text, phrase.vi, 'yawn');
                audio.play(audio.audioFor('ui', phrase), { fallbackText: phrase.text }).then(() => {
                  setTimeout(playTargetVoice, 200);
                });
              } else {
                setTimeout(playTargetVoice, 200);
              }

              if (wrongCountForThisQuestion >= 2) {
                choiceBtns.forEach(b => {
                  if (b.dataset.id === targetId) {
                    b.classList.add('hint-highlight');
                  }
                });
              }

              setTimeout(() => {
                btn.classList.remove('shake');
              }, 600);
            }
          };
        });
      }

      function startMiniCheck(idx) {
        checkIndex = idx;
        showMiniCheck(checkIndex);
      }

      function finishGame() {
        cleanup();
        let stars = 1;
        if (totalWrong <= 1) stars = 3;
        else if (totalWrong <= 3) stars = 2;

        resolve({
          stars,
          correct: totalCorrect,
          wrong: totalWrong,
          answers
        });
      }

      showCard(0);
    });
  }
};
