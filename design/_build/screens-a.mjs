// Экраны: вход, вишлисты, форма желания
import {
  icon, price, page, section, shot, phone, largeHeader, segment, badge, priority, photo,
  emptyState, errorState, sheet, dialog, toast, field, fieldWrap, formSegment, upload, uploadPreview,
} from './lib.mjs';

/* =========================== AUTH =========================== */
const brand = `<div class="auth__brand"><img class="auth__logo" src="icon.svg" alt=""><div class="auth__name">Cowishly</div><p class="auth__tagline">Желания, поездки и планы — на двоих</p></div>`;
const eyeBtn = (off = false) => `<button class="icon-btn" aria-label="${off ? 'Скрыть пароль' : 'Показать пароль'}">${icon(off ? 'eye-off' : 'eye', 'icon--20')}</button>`;

function login({ email = '', pass = '', error = false, loading = false }) {
  return `<div class="auth">${brand}<div class="auth__card">
<h2 class="auth__title">Вход</h2>
${error ? `<div class="banner banner--danger" role="alert">${icon('alert')}<span>Неверная почта или пароль. Проверьте данные и попробуйте ещё раз.</span></div><div class="mt-4"></div>` : ''}
<div class="form">
${field({ label: 'Эл. почта', type: 'email', value: email, placeholder: 'name@mail.kz', mode: 'email', error: error ? ' ' : '' }).replace(/<p class="field__error">.*?<\/p>/, '')}
${field({ label: 'Пароль', type: 'password', value: pass, placeholder: 'Пароль', btn: eyeBtn(), error: error ? ' ' : '' }).replace(/<p class="field__error">.*?<\/p>/, '')}
<button class="btn btn--primary btn--block${loading ? ' is-loading' : ''}">${loading ? '<span class="spinner" aria-hidden="true"></span>Входим…' : 'Войти'}</button>
</div>
<p class="auth__switch">Нет аккаунта? <button class="btn btn--sm btn--ghost">Зарегистрироваться</button></p>
</div></div>`;
}

function register({ filled = false, errors = false, closed = false }) {
  return `<div class="auth">${brand}<div class="auth__card">
<h2 class="auth__title">Регистрация</h2>
${closed ? `<div class="banner banner--danger" role="alert">${icon('lock')}<span>Регистрация закрыта: в Cowishly уже двое. Если это вы — войдите.</span></div><div class="mt-4"></div>` : ''}
<div class="form">
${field({ label: 'Имя', value: filled ? 'Бекзат' : '', placeholder: 'Как к вам обращаться', error: errors ? 'Введите имя' : '' })}
${field({ label: 'Эл. почта', type: 'email', mode: 'email', value: errors ? 'bekzat@mail' : filled ? 'bekzat@mail.kz' : '', placeholder: 'name@mail.kz', error: errors ? 'Похоже, в адресе опечатка' : '' })}
${field({ label: 'Пароль', type: 'password', value: errors ? '12345' : filled ? 'qwerty2027' : '', placeholder: 'Придумайте пароль', btn: eyeBtn(), hint: 'Минимум 6 символов', error: errors ? 'Пароль короче 6 символов' : '' })}
<button class="btn btn--primary btn--block">Создать аккаунт</button>
</div>
<p class="auth__switch">Уже есть аккаунт? <button class="btn btn--sm btn--ghost">Войти</button></p>
</div></div>`;
}

export const authPage = () => page({
  title: 'Вход и регистрация',
  intro: 'Экран без таб-бара. Email + пароль, у каждого свой аккаунт. После регистрации обоих signups отключаются — для этого предусмотрено сообщение «Регистрация закрыта».',
  body: section('', [
    shot('Вход — пустая форма', '', phone({ cls: 'phone--auth', content: login({}) })),
    shot('Вход — заполнено, идёт вход', 'Кнопка блокируется и показывает спиннер', phone({ cls: 'phone--auth', content: login({ email: 'bekzat@mail.kz', pass: '••••••••', loading: true }) })),
    shot('Вход — ошибка', 'Неверная почта или пароль: общий баннер + подсветка полей', phone({ cls: 'phone--auth', content: login({ email: 'bekzat@mail.kz', pass: '••••••', error: true }) })),
    shot('Регистрация — пустая', '', phone({ cls: 'phone--auth', content: register({}) })),
    shot('Регистрация — заполнена', '', phone({ cls: 'phone--auth', content: register({ filled: true }) })),
    shot('Регистрация — ошибки валидации', 'Ошибки под каждым полем, по-русски', phone({ cls: 'phone--auth', content: register({ errors: true }) })),
    shot('Регистрация — закрыта', 'Когда оба уже зарегистрированы (signups выключены)', phone({ cls: 'phone--auth', content: register({ filled: true, closed: true }) })),
  ]),
});

