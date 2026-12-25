/**
 * js/screens/station.js
 * Trang ga tàu (Lesson Hub): Hiển thị các chữ của bài (chạm để nghe ngay) và lưới các trò chơi (bao gồm Tập viết).
 */

export default {
  render({ root, data, audio, progress, navigate, lessonId }) {
    root.innerHTML = '';

    const lesson = data.lessonById[lessonId] || data.lessonsOrdered[0];
    const track = lesson.track || 'hiragana';
    const isKanjiTrack = track === 'kanji';
    const isStamped = progress.hasStamp(lesson.id);
    const readableWords = data.readableWords(lesson.order, track);

    const trackMeta = {
      hiragana: { label: '🌸 Tuyến Hiragana', color: '#0284c7' },
      katakana: { label: '🚀 Tuyến Katakana', color: '#ea580c' },
      kanji: { label: '🏯 Tuyến Kanji Lớp 1', color: '#059669' }
    }[track] || { label: '🌸 Tuyến Hiragana', color: '#0284c7' };

    const gameNames = {
      meet: { name: 'Gặp chữ mới', emoji: '📇', desc: isKanjiTrack ? 'Học nghĩa, câu chuyện & âm đọc Kanji' : 'Nghe và nhận diện mặt chữ' },
      write: { name: 'Tập viết nét', emoji: '✍️', desc: 'Viết từng nét chuẩn Nhật & viết tự do', highlight: true },
      listen_pick: { name: 'Nghe & chọn', emoji: '👂', desc: 'Nối âm thanh với mặt chữ' },
      bubble_pop: { name: 'Bóng bay chữ', emoji: '🎈', desc: 'Bấm nổ bóng bay đúng âm' },
      karuta: { name: 'Đấu Karuta', emoji: '🎴', desc: 'Tranh thẻ bài cùng Bé Mây' },
      word_builder: {
        name: isKanjiTrack ? 'Ghép âm Kanji' : 'Ghép từ vựng',
        emoji: '🧩',
        desc: isKanjiTrack ? 'Ghép âm đọc Hiragana cho chữ Kanji' : 'Xếp các chữ cái thành từ'
      }
    };

    const availableGames = (lesson.games || []).filter(gId => {
      if (gId === 'karuta' && !isKanjiTrack && readableWords.length < 4) {
        return false;
      }
      return true;
    });

    const nextGameId = availableGames.find(gId => progress.getLessonStars(lesson.id, gId) === 0) || availableGames[0];
    const lessonItems = data.getLessonItems(lesson);

    root.innerHTML = `
      <div class="screen-station" data-track="${track}">
        <!-- Header -->
        <header class="station-header">
          <button class="btn-back-circle" id="btn-back-home" aria-label="Quay lại bản đồ">
            ◀
          </button>
          <div class="station-title-box">
            <span class="station-big-emoji">${lesson.station?.emoji || '🚉'}</span>
            <div class="station-heading-text">
              <span class="station-track-pill" style="background:${trackMeta.color}">${trackMeta.label}</span>
              <h2>Ga ${lesson.station?.name || lesson.id}</h2>
              <p class="station-subtitle">${lesson.title_vi}</p>
            </div>
          </div>
          <div class="station-stamp-badge ${isStamped ? 'stamped' : ''}">
            ${isStamped ? '💮 Đã đóng dấu' : '⭕ Chưa đóng dấu'}
          </div>
        </header>

        <!-- Danh sách chữ của bài (chạm vào nghe luôn) -->
        ${lessonItems.length > 0 ? `
          <div class="station-kana-banner">
            <span class="kana-banner-label">
              ${lesson.type === 'new' ? 'Hành khách hôm nay (chạm để nghe):' : 'Chữ ôn tập trong ga:'}
            </span>
            <div class="kana-banner-list">
              ${lessonItems.slice(0, 10).map(kId => {
                const k = data.kanaById[kId];
                if (!k) return '';
                return `
                  <button class="kana-chip-btn" data-id="${kId}" title="Chạm để nghe ${k.char}">
                    <span class="kana-chip-char">${k.char}</span>
                    <span class="kana-chip-sub">${isKanjiTrack ? k.meaning_vi : k.romaji}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Nút chơi nhanh + Nút Tập viết nổi bật -->
        <div class="station-quick-play">
          <button class="btn-primary btn-play-next" id="btn-quick-play">
            ▶ Chơi tiếp: ${gameNames[nextGameId]?.name || nextGameId}
          </button>
          <button class="btn-secondary btn-write-shortcut" id="btn-quick-write">
            ✍️ Tập viết bài này
          </button>
        </div>

        <!-- Lưới 2 cột các trò chơi của ga -->
        <main class="station-games-grid">
          ${availableGames.map(gId => {
            const meta = gameNames[gId] || { name: gId, emoji: '🎮', desc: '' };
            const stars = progress.getLessonStars(lesson.id, gId);
            return `
              <div class="game-item-card ${meta.highlight ? 'game-card-highlight' : ''}" data-game-id="${gId}">
                <div class="game-item-icon">${meta.emoji}</div>
                <div class="game-item-info">
                  <div class="game-item-title">
                    ${meta.name}
                    ${meta.highlight ? '<span class="game-badge-new">Luyện nét</span>' : ''}
                  </div>
                  <div class="game-item-desc">${meta.desc}</div>
                </div>
                <div class="game-item-stars">
                  ${[1, 2, 3].map(i => `
                    <span class="star-icon ${i <= stars ? 'earned' : 'empty'}">⭐</span>
                  `).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </main>
      </div>
    `;

    root.querySelector('#btn-back-home').onclick = () => {
      audio.playSfx('click');
      navigate('#/home');
    };

    root.querySelector('#btn-quick-play').onclick = () => {
      audio.playSfx('click');
      navigate(`#/play/${lesson.id}/${nextGameId}`);
    };

    root.querySelector('#btn-quick-write').onclick = () => {
      audio.playSfx('click');
      navigate(`#/play/${lesson.id}/write`);
    };

    root.querySelectorAll('.kana-chip-btn').forEach(btn => {
      btn.onclick = () => {
        const item = data.kanaById[btn.dataset.id];
        if (!item) return;
        audio.playSfx('click');
        const kind = item.script === 'kanji' ? 'kanji' : 'kana';
        audio.play(audio.audioFor(kind, item), { fallbackText: audio.ttsTextFor(item) });
      };
    });

    root.querySelectorAll('.game-item-card').forEach(card => {
      card.onclick = () => {
        audio.playSfx('click');
        navigate(`#/play/${lesson.id}/${card.dataset.gameId}`);
      };
    });
  }
};
