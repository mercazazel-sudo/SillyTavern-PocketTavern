/**
 * «Убрать блюр с аватарок» (по образцу Колизея): Таверна показывает маленькие копии `/thumbnail`, на крупных портретах
 * они размыты. Пока галочка стоит, адреса в <img> заменяются на оригиналы; при выключении всё возвращается.
 * Выбор хранится на устройстве, файлы и настройки Таверны не меняются.
 */
import { report } from './st.js';

const KEY = 'mt_sharp';
const ATTR = 'data-mt-sharp';
const FOLDERS = { avatar: 'characters', persona: 'User Avatars' };

function original(src) {
  if (!src?.includes('/thumbnail') && !src?.startsWith('thumbnail')) return '';
  const url = new URL(src, location.origin);
  const folder = FOLDERS[url.searchParams.get('type')];
  const file = url.searchParams.get('file');
  if (!folder || !file) return '';
  const fresh = url.searchParams.get('t');   // метка обновления после смены картинки
  // параметр file обязательно последний: по нему Таверна узнаёт персонажа при увеличении аватара и в тегах
  const stamp = fresh ? `t=${encodeURIComponent(fresh)}&` : '';
  return `/${encodeURIComponent(folder)}/${encodeURIComponent(file)}?${stamp}file=${encodeURIComponent(file)}`;
}

export function startSharp(doc) {
  let observer = null;

  const sharpen = img => {
    try {
      const src = img.getAttribute('src');
      const next = original(src);
      if (!next) return;
      img.setAttribute(ATTR, src);
      img.setAttribute('src', next);
    } catch (error) { report('чёткие аватарки', error); }
  };
  const walk = node => {
    if (node.nodeType !== 1) return;
    if (node.tagName === 'IMG') sharpen(node);
    node.querySelectorAll('img').forEach(sharpen);
  };

  const enable = () => {
    if (observer) return;
    // только там, где аватарки на виду: скрытые родные списки не тянем в оригиналах
    const places = ['chat', 'mt-top', 'mt-page', 'mt-sheet'].map(id => doc.getElementById(id)).filter(Boolean);
    places.forEach(walk);
    observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'childList') record.addedNodes.forEach(walk);
        else if (record.target.tagName === 'IMG') sharpen(record.target);
      }
    });
    for (const place of places) observer.observe(place, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  };
  const disable = () => {
    observer?.disconnect();
    observer = null;
    for (const img of doc.querySelectorAll(`[${ATTR}]`)) {
      // возвращаем копию, только если Таверна с тех пор не поставила другую картинку
      if (img.getAttribute('src') === original(img.getAttribute(ATTR))) img.setAttribute('src', img.getAttribute(ATTR));
      img.removeAttribute(ATTR);
    }
  };

  const isOn = () => localStorage.getItem(KEY) === '1';
  if (isOn()) enable();

  return {
    isOn,
    toggle() {
      const next = !isOn();
      try { localStorage.setItem(KEY, next ? '1' : '0'); }
      catch (error) { report('сохранить галочку', error); }
      if (next) enable(); else disable();
    },
    stop: disable,
  };
}
