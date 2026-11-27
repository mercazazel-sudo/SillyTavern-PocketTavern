/**
 * Кнопка «назад» телефона. Браузер не знает о наших шторках и страницах и сразу уходит из Таверны. Поэтому держим
 * в истории одну лишнюю запись: «назад» тратится на неё, а мы делаем один шаг назад внутри. Запись есть и на главной:
 * там шаг назад — это вопрос, закрывать ли Таверну.
 */
import { report } from './st.js';

export function startBackButton(win, { step }) {
  const { history } = win;
  let armed = false;
  let leaving = false;   // человек решил уйти: запись не восстанавливаем, пока он снова не коснётся экрана
  let timer = 0;

  // mtDepth: сколько наших записей лежит под текущей (после перезагрузок страницы они накапливаются)
  const depth = () => history.state?.mtDepth ?? 0;
  const sync = () => {
    try {
      if (armed || leaving) return;
      history.pushState({ ...history.state, mtBack: true, mtDepth: depth() + 1 }, '');
      armed = true;
    } catch (error) { report('кнопка «назад»', error); }
  };
  const later = delay => { win.setTimeout(sync, delay); };

  const onPop = () => {
    if (!armed) return;
    armed = false;
    try { step(); }
    catch (error) { report('шаг назад', error); }
    sync();   // сразу: второе быстрое «назад» не должно проскочить мимо записи
    later(350);
  };
  const onClick = () => { leaving = false; later(0); };   // сразу после касания: так браузер считает запись настоящей

  // запись, оставшуюся после перезагрузки страницы, своей не считаем: шаг назад по ней перезагрузил бы Таверну ещё раз
  if (history.state?.mtBack) history.replaceState({ ...history.state, mtBack: false }, '');

  win.addEventListener('popstate', onPop);
  win.document.addEventListener('click', onClick, true);
  timer = win.setInterval(sync, 500);   // после «назад» без касаний запись всё равно должна вернуться
  sync();

  return {
    /** Уйти туда, откуда открыли Таверну. Если уходить некуда, зовёт stuck: тогда остаётся нажать «назад» самому. */
    leave(stuck) {
      leaving = true;
      armed = false;
      let gone = false;
      const mark = () => { gone = true; };
      // beforeunload приходит в начале перехода, pagehide только с ответом новой страницы: на медленной сети это долго
      const SIGNS = ['beforeunload', 'pagehide'];
      for (const type of SIGNS) win.addEventListener(type, mark, { once: true });
      history.go(-(depth() + 1));
      win.setTimeout(() => {
        for (const type of SIGNS) win.removeEventListener(type, mark);
        if (gone || !leaving || !history.state?.mtBack) return;   // коснулся экрана — значит, остался
        history.go(-depth());   // сразу на самую нижнюю свою запись: следующее «назад» уже закроет
        stuck();
      }, 1500);
    },
    stop() {
      win.clearInterval(timer);
      win.removeEventListener('popstate', onPop);
      win.document.removeEventListener('click', onClick, true);
    },
  };
}