/* =========================== WISHLIST =========================== */
export const MY = [
  { t: 'AirPods Pro 2', p: 129990, pr: 3, d: 'kaspi.kz', g: 'graphite', i: 'headphones' },
  { t: 'Kindle Paperwhite 16 ГБ', p: 74990, pr: 2, d: 'kaspi.kz', g: 'ink', i: 'tablet' },
  { t: 'Кроссовки New Balance 990v6, 44 размер', p: 89000, pr: 2, d: 'lamoda.kz', g: 'sand', i: 'shoe' },
  { t: 'Книга «Атомные привычки»', p: 6500, pr: 1, d: 'meloman.kz', g: 'sage', i: 'book' },
  { t: 'Большой зонт-трость', p: null, pr: 1, d: null, g: null, i: 'image' },
];
const MY_GOT = [{ t: 'Термокружка Stanley 473 мл', p: 18990, pr: 1, d: 'kaspi.kz', g: 'teal', i: 'cup' }];
export const ANEL = [
  { t: 'Духи Le Labo Santal 33, 50 мл', p: 165000, pr: 3, d: 'goldapple.kz', g: 'rose', i: 'bottle', mine: true },
  { t: 'Dyson Airwrap Complete', p: 289990, pr: 3, d: 'kaspi.kz', g: 'lilac', i: 'wind' },
  { t: 'Плед из шерсти мериноса', p: 45000, pr: 2, d: 'zara.com', g: 'sand', i: 'layers' },
  { t: 'Свеча Diptyque Baies', p: 32000, pr: 1, d: 'goldapple.kz', g: 'coral', i: 'candle' },
];
const ANEL_GOT = [{ t: 'Сертификат в спа-салон', p: 60000, pr: 2, d: null, g: 'sage', i: 'flower' }];

/** mode: mine | partner | received(-f) */
export function wishCard(w, mode = 'mine') {
  const received = mode === 'received' || mode === 'received-f';
  const reserved = mode === 'partner' && w.mine;
  const ph = w.g ? photo(w.g, w.i, 'wish__photo', received) : `<div class="photo photo--empty wish__photo" role="img" aria-label="Без фото">${icon('image')}</div>`;
  const priceLine = w.p != null
    ? `<div><span class="wish__price">${price(w.p)}</span>${w.d ? ` <span class="wish__domain">· ${w.d}</span>` : ''}</div>`
    : `<div class="wish__price--none">Цена не указана</div>`;
  const status = received ? badge(mode === 'received-f' ? 'gotF' : 'got') : '';
  let footer = '';
  if (mode === 'partner' && !reserved) footer = `<button class="btn btn--sm btn--secondary btn--block">${icon('gift', 'icon--20')}Беру на себя</button>`;
  if (reserved) footer = `<div class="gift-strip"><span>${icon('gift', 'icon--20')}Вы дарите это</span><button class="btn btn--sm btn--ghost">Отменить</button></div>`;
  return `<article class="card wish${received ? ' wish--received' : ''}${reserved ? ' wish--mine-gift' : ''}">
<div class="wish__row">${ph}<div class="wish__body"><h3 class="wish__title">${w.t}</h3>${priceLine}<div class="wish__meta">${priority(w.pr)}${status}</div></div></div>
${w.d ? `<a class="icon-btn wish__link" href="#" aria-label="Открыть ссылку на ${w.d}">${icon('external', 'icon--20')}</a>` : ''}
${footer}
</article>`;
}

