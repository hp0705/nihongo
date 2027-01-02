/**
 * js/app.js — Khởi động app Hiragana cho bé Mây (Bước 1: 46 Hiragana + 6 game ôn, Bước 2: Từ vựng & Mở rộng).
 */

import { Storage } from './storage.js';
import { AudioPlayer } from './audio.js';
import { renderHome } from './screens/home.js';
import { renderStep2 } from './screens/step2.js';
import { renderKatakana } from './screens/katakana.js';
import { renderKanji } from './screens/kanji.js';
import { runLesson, GAMES_MAP } from './lesson.js';
import { runWrite } from './writing/write.js';

async function loadJson(path) {
  const res = await fetch(`${path}?v=${Date.now()}`);
  if (!res.ok) throw new Error(`Lỗi tải ${path}: HTTP ${res.status}`);
  return res.json();
}

async function init() {
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('dragstart', (e) => e.preventDefault());
  document.addEventListener('selectstart', (e) => e.preventDefault());

  const root = document.getElementById('app');
  const storage = new Storage();

  const applyBg = () => {
    const img = storage.getBgImage();
    document.body.style.backgroundImage = img ? `url("${img}")` : '';
    document.body.classList.toggle('has-custom-bg', !!img);
  };
  applyBg();

  try {
    const [kanaData, scheduleData, strokesData, praiseData] = await Promise.all([
      loadJson('data/kana.json'),
      loadJson('data/schedule.json'),
      loadJson('data/strokes.json'),
      loadJson('data/praise.json')
    ]);

    const allKana = kanaData.kana;
    const kanaById = Object.fromEntries(allKana.map(k => [k.id, k]));
    const schedule = scheduleData.days;
    const strokes = strokesData.strokes;
    const audio = new AudioPlayer(praiseData);

    const getDayItems = (day) => {
      if (day.type === 'learn') {
        return day.kana_ids.map(id => kanaById[id]).filter(Boolean);
      }
      const ids = [];
      for (const prevDayNum of (day.review_of || [])) {
        const pd = schedule.find(d => d.day === prevDayNum);
        for (const kid of (pd?.kana_ids || [])) if (!ids.includes(kid)) ids.push(kid);
      }
      return ids.map(id => kanaById[id]).filter(Boolean)
        .sort((a, b) => storage.getWrongRate(b.id) - storage.getWrongRate(a.id));
    };

    const getGroupItems = (day) => {
      if (day.type === 'review') return getDayItems(day);
      const rev = schedule.find(d => d.type === 'review' && (d.review_of || []).includes(day.day));
      return rev ? getDayItems(rev) : getDayItems(day);
    };

    const switchTab = (tabId) => {
      audio.stop();
      if (tabId === 'vocab') {
        renderStep2({ root, allKana, audio, onSwitchTab: switchTab });
      } else if (tabId === 'katakana') {
        renderKatakana({ root, audio, storage, onSwitchTab: switchTab });
      } else if (tabId === 'kanji') {
        renderKanji({ root, audio, storage, onSwitchTab: switchTab });
      } else {
        goHome();
      }
    };

    const goHome = () => {
      audio.stop();
      renderHome({
        root, schedule, kanaById, getDayItems, getGroupItems, storage, audio,
        onStartDay: (day) => runLesson({
          root, day, items: getDayItems(day), allKana, strokes,
          scheduleLen: schedule.length, audio, storage, onHome: goHome
        }),
        onOpenWrite: (items) => runWrite({
          root, kanaList: items, strokes, audio, storage,
          onDone: goHome, onBack: goHome
        }),
        onPlayGame: async (gameId, items) => {
          const fn = GAMES_MAP[gameId];
          if (!fn) return;
          const ok = await fn({ root, targets: items, allKana, audio, storage, onBack: goHome });
          if (ok) { audio.playPraise(); goHome(); }
        },
        onSwitchTab: switchTab,
        onBgChange: applyBg
      });
    };

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      const hadController = !!navigator.serviceWorker.controller;
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadController && !reloaded) { reloaded = true; window.location.reload(); }
      });
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    goHome();
  } catch (err) {
    root.innerHTML = `<div class="screen"><div class="card"><h2>Chưa tải được dữ liệu</h2><p>${err.message}</p></div></div>`;
  }
}

window.addEventListener('DOMContentLoaded', init);
