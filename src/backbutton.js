/**
 * Кнопка «назад» телефона. Браузер не знает о наших шторках и страницах и сразу уходит из Таверны. Пока есть куда
 * отступать, держим в истории одну лишнюю запись: «назад» тратится на неё, а мы делаем один шаг назад внутри.
 * На главной записи нет, и «назад» работает как обычно.
 */
import { report } from './st.js';

export function startBackButton(win, { canBack, step }) {
  const { history } = win;
  let armed = false;
  let ignoring = false;                  // это мы сами убираем запись, а не человек нажал «назад»
  let timer = 0;

  const sync = () => {
    try {
      if (ignoring) return;
      const need = canBack();
      if (need && !armed) {
        history.pushState({ ...history.state, mtBack: true }, '');
        armed = true;
      } else if (!need && armed) {
        armed = false;
        ignoring = true;
        history.back();
      }
    } catch (error) { report('кнопка «назад»', error); }
  };
  const later = delay => { win.setTimeout(sync, delay); };

  const onPop = () => {
    if (ignoring) { ignoring = false; later(0); return; }
    if (!armed) return;
    armed = false;
    try { if (canBack()) step(); }
    catch (error) { report('шаг назад', error); }
    sync();   // сразу: второе быстрое «назад» не должно проскочить мимо записи
    later(350);
  };
  const onClick = () => later(0);   // сразу после касания: так браузер считает запись настоящей

  // запись, оставшуюся после перезагрузки страницы, своей не считаем: шаг назад по ней перезагрузил бы Таверну ещё раз
  if (history.state?.mtBack) history.replaceState({ ...history.state, mtBack: false }, '');

  win.addEventListener('popstate', onPop);
  win.document.addEventListener('click', onClick, true);
  timer = win.setInterval(sync, 500);   // чат и окна открываются и без касаний
  sync();

  return {
    stop() {
      win.clearInterval(timer);
      win.removeEventListener('popstate', onPop);
      win.document.removeEventListener('click', onClick, true);
    },
  };
}
