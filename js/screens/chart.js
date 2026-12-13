/**
 * js/screens/chart.js
 * Bảng chữ cái tương tác: Hiragana (71), Katakana (71) theo lưới 5 cột chuẩn Nhật,
 * và 80 chữ Kanji Lớp 1 theo chủ đề. Chạm để nghe phát âm, xem nét viết và vào tập viết ngay.
 */

const GOJUON_ROWS = [
  { label: 'A', chars: ['あ', 'い', 'う', 'え', 'お'] },
  { label: 'KA', chars: ['か', 'き', 'く', 'け', 'こ'] },
  { label: 'SA', chars: ['さ', 'し', 'す', 'せ', 'そ'] },
  { label: 'TA', chars: ['た', 'ち', 'つ', 'て', 'と'] },
  { label: 'NA', chars: ['な', 'に', 'ぬ', 'ね', 'の'] },
  { label: 'HA', chars: ['は', 'ひ', 'ふ', 'へ', 'ほ'] },
  { label: 'MA', chars: ['ま', 'み', 'む', 'め', 'も'] },
  { label: 'YA', chars: ['や', null, 'ゆ', null, 'よ'] },
  { label: 'RA', chars: ['ら', 'り', 'る', 'れ', 'ろ'] },
  { label: 'WA', chars: ['わ', null, null, null, 'を'] },
  { label: 'N', chars: ['ん', null, null, null, null] }
];

const DAKUTEN_ROWS = [
  { label: 'GA', chars: ['が', 'ぎ', 'ぐ', 'げ', 'ご'] },
  { label: 'ZA', chars: ['ざ', 'じ', 'ず', 'ぜ', 'ぞ'] },
  { label: 'DA', chars: ['だ', 'ぢ', 'づ', 'で', 'ど'] },
  { label: 'BA', chars: ['ば', 'び', 'ぶ', 'べ', 'ぼ'] },
  { label: 'PA', chars: ['ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ'] }
];

