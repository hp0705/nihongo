/**
 * js/screens/home.js
 * Màn hình chính: Chọn 3 tuyến Shinkansen (Hiragana, Katakana, Kanji Lớp 1),
 * lọc chặng, nhiệm vụ hôm nay, thanh công cụ nhanh (Bảng chữ / Tập viết / Sticker).
 */

import { UI } from '../core/ui.js';

export default {
  render({ root, data, audio, progress, navigate }) {
    root.innerHTML = '';

    const tracks = data.config.tracks || [
      { id: 'hiragana', name_vi: 'Hiragana', name_ja: 'ひらがな', subtitle: '46 chữ + 25 biến âm', emoji: '🌸', chapters: [] },
      { id: 'katakana', name_vi: 'Katakana', name_ja: 'カタカナ', subtitle: '46 chữ + 25 biến âm', emoji: '🚀', chapters: [] },
      { id: 'kanji', name_vi: 'Kanji Lớp 1', name_ja: '小学1年漢字', subtitle: '80 chữ cho bé vào lớp 1', emoji: '🏯', chapters: [] }
    ];

    let activeTrack = progress.getSettings().active_track || 'hiragana';
    if (!tracks.some(t => t.id === activeTrack)) activeTrack = 'hiragana';
    let activeChapter = 'all';

    const stars = progress.getStars();
    const animalLevel = progress.getAnimalLevel(data.config.levels);
    const streak = progress.touchDay();
    const stickers = progress.getStickers();
    const totalStickers = data.config.stickers?.length || 30;

    function getTrackStats(trackId) {
      const list = data.lessonsByTrack?.[trackId] || [];
      const stamped = list.filter(l => progress.hasStamp(l.id)).length;
      return { total: list.length, stamped };
    }

    function renderView() {
      const currentTrackMeta = tracks.find(t => t.id === activeTrack) || tracks[0];
      const trackLessons = data.lessonsByTrack?.[activeTrack] || data.lessonsOrdered;
      const filteredLessons = activeChapter === 'all'
        ? trackLessons
        : trackLessons.filter(l => l.chapter === activeChapter);

      const mission = progress.getTodayMission(data.lessonsOrdered, false, activeTrack);
      const missionDoneCount = mission.games.filter(g => g.done).length;

      const gameNameMap = {
        meet: 'Gặp chữ',
        write: 'Tập viết',
        listen_pick: 'Nghe & chọn',
        bubble_pop: 'Bóng bay',
        karuta: 'Karuta',
        word_builder: 'Ghép từ'
      };

      root.innerHTML = `
        <div class="screen-home" data-track="${activeTrack}">
          <!-- Header: Bậc con vật, Sao, Chuỗi ngày, Phụ huynh -->
          <header class="home-header">
            <div class="user-rank-badge">
              <span class="rank-emoji">${animalLevel.currentLevel.emoji}</span>
              <div class="rank-info">
                <span class="rank-name">${animalLevel.currentLevel.name_vi} (${animalLevel.currentLevel.name_ja})</span>
                <div class="rank-bar-bg">
                  <div class="rank-bar-fill" style="width: ${animalLevel.progressRatio * 100}%"></div>
                </div>
              </div>
            </div>

            <div class="header-stats">
              <div class="stat-pill star-pill">
                <span class="stat-icon">⭐</span>
                <span class="stat-value">${stars}</span>
              </div>
              <div class="stat-pill streak-pill" title="Số ngày liên tiếp lên tàu">
                <span class="stat-icon">🔥</span>
                <span class="stat-value">${streak} ngày</span>
              </div>
              <button class="btn-parent-gate" id="btn-open-parent" aria-label="Khu vực phụ huynh">
                ⚙️
              </button>
            </div>
          </header>

          <!-- Thanh chọn 3 Tuyến Tàu Shinkansen -->
          <section class="track-switcher" aria-label="Chọn tuyến học">
            ${tracks.map(t => {
              const st = getTrackStats(t.id);
              const isSelected = t.id === activeTrack;
              const pct = st.total > 0 ? Math.round((st.stamped / st.total) * 100) : 0;
              return `
                <button class="track-card ${isSelected ? 'active' : ''}" data-track-id="${t.id}">
                  <div class="track-card-top">
                    <span class="track-emoji">${t.emoji}</span>
                    <div class="track-titles">
                      <span class="track-name-vi">${t.name_vi}</span>
                      <span class="track-name-ja">${t.name_ja}</span>
                    </div>
                  </div>
                  <div class="track-subtitle">${t.subtitle}</div>
                  <div class="track-progress-row">
                    <div class="track-progress-bar">
                      <div class="track-progress-fill" style="width: ${pct}%"></div>
                    </div>
                    <span class="track-progress-text">${st.stamped}/${st.total} ga</span>
                  </div>
                </button>
              `;
            }).join('')}
          </section>

          <!-- Khung chào Bé Mây & Nhiệm vụ hôm nay -->
          <section class="mascot-mission-banner">
            <div class="mascot-greeting" id="mascot-greeting">
              ${UI.renderMascot('normal', '84px')}
              <div class="mascot-speech-bubble">
                <p class="bubble-ja">こんにちは！</p>
                <p class="bubble-vi">Tuyến <strong>${currentTrackMeta.name_vi}</strong> sẵn sàng khởi hành!</p>
              </div>
            </div>

            <div class="today-mission-card ${mission.completed ? 'completed' : ''}" id="mission-card">
              <div class="mission-header">
                <span class="mission-title">🎯 Nhiệm vụ hôm nay (${missionDoneCount}/3)</span>
                ${mission.completed ? '<span class="mission-badge-done">Hoàn thành! 🎉</span>' : ''}
              </div>
              <div class="mission-steps">
                ${mission.games.map(g => {
                  const lesson = data.lessonById[g.lessonId];
                  return `
                    <div class="mission-step-item ${g.done ? 'step-done' : ''}" data-lesson-id="${g.lessonId}" data-game-id="${g.gameId}">
                      <span class="step-check">${g.done ? '✅' : '⚪'}</span>
                      <span class="step-text">${lesson?.station?.emoji || '🚉'} ${lesson?.station?.name || g.lessonId}: ${gameNameMap[g.gameId] || g.gameId}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </section>

          <!-- Bản đồ tuyến đường sắt Shinkansen + Bộ lọc chặng -->
          <main class="railway-map-section">
            <div class="railway-toolbar">
              <div class="chapter-pills">
                ${(currentTrackMeta.chapters || []).map(ch => `
                  <button class="chapter-pill ${activeChapter === ch.id ? 'active' : ''}" data-chapter="${ch.id}">
                    ${ch.label}
                  </button>
                `).join('')}
              </div>
              <div class="railway-scroll-arrows">
                <button class="btn-scroll-arrow" id="btn-rail-left" aria-label="Cuộn trái">◀</button>
                <button class="btn-scroll-arrow" id="btn-rail-right" aria-label="Cuộn phải">▶</button>
              </div>
            </div>

            <div class="railway-scroll-wrapper" id="railway-scroll">
              <div class="railway-track">
                ${filteredLessons.map(lesson => {
                  const isUnlocked = progress.isStationUnlocked(lesson.id, data.lessonsOrdered);
                  const hasStamp = progress.hasStamp(lesson.id);
                  const isReview = lesson.type === 'review';
                  const bestStars = progress.state.lessons[lesson.id]?.best_stars || {};
                  const starsCount = Object.values(bestStars).reduce((acc, s) => acc + s, 0);

                  // Preview ngắn các chữ trong ga
                  const previewChars = lesson.type === 'new' && lesson.kana
                    ? lesson.kana.slice(0, 5).map(id => data.kanaById[id]?.char || '').join(' ')
                    : 'Ôn tập';

                  return `
                    <div class="station-node ${isUnlocked ? 'unlocked' : 'locked'} ${hasStamp ? 'stamped' : ''} ${isReview ? 'node-review' : ''}"
                         data-lesson-id="${lesson.id}">
                      <div class="station-code-tag">${lesson.id}</div>
                      <div class="station-pin">
                        <span class="station-emoji">${lesson.station?.emoji || '🚉'}</span>
                        ${!isUnlocked ? '<span class="lock-icon">🔒</span>' : ''}
                        ${hasStamp ? '<span class="stamp-icon">💮</span>' : ''}
                      </div>
                      <div class="station-signboard">
                        <div class="station-name-ja">${lesson.station?.name || lesson.id}</div>
                        <div class="station-preview-chars">${previewChars}</div>
                        <div class="station-title-vi">${lesson.title_vi}</div>
                        ${isUnlocked ? `<div class="station-stars">⭐ ${starsCount}</div>` : ''}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </main>

          <!-- Thanh công cụ nhanh dưới cùng -->
          <footer class="home-footer">
            <button class="btn-quick-action btn-chart-open" id="btn-open-chart">
              <span class="book-icon">📖</span>
              <span class="book-label">Bảng chữ cái</span>
            </button>
            <button class="btn-quick-action btn-write-quick" id="btn-open-write-quick">
              <span class="book-icon">✍️</span>
              <span class="book-label">Tập viết nhanh</span>
            </button>
            <button class="btn-quick-action btn-sticker-book" id="btn-open-stickers">
              <span class="book-icon">🏷️</span>
              <span class="book-label">Sticker (${stickers.length}/${totalStickers})</span>
            </button>
          </footer>
        </div>
      `;

      bindEvents();
    }

    function bindEvents() {
      root.querySelectorAll('.track-card').forEach(btn => {
        btn.onclick = () => {
          audio.playSfx('click');
          activeTrack = btn.dataset.trackId;
          activeChapter = 'all';
          progress.setSetting('active_track', activeTrack);
          renderView();
        };
      });

      root.querySelectorAll('.chapter-pill').forEach(btn => {
        btn.onclick = () => {
          audio.playSfx('click');
          activeChapter = btn.dataset.chapter;
          renderView();
        };
      });

      const railScroll = root.querySelector('#railway-scroll');
      const leftBtn = root.querySelector('#btn-rail-left');
      const rightBtn = root.querySelector('#btn-rail-right');
      if (railScroll && leftBtn && rightBtn) {
        leftBtn.onclick = () => railScroll.scrollBy({ left: -280, behavior: 'smooth' });
        rightBtn.onclick = () => railScroll.scrollBy({ left: 280, behavior: 'smooth' });
      }

      const mascotGreeting = root.querySelector('#mascot-greeting');
      if (mascotGreeting) {
        mascotGreeting.onclick = async () => {
          audio.playSfx('click');
          const konnichiwa = data.uiPhraseById['ui_konnichiwa'];
          if (konnichiwa) {
            await audio.play(audio.audioFor('ui', konnichiwa), { fallbackText: 'こんにちは' });
          }
        };
      }

      root.querySelectorAll('.station-node.unlocked').forEach(node => {
        node.onclick = () => {
          audio.playSfx('click');
          navigate(`#/station/${node.dataset.lessonId}`);
        };
      });

      root.querySelectorAll('.mission-step-item:not(.step-done)').forEach(step => {
        step.onclick = () => {
          audio.playSfx('click');
          const { lessonId, gameId } = step.dataset;
          navigate(`#/play/${lessonId}/${gameId}`);
        };
      });

      root.querySelector('#btn-open-chart').onclick = () => {
        audio.playSfx('click');
        navigate(`#/chart/${activeTrack}`);
      };

      root.querySelector('#btn-open-write-quick').onclick = () => {
        audio.playSfx('click');
        navigate(`#/write-quick/${activeTrack}`);
      };

      root.querySelector('#btn-open-stickers').onclick = () => {
        audio.playSfx('click');
        navigate('#/stickers');
      };

      const parentBtn = root.querySelector('#btn-open-parent');
      if (parentBtn) {
        parentBtn.onclick = async () => {
          audio.playSfx('click');
          const passed = await UI.askParentMathGate();
          if (passed) {
            navigate('#/parent');
          }
        };
      }
    }

    renderView();
  }
};
