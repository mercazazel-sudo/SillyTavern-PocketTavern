/** Мобильная оболочка: шапка, главная, персонажи, нижняя панель, листы меню. */
import * as st from './st.js';
import { startBackground } from './background.js';
import { startChatMenu } from './chatmenu.js';
import { ava, confirmed, esc, svg } from './ui.js';
import { personaPage } from './page-persona.js';
import { createLorebook, lorePage } from './page-lore.js';
import { extPage } from './page-ext.js';
import { chatsPage } from './page-chats.js';
import * as shelf from './folders.js';
import { cardPage } from './page-card.js';
import { linksPage } from './page-links.js';
import { newCharPage, newPersonaPage } from './page-new.js';
import * as pal from './palettes.js';
import { BIG_AVA_KEY, startSharp } from './sharp.js';
import { startBackButton } from './backbutton.js';
import { startSwipeDown } from './swipedown.js';
import { move as moveThumb, startThumbs } from './thumbs.js';
import { cover, coverAva } from './covers.js';


// родные ящики Таверны: id содержимого → заголовок в нашей шапке
const DRAWERS = {
  rm_api_block: 'Подключение',
  'left-nav-panel': 'Настройки ответа',
  AdvancedFormatting: 'Формат ответа',
  WorldInfo: 'Лорбуки',
  PersonaManagement: 'Персона',
  rm_extensions_block: 'Расширения',
  Backgrounds: 'Фон',
  'user-settings-block': 'Настройки пользователя',
  'right-nav-panel': 'Персонаж',
};
// вкладки «Библиотеки»: подпись и что создаёт «+»
const TABS = {
  chars: { label: 'Персонажи', add: 'Создать персонажа' },
  lore: { label: 'Лорбуки', add: 'Создать лорбук' },
  personas: { label: 'Персоны', add: 'Создать персону' },
};
// лорбуки и персоны живут в «Библиотеке», в меню их нет
const MAIN_SETTINGS = ['rm_api_block', 'left-nav-panel', 'AdvancedFormatting', 'user-settings-block'];
const NAV_KEY = 'mt_nav';   // где нижняя панель: bottom | top
const AVA_SIZES = [['small', 'Маленькие'], ['big', 'Крупные'], ['huge', 'Огромные']];   // аватарки у сообщений
const AVA_STORED = { small: '0', big: '1', huge: '2' };
const NAV_PLACES = [['bottom', 'Внизу'], ['top', 'Вверху']];
// куда ведёт «назад» из листа; остальные листы просто закрываются
const SHEET_BACK = { 'menu-main': 'menu', 'menu-look': 'menu', bg: 'menu', palette: 'menu-look', theme: 'menu-look', 'nav-place': 'menu-look', 'chat-ava': 'menu-look', chatmenu: 'menu-look' };
const MENU_TILES = [['menu-main', 'Основные настройки', 'fa-sliders'], ['extensions', 'Расширения', 'fa-cubes'], ['background', 'Фон', 'fa-image'], ['menu-look', 'Внешний вид', 'fa-palette']];