const wishHeader = (active) => `${largeHeader('Вишлисты')}${segment(['Мой', 'Анель'], active, 'Чей список')}`;

const mineList = () => `${wishHeader(0)}
<div class="section-label">Хочу <span class="section-label__count">${MY.length}</span></div>
<div class="list">${MY.map(w => wishCard(w)).join('')}</div>
<div class="section-label">Уже получил <span class="section-label__count">${MY_GOT.length}</span></div>
<div class="list">${MY_GOT.map(w => wishCard(w, 'received')).join('')}</div>`;

const anelList = () => `${wishHeader(1)}
<div class="section-label">Анель хочет <span class="section-label__count">${ANEL.length}</span></div>
<div class="list">${ANEL.map(w => wishCard(w, 'partner')).join('')}</div>
<div class="section-label">Уже получила <span class="section-label__count">${ANEL_GOT.length}</span></div>
<div class="list">${ANEL_GOT.map(w => wishCard(w, 'received-f')).join('')}</div>`;

export const wishSkeleton = (n = 4) => `<div class="list mt-6" aria-busy="true" aria-label="Загрузка">${Array.from({ length: n }, () =>
  `<div class="card wish"><div class="wish__row"><div class="sk" style="width:88px;height:88px;border-radius:16px"></div><div class="wish__body" style="gap:10px;padding-top:4px"><div class="sk sk-line" style="width:80%"></div><div class="sk sk-line" style="width:45%"></div><div class="sk sk-line" style="width:60%;height:20px;border-radius:999px"></div></div></div></div>`).join('')}</div>`;

export const wishlistPage = () => page({
  title: 'Вишлисты',
  intro: 'Переключатель «Мой / Анель». В своём списке нет никаких признаков брони — ни бейджей, ни счётчиков, ни сортировки по брони. В списке Анель: «Беру на себя», своя бронь («Вы дарите это» + «Отменить»), полученные — приглушены в отдельной секции. Добавлять можно только в свой список, поэтому «+» есть только во вкладке «Мой».',
  body: section('Мой список', [
    shot('Мой — список', 'Тап по карточке открывает редактирование. Иконка ↗ — ссылка на товар', phone({ tab: 'wishlist', fab: 'Добавить желание', content: mineList() })),
    shot('Мой — пусто', '', phone({ tab: 'wishlist', fab: 'Добавить желание', content: `${wishHeader(0)}${emptyState({ ic: 'gift', title: 'Здесь пока пусто', text: 'Добавьте первое желание — Анель увидит его у себя во вкладке «Бекзат».', action: `<button class="btn btn--primary">${icon('plus', 'icon--20')}Добавить желание</button>` })}` })),
    shot('Мой — загрузка', 'Скелетон с мерцанием', phone({ tab: 'wishlist', content: `${wishHeader(0)}${wishSkeleton()}` })),
    shot('Мой — ошибка', '', phone({ tab: 'wishlist', content: `${wishHeader(0)}${errorState()}` })),
  ]) + section('Список Анель', [
    shot('Анель — список', 'Первая карточка — то, что дарю я (коралловая рамка). Анель этого не видит', phone({ tab: 'wishlist', content: anelList() })),
    shot('Анель — после «Беру на себя»', 'Тост с отменой, 5 секунд', phone({ tab: 'wishlist', content: anelList(), overlay: toast('Вы дарите «Dyson Airwrap». Анель не узнает') })),
    shot('Анель — пусто', '', phone({ tab: 'wishlist', content: `${wishHeader(1)}${emptyState({ ic: 'gift', title: 'Анель пока ничего не добавила', text: 'Когда появятся желания, они сразу отобразятся здесь — обновлять не нужно.' })}` })),
    shot('Анель — загрузка', '', phone({ tab: 'wishlist', content: `${wishHeader(1)}${wishSkeleton()}` })),
    shot('Анель — ошибка', '', phone({ tab: 'wishlist', content: `${wishHeader(1)}${errorState()}` })),
  ]),
});

