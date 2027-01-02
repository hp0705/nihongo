/**
 * js/screens/tabs.js — Thanh 4 tab dùng chung: Hiragana, Từ vựng, Katakana, Kanji.
 */

export const TABS = [
  { id: 'hiragana', label: '🌸 Hiragana' },
  { id: 'vocab', label: '📚 Từ vựng' },
  { id: 'katakana', label: '🚀 Katakana' },
  { id: 'kanji', label: '🏯 Kanji' }
];

export function renderTabsHtml(activeId) {
  return `
    <div class="step-tabs" role="tablist">
      ${TABS.map(t => `
        <button class="step-tab ${t.id === activeId ? 'active' : ''}" data-tab="${t.id}" role="tab" aria-selected="${t.id === activeId}">
          ${t.label}
        </button>
      `).join('')}
    </div>
  `;
}

export function bindTabs(root, activeId, audio, onSwitchTab) {
  root.querySelectorAll('.step-tab').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.tab;
      if (!id || id === activeId) return;
      audio.unlock();
      audio.playSfx('click');
      onSwitchTab(id);
    };
  });
}
