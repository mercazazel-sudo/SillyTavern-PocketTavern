/**
 * Точка входа. Тема живёт только на узком экране: на ПК внешний вид не меняется, там работает лишь перенос
 * обложки и папки при переименовании лорбука.
 * Для проверки на ПК: адрес Таверны с ?mt=1.
 */
import { report } from './src/st.js';
import { startShell } from './src/shell.js';
import { watchBookRename } from './src/bookrename.js';

// телефон боком шире 700px, поэтому отдельно: сенсорный экран с малой высотой
const NARROW = '(max-width: 700px), (pointer: coarse) and (max-height: 500px)';
const FORCE = new URLSearchParams(location.search).has('mt');

let started = false;

export async function init() {
  if (started) return;
  started = true;
  const media = matchMedia(NARROW);
  let stop = null;

  const sync = () => {
    try {
      const wanted = FORCE || media.matches;
      if (wanted && !stop) stop = startShell(document);
      else if (!wanted && stop) { stop(); stop = null; }
    } catch (error) { report('запуск', error); }
  };

  try { watchBookRename(document); }
  catch (error) { report('следить за переименованием лорбуков', error); }

  media.addEventListener('change', sync);
  sync();
}