/* =========================== WISHLIST FORM =========================== */
const prioSeg = (n) => formSegment(['Низкий', 'Средний', 'Высокий'], n - 1);
function wishForm({ filled = false, errors = false, uploading = false, edit = false }) {
  const photoBlock = uploading ? uploadPreview('graphite', 'headphones', 64) : filled ? uploadPreview('graphite', 'headphones') : upload();
  return `<div class="form">
${fieldWrap('Фото', photoBlock, { opt: true })}
${field({ label: 'Название', req: true, value: filled ? 'AirPods Pro 2' : '', placeholder: 'Например, AirPods Pro 2', error: errors ? 'Добавьте название' : '' })}
${field({ label: 'Ссылка', opt: true, type: 'url', mode: 'url', value: errors ? 'kaspi kz/shop' : filled ? 'https://kaspi.kz/shop/p/apple-airpods-pro-2…' : '', placeholder: 'https://', error: errors ? 'Ссылка должна начинаться с https://' : '' })}
${field({ label: 'Цена', opt: true, mode: 'numeric', value: errors ? '12 500,5' : filled ? '129 990' : '', placeholder: '0', suffix: '₸', error: errors ? 'Только целое число, например 12 500' : '' })}
${fieldWrap('Приоритет', prioSeg(filled ? 3 : 2))}
${fieldWrap('Статус', formSegment(['Хочу', 'Получил'], 0))}
${edit ? `<button class="btn btn--danger btn--block mt-2">${icon('trash', 'icon--20')}Удалить желание</button>` : ''}
</div>`;
}
const wishSheetEnd = (o) => wishSheet(o).replace('class="sheet__body"', 'class="sheet__body" style="overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end"').replace('<div class="form">', '<div class="form" style="flex:none">');
const wishSheet = (o) => sheet({ title: o.edit ? 'Желание' : 'Новое желание', body: wishForm(o), action: o.edit ? 'Готово' : 'Добавить', saving: o.saving });

export const wishlistFormPage = () => page({
  title: 'Форма желания',
  intro: 'Bottom sheet поверх списка. Обязательное поле одно — название. Главное действие — в шапке справа: «Добавить» (новое) / «Готово» (редактирование); футера с большой кнопкой нет — так кнопку не обрезает и не прячет клавиатура. Во время сохранения — «Добавляем…» / «Сохраняем…», «Отмена» неактивна. Ошибки показываются после нажатия «Добавить». Удаление — только с подтверждением.',
  body: section('', [
    shot('Новое желание — пустая форма', '', phone({ tab: 'wishlist', content: mineList(), overlay: wishSheet({}) })),
    shot('Новое желание — загрузка фото', 'Фото сжимается на телефоне, затем грузится', phone({ tab: 'wishlist', content: mineList(), overlay: wishSheet({ filled: true, uploading: true }) })),
    shot('Редактирование — заполнено', 'Фото: «Заменить» или удалить', phone({ tab: 'wishlist', content: mineList(), overlay: wishSheet({ filled: true, edit: true }) })),
    shot('Редактирование — низ формы', 'Прокручено вниз: статус и удаление', phone({ tab: 'wishlist', content: mineList(), overlay: wishSheetEnd({ filled: true, edit: true }) })),
    shot('Ошибки валидации', '', phone({ tab: 'wishlist', content: mineList(), overlay: wishSheet({ errors: true }) })),
    shot('Новое желание — сохраняем', 'После «Добавить»: кнопка «Добавляем…», обе кнопки шапки неактивны', phone({ tab: 'wishlist', content: mineList(), overlay: wishSheet({ filled: true, saving: true }) })),
    shot('Редактирование — сохраняем', 'После «Готово»: «Сохраняем…»', phone({ tab: 'wishlist', content: mineList(), overlay: wishSheet({ filled: true, edit: true, saving: true }) })),
    shot('Удаление — подтверждение', '', phone({ tab: 'wishlist', content: mineList(), overlay: dialog({ title: 'Удалить желание?', text: '«AirPods Pro 2» исчезнет из вашего списка. Это действие нельзя отменить.', confirm: 'Удалить' }) })),
  ]),
});