const button = (act, icon, label) => `<button type="button" class="mt-ico" data-act="${act}" aria-label="${label}">${svg(icon)}</button>`;
// в Таверне нет контурной звезды в значках: своя, залитая она или нет решают стили
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-linejoin="round" d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6-4.5-4.2 6.1-.8z"/></svg>';
const plain = text => String(text).replace(/<[^>]*>/g, ' ').replace(/[*_`~#>]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);

export function startShell(doc) {
  const body = doc.body;
  const $ = globalThis.jQuery;
  const off = [];
  const listen = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); off.push(() => target.removeEventListener(type, fn, opts)); };
  const make = (tag, id) => { const el = doc.createElement(tag); el.id = id; body.append(el); off.push(() => el.remove()); return el; };

  const top = make('header', 'mt-top');
  const page = make('main', 'mt-page');
  const nav = make('nav', 'mt-nav');
  const sheet = make('div', 'mt-sheet');
  const wallpaper = startBackground(doc);
  off.push(() => wallpaper.stop());
  const chatMenu = startChatMenu(doc, { lore: () => openSub('links', st.ctx().characters[st.ctx().characterId]?.avatar) });
  off.push(() => chatMenu.stop());
  const sharp = startSharp(doc);
  off.push(() => sharp.stop());
  const frames = startThumbs(doc, sharp.refresh);
  off.push(() => frames.stop());
  off.push(() => body.classList.remove('mt-deleting'));

  const state = { view: st.chatIsOpen() ? 'chat' : 'home', recent: null, recentError: '', activeId: '', query: '', filter: 'all', tab: 'chars', books: null, fresh: false, sheet: '', sub: null, charId: '', folder: '' };

  const fonts = doc.createElement('link');
  fonts.rel = 'stylesheet';
  fonts.href = 'https://fonts.googleapis.com/css2?family=Alegreya+SC:wght@500;700&family=Alegreya:ital,wght@0,400;0,700;1,400&family=Exo+2:ital,wght@0,400;0,600;1,400&family=Russo+One&family=Tiny5&display=swap';
  doc.head.append(fonts);
  off.push(() => fonts.remove());
  body.classList.add('mt-on');
  pal.applyPalette();
  const navTop = () => localStorage.getItem(NAV_KEY) === 'top';
  body.classList.toggle('mt-nav-top', navTop());
  const avaSize = () => Object.keys(AVA_STORED).find(size => AVA_STORED[size] === localStorage.getItem(BIG_AVA_KEY)) ?? 'small';
  const paintAva = () => { body.classList.toggle('mt-big-ava', avaSize() === 'big'); body.classList.toggle('mt-huge-ava', avaSize() === 'huge'); };
  paintAva();
  off.push(() => { body.classList.remove('mt-on', 'mt-nav-top', 'mt-big-ava', 'mt-huge-ava'); pal.clearPalette(); delete body.dataset.mtView; });

  if (body.classList.contains('col-on')) {
    globalThis.toastr?.warning?.('Включён Колизей: две темы мешают друг другу.', 'Pocket Tavern', { timeOut: 8000 });
  }

  const openDrawerId = () => Object.keys(DRAWERS).find(id => doc.getElementById(id)?.classList.contains('openDrawer'));
  const toggleDrawer = id => $(doc.getElementById(id)).closest('.drawer').children('.drawer-toggle').trigger('click');
  const closeDrawers = () => { const id = openDrawerId(); if (id) toggleDrawer(id); };
  // ящик, открытый из листа меню, по «назад» возвращает в этот лист
  let drawerFrom = null;   // { id, sheet }
  const showSheet = name => { state.sheet = name; renderSheet(); renderNav(); renderTop(); };
  const leaveDrawer = () => {
    const to = drawerFrom?.id === openDrawerId() ? drawerFrom.sheet : '';
    drawerFrom = null;
    closeDrawers();
    if (to) showSheet(to);
  };

  // ── шапка и нижняя панель ──
  const currentPersona = () => {
    const list = st.personas();
    return list.find(p => p.id === state.activeId) ?? list.find(p => p.active);
  };
  // чат может сам сменить персону (закрепление): перечитываем и обновляем кружок в шапке
  const syncPersona = () => st.attempt('прочитать персону', async () => {
    state.activeId = await st.activePersonaId();
    renderTop();
    if (state.view === 'home') page.innerHTML = homeHtml();
    else redrawPeople();
  });
  const renderTop = () => {
    const drawer = openDrawerId();
    const c = st.ctx();
    if (drawer) {
      top.innerHTML = `${button('close-drawer', 'back', 'Назад')}<h2>${DRAWERS[drawer]}</h2>`;
    } else if (state.view === 'sub') {
      top.innerHTML = `${button('sub-back', 'back', 'Назад')}<h2>${esc(state.sub.title())}</h2>`;
    } else if (state.view === 'chat') {
      const ch = c.characters[c.characterId];
      const name = c.groupId ? c.groups.find(g => g.id === c.groupId)?.name : ch?.name;
      const me = currentPersona();
      const mine = me ? `<button type="button" class="mt-ico mt-me" data-act="persona-sheet" aria-label="Твоя персона: ${esc(me.name)}">${ava('persona', me.id, me.name)}</button>` : '';
      top.innerHTML = `${button('leave-chat', 'back', 'Назад')}${ch ? ava('avatar', ch.avatar, ch.name) : ''}<h2>${esc(name ?? 'Чат')}</h2>${mine}${button('top-menu', 'menu', 'Меню')}`;
    } else if (state.view === 'people') {
      top.innerHTML = `<h2>${state.fresh ? 'С кем новый чат' : 'Библиотека'}</h2>${button('create', 'plus', TABS[state.tab].add)}`;
    } else {
      top.innerHTML = '<h2>Таверна</h2>';
    }
  };

  const renderNav = () => {
    const inMenu = (state.sheet && !['char', 'persona', 'folder'].includes(state.sheet)) || (state.view === 'sub' && state.sub.kind === 'ext');
    const current = inMenu ? 'menu' : state.view === 'sub' ? (['chats', 'links'].includes(state.sub.kind) ? 'chat' : 'people') : state.view;
    nav.innerHTML = [['home', 'Главная'], ['chat', 'Чат'], ['people', 'Библиотека'], ['menu', 'Меню']]
      .map(([key, label]) => `<button type="button" data-nav="${key}" aria-label="${label}"${key === current ? ' aria-current="page"' : ''}>${svg(key)}</button>`).join('');
  };

  // ── главная ──
  const card = chat => `<div class="mt-recent"><button type="button" class="mt-card" data-act="open-chat" data-avatar="${esc(chat.avatar)}" data-file="${esc(chat.file)}">
    ${ava('avatar', chat.avatar, chat.name)}<div><b>${esc(chat.name)}</b><small>${esc(plain(chat.last))}</small></div></button>
    <button type="button" class="mt-all" data-chats="${esc(chat.avatar)}" aria-label="Все чаты: ${esc(chat.name)}"><i class="fa-solid fa-comments" aria-hidden="true"></i><span>Чаты</span></button></div>`;

  const homeHtml = () => {
    const list = st.personas();
    const me = list.find(p => p.id === state.activeId) ?? list.find(p => p.active);
    const persona = list.length ? `<div class="mt-label">Твоя персона</div>
      <div class="mt-persona">
        <div class="mt-now">${me ? ava('persona', me.id, me.name) : ''}<div><b>${esc(me?.name ?? st.ctx().name1)}</b><small>${esc(me?.note ?? '')}</small></div>
          <button type="button" class="mt-ico" data-act="all-personas" aria-label="Все персоны">${svg('next')}</button></div>
        <div class="mt-switch" role="group" aria-label="Сменить персону">${list
          .map(p => `<button type="button" data-persona="${esc(p.id)}" aria-pressed="${p === me}">${ava('persona', p.id, p.name)}<span>${esc(p.name)}</span></button>`).join('')}</div>
      </div>` : '';

    let chats;
    if (state.recent === null) chats = '<p class="mt-empty">Загружаю чаты</p>';
    else if (state.recentError) chats = `<p class="mt-empty">${esc(state.recentError)}</p>`;
    else if (!state.recent.length) chats = '<p class="mt-empty">Чатов пока нет.</p>';
    else {
      const [first, ...rest] = state.recent;
      chats = `<div class="mt-label">Продолжить</div>${card(first)}${rest.length ? `<div class="mt-label">Недавние чаты</div>${rest.slice(0, 6).map(card).join('')}` : ''}`;
    }
    return `${persona}${chats}<button type="button" class="mt-cta" data-act="new-chat">Новый чат</button>`;
  };

  // ── библиотека: персонажи, лорбуки, персоны ──
  const letter = name => `<span class="mt-ava" aria-hidden="true">${esc(String(name).slice(0, 1))}</span>`;
  const tiles = () => {
    const c = st.ctx();
    const q = state.query.trim().toLowerCase();
    const match = name => String(name).toLowerCase().includes(q);
    const none = '<p class="mt-empty">Ничего не нашлось.</p>';

    if (state.tab === 'lore') {
      if (state.books === null) return '<p class="mt-empty">Загружаю лорбуки</p>';
      const tile = (book, note) => `<button type="button" class="mt-tile" data-book="${esc(book.name)}">${cover(book.name) ? coverAva(book.name, cover(book.name)) : letter(book.name)}<b>${esc(book.name)}</b>${note ? `<small>${esc(note)}</small>` : ''}</button>`;
      const note = (book, withFolder) => [book.active && 'включён', withFolder && shelf.folderOf(book.name)].filter(Boolean).join(' · ');
      // поиск и «Включённые» смотрят сквозь все папки
      if (q || state.filter === 'active') {
        return state.books.filter(book => match(book.name) && (state.filter !== 'active' || book.active))
          .map(book => tile(book, note(book, true))).join('') || none;
      }
      const inside = state.books.filter(book => shelf.folderOf(book.name) === state.folder);
      if (state.folder) return inside.map(book => tile(book, note(book))).join('') || '<p class="mt-empty">Папка пуста.</p>';
      const list = shelf.folders();
      const dirs = list.map(name => `<button type="button" class="mt-tile mt-folder" data-folder="${esc(name)}"><i class="fa-solid fa-folder" aria-hidden="true"></i><b>${esc(name)}</b><small>книг: ${state.books.filter(book => shelf.folderOf(book.name) === name).length}</small></button>`).join('');
      return (dirs + (list.length && inside.length ? '<div class="mt-label mt-wide">Без папки</div>' : '') + inside.map(book => tile(book, note(book))).join('')) || none;
    }
    if (state.tab === 'personas') {
      const list = st.personas();
      const me = list.find(p => p.id === state.activeId) ?? list.find(p => p.active);
      return list.filter(p => match(p.name))
        .map(p => `<button type="button" class="mt-tile" data-persona-page="${esc(p.id)}" aria-pressed="${p.id === me?.id}">${ava('persona', p.id, p.name)}<b>${esc(p.name)}</b>${p.id === me?.id ? '<small>выбрана</small>' : ''}</button>`)
        .join('') || none;
    }
    const found = c.characters.filter(ch => ch.name.toLowerCase().includes(q) && (state.filter !== 'fav' || st.isFavorite(ch)))
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'))
      .map(ch => {
        const fav = st.isFavorite(ch);
        // звёздочка — соседняя кнопка поверх угла: кнопку в кнопку не вложить
        return `<div class="mt-cell"><button type="button" class="mt-tile" data-char="${esc(ch.avatar)}">${ava('avatar', ch.avatar, ch.name)}<b>${esc(ch.name)}</b></button>
          <button type="button" class="mt-star" data-star="${esc(ch.avatar)}" aria-pressed="${fav}" aria-label="В избранном: ${esc(ch.name)}">${STAR}</button></div>`;
      });
    if (found.length) return found.join('');
    return state.filter === 'fav' && !q ? '<p class="mt-empty">В избранном пусто.</p>' : none;
  };

  const peopleHtml = () => {
    const tabs = state.fresh ? '' : `<div class="mt-tabs" role="tablist">${Object.entries(TABS)
      .map(([key, tab]) => `<button type="button" role="tab" data-tab="${key}" aria-selected="${state.tab === key}">${tab.label}</button>`).join('')}</div>`;
    const folderTools = !state.folder
      ? `<div class="mt-tools mt-lorebar"><label class="mt-tool">Импорт<input type="file" data-import accept=".json,.lorebook,.png"></label>
          <button type="button" class="mt-tool" data-activeonly aria-pressed="${state.filter === 'active'}">Включённые</button>
          <button type="button" class="mt-tool" data-act="folder-new" aria-label="Новая папка"><i class="fa-solid fa-folder" aria-hidden="true"></i>+</button></div>`
      : `<div class="mt-crumb"><button type="button" class="mt-tool" data-act="folder-close">${svg('back')}Все лорбуки</button><b>${esc(state.folder)}</b></div>
         <div class="mt-tools"><button type="button" class="mt-tool" data-act="folder-books">Добавить книги</button>
          <label class="mt-tool">Импорт<input type="file" data-import accept=".json,.lorebook,.png"></label>
          <button type="button" class="mt-tool" data-act="folder-rename">Переименовать</button>
          <button type="button" class="mt-tool" data-act="folder-remove">Удалить папку</button></div>`;
    // при выборе для нового чата импорта нет, остаётся одно «Избранное»
    const charTools = state.tab === 'chars'
      ? `<div class="mt-tools">${state.fresh ? '' : '<label class="mt-tool">Импорт персонажей<input type="file" multiple data-import-char accept=".png,.json,.yaml,.yml,.charx,.byaf"></label>'}
          <button type="button" class="mt-tool" data-favonly aria-pressed="${state.filter === 'fav'}">${STAR}Избранные</button></div>` : '';
    return `${tabs}${state.tab === 'lore' ? folderTools : charTools}<input type="search" class="mt-search text_pole" aria-label="Поиск" placeholder="Поиск по имени" value="${esc(state.query)}">
      <div class="mt-grid">${tiles()}</div>`;
  };

  // перерисовка библиотеки с сохранением прокрутки
  const redrawPeople = () => {
    if (state.view !== 'people') return;
    const at = page.scrollTop;
    page.innerHTML = peopleHtml();
    page.scrollTop = at;
  };
  const loadLibrary = () => st.attempt('прочитать библиотеку', async () => {
    state.activeId = await st.activePersonaId();
    state.books = await st.lorebooks();
    redrawPeople();
  });

  // ── листы снизу ──
  const row = (attrs, title, note = '') => `<button type="button" class="mt-row" ${attrs}><span>${title}</span><small>${esc(note)}</small>${svg('next')}</button>`;
  const subHead = (title, back = 'menu') => `<div class="mt-sub-head"><button type="button" class="mt-back" data-act="${back}" aria-label="Назад">${svg('back')}</button><b>${title}</b></div>`;
  // лист «Фон» перерисовывается после выбора: прокрутку листа и галереи сохраняем
  const redrawBackground = () => {
    if (state.sheet !== 'bg') return;
    const places = ['.mt-panel', '.mt-gallery'].map(sel => [sel, sheet.querySelector(sel)?.scrollTop ?? 0]);
    renderSheet();
    for (const [sel, top_] of places) { const el = sheet.querySelector(sel); if (el) el.scrollTop = top_; }
  };
  // выбор одного из двух тумблерами: включён всегда ровно один
  const choice = (title, list, attr, current) => subHead(title, 'menu-look') + list.map(([key, label]) =>
    `<button type="button" class="mt-row" role="switch" aria-checked="${key === current}" ${attr}="${key}"><span>${label}</span><em class="mt-toggle" aria-hidden="true"></em></button>`).join('');
  const renderSheet = () => {
    if (state.sheet !== 'palette') pal.leaveConstructor();
    sheet.hidden = !state.sheet;
    sheet.dataset.kind = state.sheet === 'palette' && pal.inConstructor() ? 'constructor' : state.sheet;
    if (!state.sheet) { sheet.innerHTML = ''; return; }
    let rows;
    if (state.sheet === 'palette') rows = pal.paletteHtml();
    else if (state.sheet === 'bg') rows = wallpaper.html();
    else if (state.sheet === 'chatmenu') rows = chatMenu.html();
    else if (state.sheet === 'char') {
      const ch = st.ctx().characters.find(c => c.avatar === state.charId);
      rows = ch ? `<div class="mt-sheet-head">${ava('avatar', ch.avatar, ch.name)}<b>${esc(ch.name)}</b></div>`
        + row('data-charact="chat"', 'Открыть чат') + row(`data-chats="${esc(ch.avatar)}"`, 'Все чаты') + row('data-charact="new"', 'Новый чат') + row(`data-card="${esc(ch.avatar)}"`, 'Редактировать карточку') + row(`data-links="${esc(ch.avatar)}"`, 'Лорбуки') : '';
    }
    else if (state.sheet === 'folder') {
      rows = `<div class="mt-label">В папку «${esc(state.folder)}»</div>` + (state.books ?? []).map(book => {
        const at = shelf.folderOf(book.name);
        return `<button type="button" class="mt-row" role="switch" aria-checked="${at === state.folder}" data-shelve="${esc(book.name)}"><span>${esc(book.name)}</span><small>${esc(at && at !== state.folder ? at : '')}</small><em class="mt-toggle" aria-hidden="true"></em></button>`;
      }).join('');
    }
    else if (state.sheet === 'persona') {
      const me = currentPersona();
      rows = st.personas().map(p => `<button type="button" class="mt-row" data-persona="${esc(p.id)}">${ava('persona', p.id, p.name)}<span>${esc(p.name)}</span><small>${p.id === me?.id ? 'выбрана' : ''}</small></button>`).join('');
    }
    else if (state.sheet === 'menu-main') rows = subHead('Основные настройки') + MAIN_SETTINGS.map(id => row(`data-drawer="${id}"`, DRAWERS[id])).join('');
    else if (state.sheet === 'menu-look') {
      rows = subHead('Внешний вид')
        + row('data-act="chatmenu-setup"', 'Кнопки меню чата')
        + row('data-act="chat-ava"', 'Вид аватарок в чате', AVA_SIZES.find(([size]) => size === avaSize())[1].toLowerCase())
        + `<button type="button" class="mt-row" role="switch" aria-checked="${sharp.isOn()}" data-act="sharp"><span>Убрать блюр с аватарок</span><em class="mt-toggle" aria-hidden="true"></em></button>`
        + row('data-act="palette"', 'Палитра', pal.currentName())
        + row('data-act="theme"', 'Тема', pal.THEMES[pal.currentTheme()])
        + row('data-act="nav-place"', 'Положение меню', navTop() ? 'вверху' : 'внизу');
    }
    else if (state.sheet === 'theme') rows = subHead('Тема', 'menu-look') + pal.themeHtml();
    else if (state.sheet === 'chat-ava') rows = choice('Вид аватарок в чате', AVA_SIZES, 'data-avasize', avaSize());
    else if (state.sheet === 'nav-place') rows = choice('Положение меню', NAV_PLACES, 'data-navpos', navTop() ? 'top' : 'bottom');
    else {
      rows = `<div class="mt-menu">${MENU_TILES.map(([act, label, icon]) =>
        `<button type="button" class="mt-menu-tile" data-act="${act}"><i class="fa-solid ${icon}" aria-hidden="true"></i><span>${label}</span></button>`).join('')}</div>`;
    }
    sheet.innerHTML = `<div class="mt-panel"><div class="mt-grip"></div>${rows}</div>`;
  };

  const render = () => {
    body.dataset.mtView = state.view;
    renderTop();
    renderNav();
    renderSheet();
    page.hidden = state.view === 'chat';
    page.dataset.view = state.view;
    if (state.view === 'home') page.innerHTML = homeHtml();
    else if (state.view === 'people') page.innerHTML = peopleHtml();
    else if (state.view === 'sub') { state.sub.unmount?.(); page.innerHTML = state.sub.html(); state.sub.mount?.(); }
    else page.innerHTML = '';
  };

  let homeLoad = null;
  const loadHome = () => homeLoad ??= st.attempt('прочитать недавние чаты', async () => {
    try {
      state.activeId = await st.activePersonaId();
      state.recent = await st.recentChats();
      state.recentError = '';
    } catch (error) {
      state.recent = [];
      state.recentError = 'Не удалось загрузить чаты.';
      throw error;
    } finally {
      if (state.view === 'home') page.innerHTML = homeHtml();
    }
  }).finally(() => { homeLoad = null; });

  // ── внутренние страницы: персона и лорбук ──
  const redrawSub = at => {
    if (state.view !== 'sub') return;
    const keep = at ?? page.scrollTop;
    state.sub.unmount?.();
    renderTop();
    page.innerHTML = state.sub.html();
    state.sub.mount?.();
    page.scrollTop = keep;
  };
  const openSub = (kind, key) => st.attempt('открыть страницу', async () => {
    const from = state.view;
    const tab = { newchar: 'chars', newpersona: 'personas', lore: 'lore', persona: 'personas', ext: '', chats: from === 'home' ? '' : 'chars', card: 'chars', links: from === 'chat' ? '' : 'chars' }[kind];
    // куда уходим со страницы: в свою вкладку библиотеки, а из расширений — туда, откуда открыли меню
    const back = ['links', 'ext'].includes(kind) && from === 'chat' ? 'chat' : kind === 'ext' && from === 'people' ? 'people' : '';
    const close = ({ drawer, view, create } = {}) => {
      if (view || back) go(view || back); else if (tab) go('people', { tab }); else go('home');
      if (drawer) toggleDrawer(drawer);
      if (create) $(create).trigger('click');   // родная кнопка «создать» внутри открытого ящика
    };
    // родной редактор карточки работает только с открытым персонажем: открываем его и показываем форму
    const native = async avatar => {
      await st.openCharacter(avatar);
      go('chat');
      toggleDrawer('right-nav-panel');
      $('#rm_button_selected_ch').trigger('click');
    };
    const sub = { newchar: newCharPage, newpersona: newPersonaPage, lore: lorePage, persona: personaPage, ext: extPage, chats: chatsPage, card: cardPage, links: linksPage }[kind](key, { redraw: redrawSub, close, native, open: openSub, scrollTop: () => page.scrollTop });
    sub.exit = () => close();
    sub.kind = kind;
    const asked = moves;
    await sub.load();
    if (asked !== moves) { sub.leave?.(); return; }
    go('sub', { sub });
  });

  let moves = 0;
  const go = (view, extra = {}) => {
    moves++;
    closeDrawers();
    if (state.sub && extra.sub !== state.sub) { state.sub.leave?.(); state.sub = null; }
    Object.assign(state, { view, sheet: '', query: '', filter: 'all', fresh: false }, extra);
    if (state.fresh) state.tab = 'chars';
    render();
    page.scrollTop = 0;
    if (view === 'home') loadHome();
    if (view === 'people') loadLibrary();
  };

  const showChat = async () => {
    if (st.chatIsOpen()) { go('chat'); return; }
    if (state.recent === null) await loadHome();
    const last = state.recent?.[0];
    if (last) await st.attempt('открыть чат', async () => { await st.openChat(last.avatar, last.file); go('chat'); });
    else go('people', { fresh: true });
  };


  const actions = {
    'close-drawer': () => { leaveDrawer(); },
    'leave-chat': () => go('home'),
    'persona-sheet': () => { state.sheet = state.sheet === 'persona' ? '' : 'persona'; renderSheet(); },
    'chatmenu-setup': () => { state.sheet = 'chatmenu'; renderSheet(); },
    'create': () => {
      if (state.tab === 'lore') {
        st.attempt('создать лорбук', async () => {
          const folder = state.folder;
          const name = await createLorebook();
          if (!name) return;
          if (folder) shelf.setFolder(name, folder);
          openSub('lore', name);
        });
        return;
      }
      openSub(state.tab === 'chars' ? 'newchar' : 'newpersona');
    },
    'all-personas': () => go('people', { tab: 'personas' }),
    'folder-new': () => st.attempt('создать папку', async () => {
      const name = shelf.createFolder(await st.ctx().Popup.show.input('Новая папка', 'Название'));
      if (name) { Object.assign(state, { folder: name, filter: 'all' }); redrawPeople(); }
    }),
    'folder-close': () => { state.folder = ''; redrawPeople(); },
    'folder-books': () => { state.sheet = 'folder'; renderSheet(); },
    'folder-rename': () => st.attempt('переименовать папку', async () => {
      const typed = await st.ctx().Popup.show.input('Переименовать папку', 'Название', state.folder);
      if (typed) { state.folder = shelf.renameFolder(state.folder, typed); redrawPeople(); }
    }),
    'folder-remove': () => st.attempt('удалить папку', async () => {
      if (!await confirmed(`Удалить папку «${state.folder}»? Книги останутся, просто без папки.`)) return;
      shelf.removeFolder(state.folder);
      state.folder = '';
      redrawPeople();
    }),
    'extensions': () => openSub('ext'),
    'sub-back': () => {
      if (state.sub.back?.()) return;
      const fromMenu = state.sub.kind === 'ext';
      state.sub.exit();
      if (fromMenu) showSheet('menu');
    },
    'new-chat': () => go('people', { fresh: true }),
    'palette': () => { state.sheet = 'palette'; renderSheet(); },
    'menu': () => { state.sheet = 'menu'; renderSheet(); },
    // то же «Меню», что на панели: в чате панели нет, поэтому кнопка в шапке
    'top-menu': () => { state.sheet = state.sheet && state.sheet !== 'persona' ? '' : 'menu'; renderSheet(); },
    'menu-main': () => { state.sheet = 'menu-main'; renderSheet(); },
    'menu-look': () => { state.sheet = 'menu-look'; renderSheet(); },
    'theme': () => { state.sheet = 'theme'; renderSheet(); },
    'chat-ava': () => { state.sheet = 'chat-ava'; renderSheet(); },
    'nav-place': () => { state.sheet = 'nav-place'; renderSheet(); },
    'sharp': () => {
      const at = sheet.querySelector('.mt-panel').scrollTop;
      sharp.toggle();
      renderSheet();
      sheet.querySelector('.mt-panel').scrollTop = at;
    },
    'background': () => { state.sheet = 'bg'; renderSheet(); wallpaper.loadGallery().then(redrawBackground); },
    'bg-remove': () => { wallpaper.removeImage(); redrawBackground(); },
    'open-chat': el => st.attempt('открыть чат', async () => { await st.openChat(el.dataset.avatar, el.dataset.file); go('chat'); }),
  };

  // действия из листа персонажа
  const characterAction = action => {
    const avatar = state.charId;
    state.sheet = '';
    renderSheet();
    st.attempt('открыть персонажа', async () => {
      await st.openCharacter(avatar, { fresh: action === 'new' });
      go('chat');
    });
  };

  const foreign = event => !!event.target.closest?.('.mt-native');
  const starring = new Set();
  const closeSheet = () => { state.sheet = ''; renderSheet(); renderNav(); renderTop(); };
  // в конструкторе палитры шторку не смахнуть, как и не закрыть тапом мимо: пропала бы работа
  startSwipeDown(sheet, { listen, close: closeSheet, allowed: () => !pal.inConstructor() });
  const onClick = event => {
    if (foreign(event)) return;
    const el = event.target.closest('button');
    if (!el) {
      if (event.target === sheet && !pal.inConstructor()) closeSheet();
      return;
    }
    const d = el.dataset;
    if (state.view === 'sub' && page.contains(el) && (d.sub || d.native)) { st.attempt('выполнить действие', () => state.sub.click(el)); return; }
    if (d.nav === 'menu') { closeDrawers(); state.sheet = state.sheet ? '' : 'menu'; renderSheet(); renderNav(); renderTop(); }
    else if (d.nav === 'chat') showChat();
    else if (d.nav) { state.folder = ''; go(d.nav); }
    else if (d.act) actions[d.act]?.(el);
    else if (d.drawer) { state.sub?.flush?.(); closeDrawers(); drawerFrom = { id: d.drawer, sheet: state.sheet }; state.sheet = ''; renderSheet(); toggleDrawer(d.drawer); }
    else if (d.theme) { pal.setTheme(d.theme); renderSheet(); }
    else if (d.navpos) {
      localStorage.setItem(NAV_KEY, d.navpos);
      body.classList.toggle('mt-nav-top', navTop());
      renderSheet();
    }
    else if (d.avasize) {
      localStorage.setItem(BIG_AVA_KEY, AVA_STORED[d.avasize] ?? '0');
      paintAva();
      sharp.refresh();
      renderSheet();
    }
    else if (d.pal || d.palact) st.attempt('сменить палитру', async () => {
      if (d.palact === 'remove' && !await confirmed(`Удалить палитру «${pal.currentOwnName()}»?`)) return;
      if (pal.paletteClick(d)) renderSheet();
    });
    else if (d.persona) st.attempt('сменить персону', async () => {
      await st.wearPersona(d.persona);
      state.activeId = d.persona;
      if (state.sheet === 'persona') { state.sheet = ''; renderSheet(); }
      if (state.view === 'people') redrawPeople(); else render();
    });
    else if (d.tab) { Object.assign(state, { tab: d.tab, query: '', filter: 'all', folder: '' }); render(); page.scrollTop = 0; loadLibrary(); }
    else if (d.book) openSub('lore', d.book);
    else if (d.folder) { state.folder = d.folder; redrawPeople(); page.scrollTop = 0; }
    else if (d.shelve) {
      const at = sheet.querySelector('.mt-panel').scrollTop;
      shelf.setFolder(d.shelve, shelf.folderOf(d.shelve) === state.folder ? '' : state.folder);
      renderSheet();
      sheet.querySelector('.mt-panel').scrollTop = at;
      redrawPeople();
    }
    else if (d.personaPage) openSub('persona', d.personaPage);
    else if (d.charact) characterAction(d.charact);
    else if (d.chats) { state.sheet = ''; renderSheet(); openSub('chats', d.chats); }
    else if (d.card) { state.sheet = ''; renderSheet(); openSub('card', d.card); }
    else if (d.links) { state.sheet = ''; renderSheet(); openSub('links', d.links); }
    else if (d.bgmode) { wallpaper.setMode(d.bgmode); renderSheet(); }
    else if (d.bgfile) { wallpaper.pick(d.bgfile); redrawBackground(); }
    else if (d.menuitem || d.menupreset) {
      const at = sheet.querySelector('.mt-panel').scrollTop;
      if (d.menuitem) chatMenu.toggle(d.menuitem); else chatMenu.preset(d.menupreset);
      renderSheet();
      sheet.querySelector('.mt-panel').scrollTop = at;
    }
    else if (d.activeonly !== undefined) { state.filter = state.filter === 'active' ? 'all' : 'active'; redrawPeople(); }
    else if (d.char) {
      state.charId = d.char;
      if (state.fresh) characterAction('new');
      else { state.sheet = 'char'; renderSheet(); }
    }
    else if (d.favonly !== undefined) { state.filter = state.filter === 'fav' ? 'all' : 'fav'; redrawPeople(); }
    else if (d.star) st.attempt('изменить избранное', async () => {
      if (starring.has(d.star)) return;   // двойное касание не должно вернуть как было
      starring.add(d.star);
      try { await st.setFavorite(d.star, !st.isFavorite(st.ctx().characters.find(ch => ch.avatar === d.star))); }
      finally { starring.delete(d.star); }
      redrawPeople();
    });
  };

  for (const root of [top, page, nav, sheet]) {
    listen(root, 'click', onClick);
    // Таверна закрывает ящики по любому касанию вне их; свои элементы от этого отгораживаем
    for (const type of ['mousedown', 'touchstart']) listen(root, type, e => { if (!foreign(e)) e.stopPropagation(); }, { passive: true });
  }
  // ползунки и цвет меняют фон на ходу, лист при этом не перерисовываем
  listen(sheet, 'input', e => {
    pal.paletteInput(e.target);
    const key = e.target.dataset.bg;
    if (key && key !== 'file') wallpaper.set(key, e.target.value);
  });
  listen(sheet, 'change', e => {
    const file = e.target.dataset.bg === 'file' && e.target.files?.[0];
    if (file) st.attempt('поставить картинку на фон', async () => { await wallpaper.setImage(file); redrawBackground(); });
  });
  // миниатюра не загрузилась: убираем картинку, остаётся буква
  listen(page, 'error', e => { if (e.target.tagName === 'IMG' && !foreign(e)) e.target.remove(); }, true);
  listen(page, 'change', e => { if (state.view === 'sub' && !foreign(e)) st.attempt('изменить', () => state.sub.change(e.target)); });
  listen(page, 'change', e => {
    if (state.view !== 'people' || !e.target.matches('[data-import-char]')) return;
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    if (files.length) st.attempt('импортировать персонажей', async () => {
      // карточка может добавиться и при ошибке дальше (теги): список перечитываем в любом случае
      try {
        const added = await st.importCharacters(files);
        if (added > 0) globalThis.toastr?.success?.(`Добавлено персонажей: ${added}.`);
      } finally {
        redrawPeople();
      }
    });
  });
  listen(page, 'change', e => {
    if (state.view !== 'people' || !e.target.matches('[data-import]')) return;
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) st.attempt('импортировать лорбук', async () => {
      const folder = state.folder;
      for (const name of await st.importLorebook(file)) if (folder) shelf.setFolder(name, folder);
      await loadLibrary();
    });
  });
  listen(page, 'input', e => {
    if (foreign(e)) return;
    if (state.view === 'sub') { st.attempt('изменить', () => state.sub.input(e.target)); return; }
    if (!e.target.classList.contains('mt-search')) return;
    state.query = e.target.value;
    page.querySelector('.mt-grid').innerHTML = tiles();
  });

  // ящики открываются и закрываются самой Таверной: следим за классами
  let wasOpen = false;
  const watcher = new MutationObserver(() => {
    renderTop();
    const open = !!openDrawerId();
    body.classList.toggle('mt-drawer', open);
    if (!open) drawerFrom = null;   // закрыли чем-то другим: память о меню не нужна
    if (wasOpen && !open && state.view === 'people') loadLibrary();   // в ящике могли создать или изменить
    if (wasOpen && !open && state.view === 'sub' && state.sub.kind === 'lore') st.attempt('перечитать лорбук', () => state.sub.refresh());
    wasOpen = open;
  });
  for (const id of Object.keys(DRAWERS)) {
    const el = doc.getElementById(id);
    if (el) watcher.observe(el, { attributes: true, attributeFilter: ['class'] });
  }
  off.push(() => { watcher.disconnect(); body.classList.remove('mt-drawer'); });

  const { eventSource, eventTypes } = st.ctx();
  const on = (name, fn) => {
    if (!eventTypes[name]) return;
    eventSource.on(eventTypes[name], fn);
    off.push(() => eventSource.removeListener(eventTypes[name], fn));
  };
  // переходим в чат только когда чат действительно сменился: Таверна шлёт это событие и при перезагрузке того же
  const chatKey = () => `${st.ctx().characterId}|${st.ctx().groupId}|${st.ctx().getCurrentChatId()}`;
  let lastChat = chatKey();
  const onChat = () => {
    const changed = chatKey() !== lastChat;
    lastChat = chatKey();
    const open = st.chatIsOpen();
    if (state.view === 'sub' && state.sub.busy) renderTop();   // страница сама переключает чат и остаётся на месте
    else if (changed && open && state.view !== 'chat') go('chat');
    else if (changed && !open && state.view === 'chat') go('home');
    else renderTop();
    syncPersona();
  };
  on('CHAT_CHANGED', onChat);
  on('CHARACTER_RENAMED', (from, to) => moveThumb('avatar', from, to));   // в том числе из родного редактора
  on('APP_READY', () => { onChat(); if (state.view === 'home') loadHome(); });
  on('PERSONA_CHANGED', syncPersona);

  // родные действия (имя, фото, копия, удаление, замки) меняют персону вне нашей страницы
  let refreshTimer = 0;
  const refreshSub = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      if (state.view !== 'sub' || !state.sub.refresh || (page.contains(doc.activeElement) && doc.activeElement.matches('input, textarea'))) return;
      st.attempt('обновить страницу', () => state.sub.refresh());
    }, 300);
  };
  for (const name of ['PERSONA_CHANGED', 'PERSONA_UPDATED', 'PERSONA_RENAMED', 'PERSONA_DELETED']) on(name, refreshSub);
  for (const name of ['CHAT_CHANGED', 'WORLDINFO_SETTINGS_UPDATED']) on(name, () => { if (state.view === 'sub' && state.sub.kind === 'links') refreshSub(); });
  on('WORLDINFO_UPDATED', name => { if (state.view === 'sub' && state.sub.kind === 'lore' && name === state.sub.book) refreshSub(); });
  const avatars = doc.getElementById('user_avatar_block');
  const avatarWatcher = new MutationObserver(refreshSub);
  if (avatars) avatarWatcher.observe(avatars, { childList: true });
  off.push(() => { avatarWatcher.disconnect(); clearTimeout(refreshTimer); state.sub?.leave?.(); });

  // ── кнопка «назад» телефона: по одному слою за нажатие, сверху вниз ──
  const popup = () => [...doc.querySelectorAll('dialog.popup[open]')].pop();
  const zoomed = () => [...doc.querySelectorAll('.zoomed_avatar')].find(el => !el.closest('#zoomed_avatar_template'));
  const editing = () => (state.view === 'chat' ? doc.querySelector('#chat .edit_textarea')?.closest('.mes') : null);
  // родные слои поверх чата и их кнопки закрытия
  const NATIVE_LAYERS = [['#dialogue_del_mes', '#dialogue_del_mes_cancel'], ['#select_chat_popup', '#select_chat_cross'], ['#character_popup', '#character_cross']];
  const nativeLayer = () => NATIVE_LAYERS.find(([box]) => $(box).is(':visible'))?.[1];
  // как Escape у самой Таверны: с автосохранением правка сохраняется; без него набранное спрашиваем, прежде чем бросить
  const leaveEdit = async message => {
    const press = selector => $(message).find(selector).trigger('click');
    if (st.ctx().powerUserSettings.auto_save_msg_edits) { press('.mes_edit_done'); return; }
    const typed = message.querySelector('.edit_textarea').value;
    const saved = st.ctx().chat[Number(message.getAttribute('mesid'))]?.mes ?? '';
    if (typed.trim() !== saved.trim() && !await confirmed('Отменить правку? Набранное пропадёт.')) return;
    press('.mes_edit_cancel');
  };
  const stepBack = () => {
    if (body.classList.contains('mt-deleting')) return;
    const dialog = popup();
    // как Escape: окно, которое закрывать нельзя, само это и отклонит
    if (dialog) dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    else if (zoomed()) $(zoomed()).find('.dragClose').trigger('click');
    else if (chatMenu.isOpen()) chatMenu.close();
    else if (state.sheet) {
      if (state.sheet === 'palette' && pal.inConstructor()) pal.paletteClick({ palact: 'cancel' });
      else state.sheet = SHEET_BACK[state.sheet] ?? '';
      renderSheet(); renderNav(); renderTop();
    }
    else if (openDrawerId()) leaveDrawer();
    else if (editing()) st.attempt('закрыть правку', () => leaveEdit(editing()));
    else if (nativeLayer()) $(nativeLayer()).trigger('click');
    else if (state.view === 'sub') actions['sub-back']();
    else if (state.view === 'people' && state.folder) actions['folder-close']();
    else if (state.view !== 'home') go('home');
    else st.attempt('закрыть Таверну', askExit);
  };
  // «защита от дураков»: с главной уходим только после «Да»
  const askExit = async () => {
    if (!await confirmed('Вы хотите закрыть Таверну?')) return;
    // саму вкладку страница закрыть не может, браузер этого не даёт
    back.leave(() => globalThis.toastr?.info?.('Нажми «назад» ещё раз, чтобы выйти.'));
  };
  const back = startBackButton(window, { step: stepBack });
  off.push(() => back.stop());

  render();
  if (state.view === 'home') loadHome();
  syncPersona();

  return () => { for (const fn of off.reverse()) { try { fn(); } catch (error) { st.report('откат', error); } } };
}
