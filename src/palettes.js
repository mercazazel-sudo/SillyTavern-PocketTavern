/**
 * Темы («Классика», «Техно»), их палитры и конструктор своих. Всё в localStorage этого устройства.
 * Цвета ставятся переменными прямо на body, поэтому встроенные и свои работают одинаково.
 */
import { report } from './st.js';
import { esc } from './ui.js';

export const THEMES = { classic: 'Классика', tech: 'Техно' };
const THEME_KEY = 'mt_theme';
export const currentTheme = () => (THEMES[localStorage.getItem(THEME_KEY)] ? localStorage.getItem(THEME_KEY) : 'classic');
// у классики ключи без приставки: так прежний выбор не потеряется
const KEY = () => (currentTheme() === 'tech' ? 'mt_palette_tech' : 'mt_palette');
const CUSTOM_KEY = () => (currentTheme() === 'tech' ? 'mt_palettes_tech' : 'mt_palettes');
// bg фон, panel карточки, text буквы, dim приглушённые, accent акцент, line рамки, me твои сообщения, on буквы на акценте
const CLASSIC = {
  tavern:    { name: 'Таверна',   bg: '#1d1612', panel: '#2a201a', text: '#eadfc8', dim: '#a8967a', accent: '#c9a050', line: '#5a4630', me: '#3a2a1c', on: '#1d1612' },
  parchment: { name: 'Пергамент', bg: '#e9dcbd', panel: '#f3e9d0', text: '#33261a', dim: '#6e5a41', accent: '#8a2f22', line: '#b59d70', me: '#e0cca0', on: '#f3e9d0' },
  underdark: { name: 'Подземье',  bg: '#14111f', panel: '#1e1930', text: '#ddd8ee', dim: '#948cb4', accent: '#9d7fe0', line: '#3d3462', me: '#2a2145', on: '#14111f' },
  feywild:   { name: 'Фейвайлд',  bg: '#0f2528', panel: '#17363a', text: '#e8f7f0', dim: '#8fbab2', accent: '#ff7ac2', line: '#2f6b69', me: '#3a2448', on: '#2a0a1c' },
  dragon:    { name: 'Дракон',    bg: '#230b0d', panel: '#361215', text: '#fbe9dc', dim: '#c1948a', accent: '#ff9f2e', line: '#80302a', me: '#511a14', on: '#2a0d02' },
  frost:     { name: 'Иней',      bg: '#dcebf5', panel: '#f1f8fd', text: '#14283f', dim: '#4d6682', accent: '#1f5fb8', line: '#9dbbd6', me: '#cbdff3', on: '#f4f9ff' },
};
const TECH = {
  neon:   { name: 'Неон',     bg: '#0a0c14', panel: '#121624', text: '#dfe9ff', dim: '#8492b4', accent: '#29e0e8', line: '#29406a', me: '#2a1433', on: '#0a0c14' },
  signal: { name: 'Сигнал',   bg: '#0e0e0e', panel: '#191919', text: '#f2f0e6', dim: '#97968c', accent: '#f5e022', line: '#4a461c', me: '#2a2810', on: '#0e0e0e' },
  alarm:  { name: 'Тревога',  bg: '#10080a', panel: '#1d0e12', text: '#f6e3e4', dim: '#a98488', accent: '#ff4d5e', line: '#5c222b', me: '#33131a', on: '#10080a' },
  matrix: { name: 'Матрица',  bg: '#050b07', panel: '#0c160f', text: '#d7ffe0', dim: '#76a884', accent: '#39ff7a', line: '#1f5233', me: '#0f2a1a', on: '#041007' },
  synth:  { name: 'Синтвейв', bg: '#14081f', panel: '#221036', text: '#f6e7ff', dim: '#a98cc2', accent: '#ff4fd8', line: '#5a2b80', me: '#34154d', on: '#1c0517' },
  chrome: { name: 'Хром',     bg: '#dfe3e8', panel: '#f4f6f8', text: '#131a22', dim: '#56616d', accent: '#0b6bd3', line: '#9aa6b4', me: '#ccd6e2', on: '#f4f9ff' },
};
const built = () => (currentTheme() === 'tech' ? TECH : CLASSIC);
const fallback = () => Object.keys(built())[0];
// что настраивается в конструкторе; остальные два цвета вычисляются
const PARTS = [['bg', 'Фон'], ['panel', 'Карточки'], ['text', 'Буквы'], ['accent', 'Акцент'], ['line', 'Рамки'], ['me', 'Твои сообщения']];
const HEX = /^#[0-9a-f]{6}$/i;

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, part) => `#${rgb(a).map((v, i) => Math.round(v * part + rgb(b)[i] * (1 - part)).toString(16).padStart(2, '0')).join('')}`;
const light = hex => { const [r, g, b] = rgb(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55; };
const complete = colors => ({ ...colors, dim: mix(colors.text, colors.panel, 0.68), on: light(colors.accent) ? '#1a1410' : '#fbf6ee' });

let broken = false;   // повреждённую запись не перезаписываем, чтобы не потерять остальное
function custom() {
  try {
    broken = false;
    const list = JSON.parse(localStorage.getItem(CUSTOM_KEY()) ?? '[]');
    return list.filter(p => p?.id && PARTS.every(([key]) => HEX.test(p[key])));
  } catch (error) { report('свои палитры', error); broken = true; return []; }
}
const find = id => built()[id] ?? custom().find(p => p.id === id);
const currentId = () => (find(localStorage.getItem(KEY())) ? localStorage.getItem(KEY()) : fallback());
export const currentName = () => find(currentId()).name;

let draft = null;   // палитра в конструкторе; null — показываем квадраты

function paint(colors) {
  const full = custom().some(p => p.id === colors.id) || colors === draft ? complete(colors) : colors;
  for (const key of ['bg', 'panel', 'text', 'dim', 'accent', 'line', 'me', 'on']) document.body.style.setProperty(`--mt-${key}`, full[key]);
}
export function applyPalette() {
  document.body.classList.toggle('mt-theme-tech', currentTheme() === 'tech');
  paint(find(currentId()));
}
export function setTheme(theme) {
  if (!THEMES[theme]) return;
  leaveConstructor();
  localStorage.setItem(THEME_KEY, theme);
  applyPalette();
}
export function clearPalette() {
  document.body.classList.remove('mt-theme-tech');
  for (const key of ['bg', 'panel', 'text', 'dim', 'accent', 'line', 'me', 'on']) document.body.style.removeProperty(`--mt-${key}`);
}
export const inConstructor = () => !!draft;
/** Закрыли лист, не сохранив: возвращаем выбранную палитру. */
export function leaveConstructor() { if (draft) { draft = null; applyPalette(); } }

const store = list => {
  if (broken) throw new Error('сохранённые палитры повреждены, новые не записываю.');
  try { localStorage.setItem(CUSTOM_KEY(), JSON.stringify(list)); }
  catch (error) { report('сохранить палитру', error); throw error; }
};

const square = ([id, palette]) => {
  const p = built()[id] ? palette : complete(palette);
  return `<button type="button" class="mt-swatch" data-pal="${esc(id)}" aria-pressed="${id === currentId()}">
    <span style="background:${p.bg};border-color:${p.line}"><i style="background:${p.panel};border-color:${p.line};color:${p.text}">Аа</i><b style="background:${p.accent}"></b><u style="background:${p.me}"></u></span>
    <em>${esc(p.name)}</em></button>`;
};

export function paletteHtml() {
  if (draft) {
    return `<label class="mt-field"><span>Название</span><input type="text" class="text_pole" data-palfield="name" maxlength="24" value="${esc(draft.name)}"></label>
      <div class="mt-colors">${PARTS.map(([key, label]) => `<label><input type="color" data-palfield="${key}" value="${draft[key]}"><span>${label}</span></label>`).join('')}</div>
      <div class="mt-modes mt-two"><button type="button" data-palact="cancel">Отмена</button><button type="button" class="mt-primary" data-palact="save">Сохранить</button></div>`;
  }
  const own = custom();
  const mine = own.some(p => p.id === currentId());
  return `<div class="mt-pal-head"><b>Палитра</b><button type="button" class="mt-pal-add" data-palact="new" aria-label="Своя палитра"><i class="fa-solid fa-plus" aria-hidden="true"></i></button></div>
    <div class="mt-swatches">${[...Object.entries(built()), ...own.map(p => [p.id, p])].map(square).join('')}</div>
    ${mine ? '<div class="mt-modes mt-two"><button type="button" data-palact="edit">Изменить</button><button type="button" data-palact="remove">Удалить</button></div>' : ''}`;
}

/** Два квадрата выбора темы. */
export function themeHtml() {
  const look = { classic: { bg: '#1d1612', panel: '#2a201a', text: '#eadfc8', accent: '#c9a050', line: '#5a4630', me: '#3a2a1c' },
    tech: { bg: '#0a0c14', panel: '#121624', text: '#dfe9ff', accent: '#29e0e8', line: '#29406a', me: '#2a1433' } };
  return `<div class="mt-swatches mt-themes">${Object.entries(THEMES).map(([id, name]) => {
    const p = look[id];
    return `<button type="button" class="mt-swatch mt-look-${id}" data-theme="${id}" aria-pressed="${id === currentTheme()}">
      <span style="background:${p.bg};border-color:${p.line}"><i style="background:${p.panel};border-color:${p.line};color:${p.text}">Аа</i><b style="background:${p.accent}"></b><u style="background:${p.me}"></u></span>
      <em>${name}</em></button>`;
  }).join('')}</div>`;
}

export const currentOwnName = () => custom().find(p => p.id === currentId())?.name ?? '';

/** Нажатие в листе палитры. Возвращает true, если лист нужно перерисовать. */
export function paletteClick({ pal, palact }) {
  if (pal) {
    if (!find(pal)) return false;
    localStorage.setItem(KEY(), pal);
    applyPalette();
  } else if (palact === 'new') {
    const base = find(currentId());
    draft = { id: `own-${Date.now()}`, name: 'Моя палитра', ...Object.fromEntries(PARTS.map(([key]) => [key, base[key]])) };
  } else if (palact === 'edit') {
    draft = { ...custom().find(p => p.id === currentId()) };
  } else if (palact === 'cancel') {
    leaveConstructor();
  } else if (palact === 'save') {
    const saved = { ...draft, name: draft.name.trim() || 'Моя палитра' };
    store([...custom().filter(p => p.id !== saved.id), saved]);
    localStorage.setItem(KEY(), saved.id);
    draft = null;
    applyPalette();
  } else if (palact === 'remove') {
    store(custom().filter(p => p.id !== currentId()));
    localStorage.removeItem(KEY());
    applyPalette();
  } else return false;
  return true;
}

/** Цвет меняется на ходу, чтобы было видно, что получается. */
export function paletteInput(target) {
  const key = target.dataset.palfield;
  if (!draft || !key) return;
  draft[key] = target.value;
  if (key !== 'name') paint(draft);
}
