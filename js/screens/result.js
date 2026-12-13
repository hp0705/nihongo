/**
 * js/screens/result.js
 * Màn hình kết quả trò chơi: Hiệu ứng sao bay, hộp quà sticker và đóng con dấu ga.
 */

import { UI } from '../core/ui.js';

export default {
  render({ root, data, audio, progress, navigate, result, lessonId, gameId }) {
    root.innerHTML = '';

    const stars = result?.stars || 1;
    const isStandaloneWrite = lessonId === 'free';
    const lesson = !isStandaloneWrite ? (data.lessonById[lessonId] || data.lessonsOrdered[0]) : null;
    const track = lesson?.track || progress.getSettings().active_track || 'hiragana';

    progress.addStars(stars);

    let newlyStamped = false;
    let newlyUnlockedSticker = null;

    if (lesson) {
      progress.recordGameResult(lessonId, gameId, stars);
      progress.markMissionGameDone(lessonId, gameId);

      const readableWords = data.readableWords(lesson.order, track);
      const isKanjiTrack = track === 'kanji';
      const availableGames = (lesson.games || []).filter(g => {
        if (g === 'karuta' && !isKanjiTrack && readableWords.length < 4) return false;
        return true;
      });

      const isAllGamesPlayed = availableGames.every(g => progress.getLessonStars(lesson.id, g) > 0);
      const wasAlreadyStamped = progress.hasStamp(lesson.id);
      if (isAllGamesPlayed && !wasAlreadyStamped) {
        progress.setStamp(lesson.id);
        newlyStamped = true;
      }

      const mission = progress.getTodayMission(data.lessonsOrdered, false, track);
      if (mission.completed && !mission.claimed_sticker) {
        const currentStickers = progress.getStickers();
        const allStickers = data.config.stickers || [];
        const unowned = allStickers.filter(s => !currentStickers.includes(s));
        if (unowned.length > 0) {
          newlyUnlockedSticker = unowned[Math.floor(Math.random() * unowned.length)];
          progress.unlockSticker(newlyUnlockedSticker);
        }
        mission.claimed_sticker = true;
        progress.save();
      }
    }

    const praisePhrases = [
      'ui_mai_jouzu',
      'ui_mai_sugoi',
      'ui_mai_yatta',
      'ui_mai_kakkoii',
      'ui_mai_sono_choushi',
      'ui_yoku_dekimashita'
    ];
    const randomPraiseId = praisePhrases[Math.floor(Math.random() * praisePhrases.length)];
    const praiseItem = data.uiPhraseById[randomPraiseId];

    root.innerHTML = `
      <div class="screen-result">
        <div class="result-card">
          <div class="result-mascot">
            ${UI.renderMascot('celebrate', '110px')}
          </div>

          <div class="result-praise-box">
            <h2 class="praise-ja">${praiseItem?.text || 'すごい!'}</h2>
            <p class="praise-vi">${praiseItem?.vi || 'Bé làm tốt lắm!'}</p>
          </div>

          <div class="result-stars-row">
            ${[1, 2, 3].map(i => `
              <div class="star-burst ${i <= stars ? 'active' : ''}" style="animation-delay: ${i * 0.25}s">
                <span class="star-big">⭐</span>
              </div>
            `).join('')}
          </div>

          ${newlyStamped && lesson ? `
            <div class="reward-banner stamp-banner">
              <span class="stamp-giant">💮</span>
              <div class="reward-text">
                <div class="reward-title">Đã nhận Con Dấu Ga ${lesson.station?.name || lesson.id}!</div>
                <div class="reward-desc">Chúc mừng bé đã chinh phục trọn vẹn ga này!</div>
              </div>
            </div>
          ` : ''}

          ${newlyUnlockedSticker ? `
            <div class="reward-banner sticker-banner">
              <span class="gift-box-anim">🎁 ➔ ${newlyUnlockedSticker}</span>
              <div class="reward-text">
                <div class="reward-title">Quà nhiệm vụ hôm nay!</div>
                <div class="reward-desc">Bé được tặng thêm 1 sticker mới vào sổ!</div>
              </div>
            </div>
          ` : ''}

          <div class="result-actions">
            <button class="btn-primary btn-action-large" id="btn-result-continue">
              ${lesson ? '▶ Chơi tiếp' : '📖 Về bảng chữ'}
            </button>
            <button class="btn-secondary btn-action-large" id="btn-result-home">
              🏠 Về bản đồ ga
            </button>
          </div>
        </div>
      </div>
    `;

    setTimeout(() => {
      audio.playSfx('fanfare');
      UI.triggerConfetti();
      if (praiseItem) {
        const audioPath = audio.audioFor('ui', praiseItem);
        audio.play(audioPath, { fallbackText: praiseItem.text });
      }
      if (newlyStamped) {
        setTimeout(() => audio.playSfx('stamp'), 800);
      }
    }, 200);

    root.querySelector('#btn-result-continue').onclick = () => {
      audio.playSfx('click');
      if (lesson) {
        navigate(`#/station/${lesson.id}`);
      } else {
        navigate(`#/chart/${track}`);
      }
    };

    root.querySelector('#btn-result-home').onclick = () => {
      audio.playSfx('click');
      navigate('#/home');
    };
  }
};
