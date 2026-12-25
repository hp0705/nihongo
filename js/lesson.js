/**
 * js/lesson.js — Điều phối 1 buổi học chuẩn:
 * 1. Xem hình & chữ, nghe âm -> 2. Nghe chọn chữ -> 3. Bong bóng hoặc Ghép hình -> 4. Tập viết -> 5. Khen.
 */

import { runLearn } from './screens/learn.js';
import { runListen } from './games/listen.js';
import { runBubble } from './games/bubble.js';
import { runMatch } from './games/match.js';
import { runWrite } from './writing/write.js';

function showCelebrate({ root, day, audio, onHome }) {
  root.innerHTML = `
    <div class="screen celebrate-screen">
      <div class="card celebrate-card">
        <div class="cele-emoji">🎉🌸🎉</div>
        <h2 id="cele-ja">よくできました！</h2>
        <p id="cele-vi">Bé Mây giỏi quá, hoàn thành Ngày ${day.day} rồi!</p>
        <button class="big-btn primary" id="btn-cele-home">🏠 Về trang chủ</button>
      </div>
    </div>
  `;
  audio.playSfx('correct');
  audio.playPraise().then(p => {
    if (p) {
      const ja = root.querySelector('#cele-ja');
      const vi = root.querySelector('#cele-vi');
      if (ja) ja.textContent = p.text;
      if (vi) vi.textContent = p.vi;
    }
  });
  root.querySelector('#btn-cele-home').onclick = () => {
    audio.playSfx('click');
    onHome();
  };
}

export async function runLesson({ root, day, items, allKana, strokes, scheduleLen, audio, storage, onHome }) {
  const ok1 = await runLearn({ root, kanaList: items, audio, onBack: onHome });
  if (!ok1) return;

  const ok2 = await runListen({ root, targets: items, allKana, audio, storage, onBack: onHome });
  if (!ok2) return;

  const playFn = day.play_game === 'match' ? runMatch : runBubble;
  const ok3 = await playFn({ root, targets: items, allKana, audio, storage, onBack: onHome });
  if (!ok3) return;

  const ok4 = await runWrite({ root, kanaList: items, strokes, audio, storage, onBack: onHome });
  if (!ok4) return;

  storage.markDayDone(day.day, scheduleLen);
  showCelebrate({ root, day, audio, onHome });
}
