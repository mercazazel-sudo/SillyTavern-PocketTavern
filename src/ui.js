/** Общие куски разметки для оболочки и внутренних страниц. */
import * as st from './st.js';

const ICONS = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10', chat: 'M4 5h16v11H9l-5 4z',
  people: 'M4 5a2 2 0 0 1 2-2h14v14H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 0 2 2h14v-4M8 7h8',
  menu: 'M4 6h16M4 12h16M4 18h16', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14',
};
export const svg = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
export const esc = text => String(text ?? '').replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
export const ava = (type, id, name) => {
  const src = st.thumb(type, id);
  return `<span class="mt-ava" aria-hidden="true">${esc(String(name).slice(0, 1))}${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ''}</span>`;
};
export const options = (list, value) => list
  .map(([v, label]) => `<option value="${esc(v)}"${String(v) === String(value) ? ' selected' : ''}>${esc(label)}</option>`).join('');
export const toggle = (attrs, on, label) =>
  `<button type="button" class="mt-row" role="switch" aria-checked="${!!on}" ${attrs}><span>${esc(label)}</span><em class="mt-toggle" aria-hidden="true"></em></button>`;
export const confirmed = async text => (await st.ctx().Popup.show.confirm('Подтверди', esc(text))) === st.ctx().POPUP_RESULT.AFFIRMATIVE;
