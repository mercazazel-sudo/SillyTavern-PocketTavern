/** Все чаты одного персонажа: свежие сверху, по нажатию открывается выбранный. */
import * as st from './st.js';
import { ava, confirmed, esc } from './ui.js';

const when = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const plain = text => String(text ?? '').replace(/<[^>]*>/g, ' ').replace(/[*_`~#>]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 200);
const bare = file => String(file).replace(/\.jsonl$/, '');

export function chatsPage(avatar, { close, redraw }) {
  let chats = [];
  const character = () => st.ctx().characters.find(ch => ch.avatar === avatar);
  const read = async () => {
    const index = st.ctx().characters.findIndex(ch => ch.avatar === avatar);
    if (index < 0) throw new Error('персонаж не найден');
    const { getPastCharacterChats } = await import('/script.js');
    chats = (await getPastCharacterChats(index))
      .sort((a, b) => (new Date(b.last_mes).getTime() || 0) - (new Date(a.last_mes).getTime() || 0));
  };
  const drop = async i => {
    const chat = chats[i];
    if (!chat || page.busy) return;
    const title = when(chat.last_mes) || bare(chat.file_name);
    if (!await confirmed(`Удалить чат «${title}», сообщений: ${chat.chat_items}? Вернуть будет нельзя.`)) return;
    page.busy = true;
    document.body.classList.add('mt-deleting');   // экран закрыт: ничего не нажать, пока файл не удалён
    try {
      await st.deleteChat(avatar, chat.file_name);
    } finally {
      page.busy = false;
      document.body.classList.remove('mt-deleting');
      await read();
      redraw();
    }
  };

  const page = {
    busy: false,   // пока идёт удаление, оболочка не уводит в чат из-за переключения
    title: () => `Чаты: ${character()?.name ?? ''}`,
    load: () => read(),
    html() {
      const ch = character();
      if (!ch) return '<p class="mt-empty">Этого персонажа больше нет.</p>';
      const current = st.ctx().characters[st.ctx().characterId]?.avatar === avatar ? st.ctx().getCurrentChatId() : '';
      const cards = chats.map((chat, i) => `<div class="mt-chat-row"><button type="button" class="mt-card mt-chat" data-sub="open" data-index="${i}"${bare(chat.file_name) === current ? ' aria-current="true"' : ''}>
        <div><b>${esc(when(chat.last_mes) || bare(chat.file_name))}</b><p>${esc(plain(chat.mes))}</p>
        <small>сообщений: ${esc(chat.chat_items)} · ${esc(bare(chat.file_name))}</small></div></button>
        <button type="button" class="mt-chat-drop" data-sub="drop" data-index="${i}" aria-label="Удалить чат от ${esc(when(chat.last_mes) || bare(chat.file_name))}"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button></div>`).join('');
      return `<div class="mt-chat-head">${ava('avatar', ch.avatar, ch.name)}<b>${esc(ch.name)}</b></div>
        ${cards || '<p class="mt-empty">Чатов с этим персонажем пока нет.</p>'}
        <button type="button" class="mt-cta" data-sub="new">Новый чат</button>`;
    },
    async click(el) {
      if (el.dataset.sub === 'open') await st.openChat(avatar, chats[Number(el.dataset.index)].file_name);
      else if (el.dataset.sub === 'new') await st.openCharacter(avatar, { fresh: true });
      else if (el.dataset.sub === 'drop') { await drop(Number(el.dataset.index)); return; }
      else return;
      close({ view: 'chat' });
    },
    input() {},
    change() {},
  };
  return page;
}