const KATA_GOJUON_ROWS = [
  { label: 'A', chars: ['ア', 'イ', 'ウ', 'エ', 'オ'] },
  { label: 'KA', chars: ['カ', 'キ', 'ク', 'ケ', 'コ'] },
  { label: 'SA', chars: ['サ', 'シ', 'ス', 'セ', 'ソ'] },
  { label: 'TA', chars: ['タ', 'チ', 'ツ', 'テ', 'ト'] },
  { label: 'NA', chars: ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ'] },
  { label: 'HA', chars: ['ハ', 'ヒ', 'フ', 'ヘ', 'ホ'] },
  { label: 'MA', chars: ['マ', 'ミ', 'ム', 'メ', 'モ'] },
  { label: 'YA', chars: ['ヤ', null, 'ユ', null, 'ヨ'] },
  { label: 'RA', chars: ['ラ', 'リ', 'ル', 'レ', 'ロ'] },
  { label: 'WA', chars: ['ワ', null, null, null, 'ヲ'] },
  { label: 'N', chars: ['ン', null, null, null, null] }
];

const KATA_DAKUTEN_ROWS = [
  { label: 'GA', chars: ['ガ', 'ギ', 'グ', 'ゲ', 'ゴ'] },
  { label: 'ZA', chars: ['ザ', 'ジ', 'ズ', 'ゼ', 'ゾ'] },
  { label: 'DA', chars: ['ダ', 'ヂ', 'ヅ', 'デ', 'ド'] },
  { label: 'BA', chars: ['バ', 'ビ', 'ブ', 'ベ', 'ボ'] },
  { label: 'PA', chars: ['パ', 'ピ', 'プ', 'ペ', 'ポ'] }
];

export default {
  render({ root, data, audio, progress, navigate, track = 'hiragana' }) {
    let activeTrack = ['hiragana', 'katakana', 'kanji'].includes(track)
      ? track
      : (progress.getSettings().active_track || 'hiragana');

    let activeModalTimers = [];
    function clearModalTimers() {
      activeModalTimers.forEach(t => clearTimeout(t));
      activeModalTimers = [];
    }

    function getMasteryDotClass(itemId) {
      const entry = progress.state.kana?.[itemId];
      if (!entry || (entry.correct === 0 && entry.wrong === 0)) return 'srs-dot-new';
      if (entry.box >= 2) return 'srs-dot-good';
      if (entry.box === 1) return 'srs-dot-mid';
      return 'srs-dot-weak';
    }

    function renderKanaGrid(rows, itemsByChar) {
      return `
        <div class="chart-kana-grid">
          ${rows.map(row => `
            <div class="chart-kana-row">
              <div class="chart-row-label">${row.label}</div>
              ${row.chars.map(ch => {
                if (!ch) return '<div class="chart-cell-empty"></div>';
                const item = itemsByChar[ch];
                if (!item) return '<div class="chart-cell-empty"></div>';
                const dotClass = getMasteryDotClass(item.id);
                return `
                  <button class="chart-char-btn" data-id="${item.id}" aria-label="${item.char} ${item.romaji}">
                    <span class="chart-dot ${dotClass}"></span>
                    <span class="chart-char-main">${item.char}</span>
                    <span class="chart-char-sub">${item.romaji}</span>
                  </button>
                `;
              }).join('')}
            </div>
          `).join('')}
        </div>
      `;
    }

    function renderKanjiSections() {
      const chapters = [
        { title: '1. Số đếm & Tên gọi (15 chữ)', lessons: ['J1', 'J2', 'J3'] },
        { title: '2. Thiên nhiên & Thời tiết (15 chữ)', lessons: ['J4', 'J5', 'J6'] },
        { title: '3. Cây cỏ, Động vật & Con người (15 chữ)', lessons: ['J7', 'J8', 'J9'] },
        { title: '4. Cơ thể, Trường lớp & Đời sống (35 chữ)', lessons: ['J10', 'J11', 'J12', 'J13', 'J14', 'J15', 'J16'] }
      ];

      return chapters.map(chap => {
        const items = [];
        for (const lid of chap.lessons) {
          const les = data.lessonById[lid];
          if (les?.kana) {
            for (const kid of les.kana) {
              if (data.kanaById[kid]) items.push(data.kanaById[kid]);
            }
          }
        }
        return `
          <div class="chart-section-block">
            <h3 class="chart-section-title">${chap.title}</h3>
            <div class="chart-kanji-grid">
              ${items.map(kj => `
                <button class="chart-kanji-card" data-id="${kj.id}">
                  <span class="chart-dot ${getMasteryDotClass(kj.id)}"></span>
                  <div class="chart-kanji-top">
                    <span class="chart-kanji-char">${kj.char}</span>
                    <span class="chart-kanji-emoji">${kj.emoji || ''}</span>
                  </div>
                  <div class="chart-kanji-meaning">${kj.meaning_vi}</div>
                  <div class="chart-kanji-read">${kj.reading_kana}</div>
                </button>
              `).join('')}
            </div>
          </div>
        `;
      }).join('');
    }

    function openDetailModal(item) {
      clearModalTimers();
      const existing = document.querySelector('.chart-detail-backdrop');
      if (existing) existing.remove();

      const strokeData = data.strokesByChar?.[item.char];
      const paths = strokeData?.paths || [];
      const starts = strokeData?.starts || [];
      const isKanji = item.script === 'kanji';
      const isKata = item.script === 'katakana';
      const anchorWord = !isKanji && item.anchor_word_id ? data.wordById[item.anchor_word_id] : null;
      const hiraPair = isKata && item.hiragana_pair ? data.kanaById[item.hiragana_pair] : null;

      const modal = document.createElement('div');
      modal.className = 'modal-backdrop chart-detail-backdrop';
      modal.innerHTML = `
        <div class="modal-card chart-detail-modal">
          <button class="modal-close-x" id="btn-close-detail" aria-label="Đóng">✖</button>

          <div class="detail-top-row">
            <div class="detail-stroke-box">
              <div class="genkou-grid-lines">
                <div class="grid-cross-v"></div>
                <div class="grid-cross-h"></div>
              </div>
              <svg viewBox="0 0 109 109" class="detail-svg" id="detail-stroke-svg">
                ${paths.map(d => `<path d="${d}" fill="none" stroke="#cbd5e1" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />`).join('')}
                <g id="detail-anim-layer"></g>
              </svg>
            </div>

            <div class="detail-info-col">
              <div class="detail-big-char">${item.char}</div>
              ${isKanji ? `
                <div class="detail-meaning">${item.emoji || ''} ${item.meaning_vi}</div>
                <div class="detail-sub">Đọc: <strong>${item.reading_display || item.reading_kana}</strong> (${item.romaji})</div>
                ${item.on && item.on !== '-' ? `<div class="detail-sub">On: ${item.on}</div>` : ''}
              ` : `
                <div class="detail-meaning">${item.romaji}</div>
                ${item.vi_hint ? `<div class="detail-sub">${item.vi_hint}</div>` : ''}
                ${hiraPair ? `<div class="detail-sub">Hiragana: <strong>${hiraPair.char}</strong></div>` : ''}
              `}
              <div class="detail-strokes-count">✍️ ${item.stroke_count} nét</div>
            </div>
          </div>

          ${isKanji && item.story_vi ? `<p class="detail-story">💡 ${item.story_vi}</p>` : ''}
          ${anchorWord ? `
            <div class="detail-anchor-bar" id="btn-detail-word-audio">
              <span>${anchorWord.emoji} <strong>${anchorWord.word}</strong> — ${anchorWord.vi}</span>
              <span>🔊</span>
            </div>
          ` : ''}
          ${isKanji && item.example_kanji ? `
            <div class="detail-anchor-bar">
              <span>Ví dụ: <strong>${item.example_kanji}</strong> (${item.example_word}) — ${item.example_vi}</span>
            </div>
          ` : ''}

          <div class="detail-actions">
            <button class="btn-secondary" id="btn-detail-listen">🔊 Nghe</button>
            ${paths.length > 0 ? `<button class="btn-secondary" id="btn-detail-anim">▶ Xem nét</button>` : ''}
            <button class="btn-primary" id="btn-detail-write">✍️ Tập viết chữ này</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      const animLayer = modal.querySelector('#detail-anim-layer');
      function playStrokesAnim() {
        if (!animLayer || paths.length === 0) return;
        clearModalTimers();
        animLayer.innerHTML = '';
        paths.forEach((d, i) => {
          const t = setTimeout(() => {
            const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            p.setAttribute('d', d);
            p.setAttribute('fill', 'none');
            p.setAttribute('stroke', '#0284c7');
            p.setAttribute('stroke-width', '7');
            p.setAttribute('stroke-linecap', 'round');
            p.setAttribute('stroke-linejoin', 'round');
            animLayer.appendChild(p);
            const len = p.getTotalLength();
            p.style.strokeDasharray = `${len}`;
            p.style.strokeDashoffset = `${len}`;
            p.getBoundingClientRect();
            p.style.transition = 'stroke-dashoffset 520ms ease';
            p.style.strokeDashoffset = '0';

            const st = starts[i] || [54.5, 54.5];
            const badge = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            badge.innerHTML = `
              <circle cx="${st[0]}" cy="${st[1]}" r="6" fill="#e11d48" />
              <text x="${st[0]}" y="${st[1] + 2}" text-anchor="middle" font-size="6" font-weight="900" fill="#fff">${i + 1}</text>
            `;
            animLayer.appendChild(badge);
          }, i * 580);
          activeModalTimers.push(t);
        });
      }

      const kind = isKanji ? 'kanji' : 'kana';
      const playAudio = () => audio.play(audio.audioFor(kind, item), { fallbackText: audio.ttsTextFor(item) });

      modal.querySelector('#btn-close-detail').onclick = () => {
        clearModalTimers();
        modal.remove();
      };
      modal.onclick = (e) => {
        if (e.target === modal) {
          clearModalTimers();
          modal.remove();
        }
      };
      modal.querySelector('#btn-detail-listen').onclick = () => {
        audio.playSfx('click');
        playAudio();
      };
      const animBtn = modal.querySelector('#btn-detail-anim');
      if (animBtn) {
        animBtn.onclick = () => {
          audio.playSfx('click');
          playStrokesAnim();
        };
      }
      const wordBar = modal.querySelector('#btn-detail-word-audio');
      if (wordBar && anchorWord) {
        wordBar.onclick = () => {
          audio.playSfx('click');
          audio.play(audio.audioFor('word', anchorWord, 'normal'), { fallbackText: anchorWord.word });
        };
      }
      modal.querySelector('#btn-detail-write').onclick = () => {
        clearModalTimers();
        modal.remove();
        audio.playSfx('click');
        navigate(`#/write/${item.id}`);
      };

      playAudio();
      if (paths.length > 0) playStrokesAnim();
    }

    function renderView() {
      const hiraByChar = Object.fromEntries(data.hiraganaList.map(k => [k.char, k]));
      const kataByChar = Object.fromEntries(data.katakanaList.map(k => [k.char, k]));

      let bodyHtml = '';
      if (activeTrack === 'hiragana') {
        bodyHtml = `
          <div class="chart-section-block">
            <h3 class="chart-section-title">🌸 46 Chữ Hiragana Cơ Bản</h3>
            ${renderKanaGrid(GOJUON_ROWS, hiraByChar)}
          </div>
          <div class="chart-section-block">
            <h3 class="chart-section-title">✨ 25 Chữ Biến Âm (Đục / Bán đục)</h3>
            ${renderKanaGrid(DAKUTEN_ROWS, hiraByChar)}
          </div>
        `;
      } else if (activeTrack === 'katakana') {
        bodyHtml = `
          <div class="chart-section-block">
            <h3 class="chart-section-title">🚀 46 Chữ Katakana Cơ Bản</h3>
            ${renderKanaGrid(KATA_GOJUON_ROWS, kataByChar)}
          </div>
          <div class="chart-section-block">
            <h3 class="chart-section-title">✨ 25 Chữ Biến Âm (Đục / Bán đục)</h3>
            ${renderKanaGrid(KATA_DAKUTEN_ROWS, kataByChar)}
          </div>
        `;
      } else {
        bodyHtml = renderKanjiSections();
      }

      root.innerHTML = `
        <div class="screen-chart" data-track="${activeTrack}">
          <header class="chart-header">
            <button class="btn-back-circle" id="btn-chart-back" aria-label="Quay lại">◀</button>
            <div class="chart-title-box">
              <h2>📖 Bảng Chữ & Tập Viết</h2>
              <p>Chạm vào bất kỳ chữ nào để nghe, xem nét và luyện viết</p>
            </div>
            <button class="btn-primary btn-quick-write-top" id="btn-chart-quick-write">
              ✍️ Tập viết nhanh
            </button>
          </header>

          <div class="chart-tabs">
            <button class="chart-tab-btn ${activeTrack === 'hiragana' ? 'active' : ''}" data-track="hiragana">
              🌸 Hiragana <span class="tab-count">(71)</span>
            </button>
            <button class="chart-tab-btn ${activeTrack === 'katakana' ? 'active' : ''}" data-track="katakana">
              🚀 Katakana <span class="tab-count">(71)</span>
            </button>
            <button class="chart-tab-btn ${activeTrack === 'kanji' ? 'active' : ''}" data-track="kanji">
              🏯 Kanji Lớp 1 <span class="tab-count">(80)</span>
            </button>
          </div>

          <div class="chart-legend">
            <span><i class="legend-dot srs-dot-new"></i> Chưa học</span>
            <span><i class="legend-dot srs-dot-weak"></i> Cần ôn</span>
            <span><i class="legend-dot srs-dot-mid"></i> Đang nhớ</span>
            <span><i class="legend-dot srs-dot-good"></i> Thành thạo</span>
          </div>

          <main class="chart-scroll-area">
            ${bodyHtml}
          </main>
        </div>
      `;

      root.querySelector('#btn-chart-back').onclick = () => {
        audio.playSfx('click');
        navigate('#/home');
      };

      root.querySelector('#btn-chart-quick-write').onclick = () => {
        audio.playSfx('click');
        navigate(`#/write-quick/${activeTrack}`);
      };

      root.querySelectorAll('.chart-tab-btn').forEach(btn => {
        btn.onclick = () => {
          audio.playSfx('click');
          activeTrack = btn.dataset.track;
          progress.setSetting('active_track', activeTrack);
          renderView();
        };
      });

      root.querySelectorAll('.chart-char-btn, .chart-kanji-card').forEach(btn => {
        btn.onclick = () => {
          audio.playSfx('click');
          const item = data.kanaById[btn.dataset.id];
          if (item) openDetailModal(item);
        };
      });
    }

    renderView();
  }
};
