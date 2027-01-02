const CACHE = 'may-hiragana-v3.2.0';
const CORE = [
  './',
  './index.html',
  './css/app.css',
  './js/app.js',
  './js/storage.js',
  './js/data_extra.js',
  './js/audio.js',
  './js/lesson.js',
  './js/screens/tabs.js',
  './js/screens/home.js',
  './js/screens/learn.js',
  './js/screens/step2.js',
  './js/screens/katakana.js',
  './js/screens/kanji.js',
  './js/games/listen.js',
  './js/games/bubble.js',
  './js/games/match.js',
  './js/games/memory.js',
  './js/games/karuta.js',
  './js/games/quiz_art.js',
  './js/games/vocab_quiz.js',
  './js/games/word_builder.js',
  './js/writing/score.js',
  './js/writing/guides.js',
  './js/writing/write.js',
  './data/kana.json',
  './data/schedule.json',
  './data/strokes.json',
  './data/praise.json'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok && e.request.method === 'GET') {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
