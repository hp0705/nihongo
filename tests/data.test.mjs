/**
 * tests/data.test.mjs
 * Kiểm tra loadAll(), taughtKanaIds(), readableWords() và dữ liệu 3 tuyến với dữ liệu thực tế.
 */

import assert from 'node:assert';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAll } from '../js/core/data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

async function mockFetch(url) {
  const cleanUrl = url.split('?')[0];
  const relativePath = cleanUrl.replace(/^\.\//, '');
  const filePath = path.resolve(rootDir, relativePath);
  const content = await fs.readFile(filePath, 'utf-8');
  return {
    ok: true,
    status: 200,
    async json() {
      return JSON.parse(content);
    }
  };
}

async function run() {
  console.log('--- Kiểm tra data.js ---');
  const data = await loadAll('./data', mockFetch);

  assert.strictEqual(typeof data.kanaById, 'object', 'kanaById phải là object');
  assert.strictEqual(typeof data.wordById, 'object', 'wordById phải là object');
  assert.strictEqual(Array.isArray(data.lessonsOrdered), true, 'lessonsOrdered phải là array');

  // Kiểm tra số lượng 3 tuyến & dữ liệu nét
  assert.strictEqual(data.hiraganaList.length, 71, 'Phải có 71 chữ Hiragana');
  assert.strictEqual(data.katakanaList.length, 71, 'Phải có 71 chữ Katakana');
  assert.strictEqual(data.kanjiList.length, 80, 'Phải có 80 chữ Kanji Lớp 1');
  assert.strictEqual(data.lessonsOrdered.length, 60, 'Phải có 60 bài học chia 3 tuyến');
  assert.strictEqual(Object.keys(data.strokesByChar).length, 222, 'Phải có dữ liệu nét cho đủ 222 ký tự');

  // Mọi bài học phải có trò tập viết 'write'
  for (const lesson of data.lessonsOrdered) {
    assert.strictEqual(lesson.games.includes('write'), true, `Bài ${lesson.id} phải có mục tập viết 'write'`);
  }

  // Kiểm tra taughtKanaIds theo tuyến
  assert.deepStrictEqual(data.taughtKanaIds(1, 'hiragana'), ['h_a', 'h_i', 'h_u', 'h_e', 'h_o']);
  assert.strictEqual(data.taughtKanaIds(2, 'hiragana').length, 10);
  assert.strictEqual(data.taughtKanaIds(3, 'hiragana').length, 10);
  assert.strictEqual(data.taughtKanaIds(4, 'hiragana').length, 15);
  assert.strictEqual(data.taughtKanaIds(5, 'hiragana').length, 20);
  assert.strictEqual(data.taughtKanaIds(20, 'hiragana').length, 71);
  assert.strictEqual(data.taughtKanaIds(120, 'katakana').length, 71);
  assert.strictEqual(data.taughtKanaIds(220, 'kanji').length, 80);

  // Kiểm tra readableWords các mốc L1..L4 của tuyến hiragana
  assert.strictEqual(data.readableWords(1, 'hiragana').length, 5);
  assert.strictEqual(data.readableWords(2, 'hiragana').length, 13);
  assert.strictEqual(data.readableWords(3, 'hiragana').length, 13);
  assert.strictEqual(data.readableWords(4, 'hiragana').length, 29);
  assert.strictEqual(data.readableWords(5, 'hiragana').length, 43);
  assert.strictEqual(data.readableWords(20, 'hiragana').length, 123);
  assert.strictEqual(data.readableWords(120, 'katakana').length, 95);

  console.log('✅ tests/data.test.mjs: ĐẠT TOÀN BỘ TIÊU CHÍ');
}

run().catch((err) => {
  console.error('❌ tests/data.test.mjs thất bại:', err);
  process.exit(1);
});
