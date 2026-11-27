/**
 * Фон: по палитре, свой цвет или своя картинка с устройства.
 * Всё хранится в localStorage этого устройства, настройки Таверны не трогаются.
 */
import { report, tavernBackgrounds, thumb } from './st.js';

const KEY = 'mt_bg';
const IMAGE_KEY = 'mt_bg_image';
const MAX_SIDE = 1600;   // картинку уменьшаем: localStorage мал
// file: имя картинки из галереи Таверны; пусто — картинка с устройства
const DEFAULTS = { mode: 'theme', color: '#241b30', file: '', scale: 100, x: 50, y: 50, dim: 40 };
const esc = text => String(text).replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
const MODES = { theme: 'Как в палитре', color: 'Свой цвет', image: 'Своя картинка' };
const SLIDERS = [['scale', 'Масштаб', 100, 300], ['x', 'Влево и вправо', 0, 100], ['y', 'Вверх и вниз', 0, 100], ['dim', 'Затемнение', 0, 90]];

function read() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; }
  catch (error) { report('настройки фона', error); return { ...DEFAULTS }; }
}

/** Уменьшает выбранный файл до JPEG-строки, пригодной для localStorage. */
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.82);
}

export function startBackground(doc) {
  const wall = doc.createElement('div');
  wall.id = 'mt-wall';
  wall.innerHTML = '<i></i><b></b>';
  doc.body.prepend(wall);
  const [picture, veil] = wall.children;
  const settings = read();
  const stored = () => localStorage.getItem(IMAGE_KEY) ?? '';
  const image = () => (settings.file ? `/backgrounds/${encodeURIComponent(settings.file)}` : stored());
  let gallery = null;   // имена картинок Таверны; null — ещё не читали
  let galleryError = '';

  const resetFrame = () => Object.assign(settings, { scale: 100, x: 50, y: 50 });

  const galleryHtml = () => {
    if (galleryError) return `<p class="mt-note">${galleryError}</p>`;
    if (gallery === null) return '<p class="mt-note">Загружаю фоны Таверны</p>';
    if (!gallery.length) return '<p class="mt-note">В галерее Таверны пока нет картинок.</p>';
    return `<div class="mt-gallery" role="group" aria-label="Фоны Таверны">${gallery.map(file =>
      `<button type="button" data-bgfile="${esc(file)}" aria-pressed="${settings.file === file}" aria-label="${esc(file)}"><img src="${esc(thumb('bg', file))}" alt="" loading="lazy"></button>`).join('')}</div>`;
  };

  const apply = () => {
    const src = settings.mode === 'image' ? image() : '';
    wall.style.backgroundColor = settings.mode === 'color' ? settings.color : '';
    picture.style.backgroundImage = src ? `url("${src}")` : '';
    picture.style.backgroundPosition = `${settings.x}% ${settings.y}%`;
    picture.style.transformOrigin = `${settings.x}% ${settings.y}%`;
    picture.style.transform = `scale(${settings.scale / 100})`;
    veil.style.opacity = src ? String(settings.dim / 100) : '0';
  };

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); }
    catch (error) { report('сохранить фон', error); }
  };

  apply();

  return {
    /** Разметка листа «Фон»; обработчики вешает оболочка. */
    html() {
      const modes = Object.entries(MODES).map(([key, label]) =>
        `<button type="button" data-bgmode="${key}" aria-pressed="${settings.mode === key}">${label}</button>`).join('');
      let extra = '';
      if (settings.mode === 'color') {
        extra = `<label class="mt-field"><span>Цвет</span><input type="color" data-bg="color" value="${settings.color}"></label>`;
      } else if (settings.mode === 'image') {
        const sliders = image() ? SLIDERS.map(([key, label, min, max]) =>
          `<label class="mt-field"><span>${label}</span><input type="range" data-bg="${key}" min="${min}" max="${max}" value="${settings[key]}"></label>`).join('') : '';
        extra = `${galleryHtml()}<label class="mt-file">Картинка с устройства<input type="file" data-bg="file" accept="image/*"></label>${sliders}
          ${image() ? '<button type="button" class="mt-plain" data-act="bg-remove">Убрать картинку</button>' : ''}`;
      }
      return `<div class="mt-modes" role="group" aria-label="Вид фона">${modes}</div>${extra}`;
    },
    setMode(mode) { if (MODES[mode]) { settings.mode = mode; save(); apply(); } },
    set(key, value) {
      settings[key] = key === 'color' ? value : Number(value);
      save();
      apply();
    },
    /** Бросает ошибку, если файл не картинка или не помещается в память браузера. */
    async setImage(file) {
      localStorage.setItem(IMAGE_KEY, await shrink(file));
      settings.file = '';
      resetFrame();
      save();
      apply();
    },
    /** Читает галерею Таверны; возвращает после обновления списка. */
    async loadGallery() {
      try { gallery = await tavernBackgrounds(); galleryError = ''; }
      catch (error) { galleryError = 'Не удалось загрузить фоны Таверны.'; report('фоны Таверны', error); }
    },
    /** Картинка из галереи: выбор хранится на устройстве, фон на ПК не меняется. */
    pick(file) {
      settings.file = file;
      resetFrame();
      save();
      apply();
    },
    removeImage() {
      if (settings.file) settings.file = '';
      localStorage.removeItem(IMAGE_KEY);
      save();
      apply();
    },
    stop() { wall.remove(); },
  };
}
