/**
 * js/lesson.js — Điều phối buổi học:
 * - Ngày học mới: Học chữ -> Nghe chọn -> Bong bóng/Ghép hình -> Tập viết -> Khen.
 * - Ngày ôn tập (sau khi học hết nhóm 4-5 chữ): Học lướt -> 3 game ôn liên tiếp -> Tập viết -> Khen.
 */

import { runLearn } from './screens/learn.js';
import { runListen } from './games/listen.js';
import { runBubble } from './games/bubble.js';
import { runMatch } from './games/match.js';
import { runMemory } from './games/memory.js';
import { runKaruta } from './games/karuta.js';
import { runQuizArt } from './games/quiz_art.js';
import { runWrite } from './writing/write.js';

export const GAMES_MAP = {
  listen: runListen,
  bubble: runBubble,
  match: runMatch,
  memory: runMemory,
  karuta: runKaruta,
  quiz_art: runQuizArt
};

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
  const okLearn = await runLearn({ root, kanaList: items, audio, onBack: onHome });
  if (!okLearn) return;

  let gameOrder;
  if (day.type === 'review') {
    const second = day.day % 6 === 0 ? 'quiz_art' : 'memory';
    const third = day.day % 6 === 0 ? 'karuta' : (day.play_game === 'match' ? 'match' : 'bubble');
    gameOrder = ['listen', second, third];
  } else {
    gameOrder = ['listen', day.play_game === 'match' ? 'match' : 'bubble'];
  }

  for (const gid of gameOrder) {
    const fn = GAMES_MAP[gid];
    const ok = await fn({ root, targets: items, allKana, audio, storage, onBack: onHome });
    if (!ok) return;
  }

  const okWrite = await runWrite({ root, kanaList: items, strokes, audio, storage, onBack: onHome });
  if (!okWrite) return;

  storage.markDayDone(day.day, scheduleLen);
  showCelebrate({ root, day, audio, onHome });
}
