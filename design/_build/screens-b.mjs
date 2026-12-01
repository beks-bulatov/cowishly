// Экраны: поездки, деталь поездки, вместе, профиль
import {
  icon, page, section, shot, phone, largeHeader, segment, chips, badge, stars, cat, avatar, photo, plural,
  COVERS, emptyState, errorState, sheet, dialog, actionSheet, toast, field, fieldWrap, formSegment, starInput,
  upload, uploadPreview, CATS,
} from './lib.mjs';

/* =========================== TRIPS =========================== */
export const TRIPS = [
  { id: 'istanbul', country: 'Турция', city: 'Стамбул', st: 'plan', dates: '12–20 мар 2027', n: 8 },
  { id: 'tokyo', country: 'Япония', city: 'Токио', st: 'dream', dates: null, n: 5 },
  { id: 'tbilisi', country: 'Грузия', city: 'Тбилиси', st: 'dream', dates: null, n: 0 },
  { id: 'almaty', country: 'Казахстан', city: 'Алматы', st: 'been', dates: '3–5 окт 2026', n: 7 },
  { id: 'shymkent', country: 'Казахстан', city: 'Шымкент', st: 'been', dates: '14–16 июн 2026', n: 4 },
];
const ST_LABEL = { dream: 'Мечтаем', plan: 'Планируем', been: 'Были' };

export function tripCard(t) {
  return `<a class="card trip" href="trip-detail.html" aria-label="${t.country} → ${t.city}">
<div class="trip__cover">${COVERS[t.id]}${badge(t.st, 'badge--on-image')}</div>
<div class="trip__body"><div class="trip__text"><h3 class="trip__title"><span class="trip__country">${t.country} →</span> ${t.city}</h3>
<div class="trip__meta">${t.dates ? `<span>${icon('calendar')}${t.dates}</span>` : `<span>${icon('calendar')}Без дат</span>`}<span>${icon('pin')}${t.n ? plural(t.n, 'место', 'места', 'мест') : 'Пока без мест'}</span></div></div>
${icon('chevron-right', 'trip__chev icon--20')}</div></a>`;
}

const tripFilter = (active) => chips([
  ['Все', null, TRIPS.length], ['Мечтаем', null, 2], ['Планируем', null, 1], ['Были', null, 2],
], active);
const tripsHeader = (active = 0) => `${largeHeader('Поездки')}${tripFilter(active)}`;
const group = (st) => { const items = TRIPS.filter(t => t.st === st); return `<div class="section-label">${ST_LABEL[st]} <span class="section-label__count">${items.length}</span></div><div class="list">${items.map(tripCard).join('')}</div>`; };
const tripsAll = () => `${tripsHeader(0)}${group('plan')}${group('dream')}${group('been')}`;
const tripSkeleton = () => `<div class="list mt-4" aria-busy="true" aria-label="Загрузка">${[1, 2, 3].map(() =>
  `<div class="card trip"><div class="sk" style="height:148px;border-radius:0"></div><div class="trip__body"><div class="trip__text" style="display:flex;flex-direction:column;gap:10px"><div class="sk sk-line" style="width:62%;height:16px"></div><div class="sk sk-line" style="width:44%"></div></div></div></div>`).join('')}</div>`;

const dateBtn = (v) => `<button class="input input--date${v ? '' : ' is-empty'}">${v || 'Не выбрано'}${icon('calendar', 'icon--20')}</button>`;
function tripForm({ filled = false, errors = false, edit = false }) {
  return `<div class="form">
${field({ label: 'Страна', req: true, value: filled || errors ? 'Турция' : '', placeholder: 'Например, Япония' })}
${field({ label: 'Город', req: true, value: filled ? 'Стамбул' : '', placeholder: 'Например, Токио', error: errors ? 'Укажите город' : '' })}
${fieldWrap('Статус', formSegment(['Мечтаем', 'Планируем', 'Были'], filled || errors ? 1 : 0))}
${fieldWrap('Даты', `<div class="field-row">${dateBtn(filled ? '12 мар 2027' : errors ? '20 мар 2027' : '')}${dateBtn(filled ? '20 мар 2027' : errors ? '12 мар 2027' : '')}</div>`, { opt: true, hint: errors ? '' : 'Начало и конец. Можно оставить пустыми, пока мечтаете', error: errors ? 'Дата окончания раньше начала' : '' })}
${fieldWrap('Обложка', filled ? uploadPreview('coral', 'image').replace(/<div class="photo [^"]*" style="[^"]*" role="img" aria-label="Фото">.*?<\/svg><\/div>/, `<div class="photo" role="img" aria-label="Обложка">${COVERS.istanbul}</div>`) : upload(), { opt: true })}
${edit ? `<button class="btn btn--danger btn--block mt-2">${icon('trash', 'icon--20')}Удалить поездку</button>` : ''}
</div>`;
}
const tripSheet = (o) => sheet({ title: o.edit ? 'Поездка' : 'Новая поездка', body: tripForm(o), footer: `<button class="btn btn--primary btn--block">${o.edit ? 'Сохранить' : 'Добавить'}</button>` });

export const tripsPage = () => page({
  title: 'Поездки',
  intro: 'Карточки «Страна → Город» с обложкой. По умолчанию — «Все», сгруппированные по статусу (сначала то, что планируем). Чипы сверху фильтруют по одному статусу. Даты необязательны.',
  body: section('Список', [
    shot('Все — сгруппировано по статусу', '', phone({ tab: 'trips', fab: 'Добавить поездку', content: tripsAll() })),
    shot('Фильтр «Мечтаем»', '', phone({ tab: 'trips', fab: 'Добавить поездку', content: `${tripsHeader(1)}<div class="list mt-2">${TRIPS.filter(t => t.st === 'dream').map(tripCard).join('')}</div>` })),
    shot('Пусто', '', phone({ tab: 'trips', fab: 'Добавить поездку', content: `${largeHeader('Поездки')}${emptyState({ ic: 'globe', title: 'Куда поедем?', text: 'Добавьте страну и город — даже если это пока только мечта.', action: `<button class="btn btn--primary">${icon('plus', 'icon--20')}Добавить поездку</button>` })}` })),
    shot('Загрузка', '', phone({ tab: 'trips', content: `${tripsHeader(0)}${tripSkeleton()}` })),
    shot('Ошибка', '', phone({ tab: 'trips', content: `${largeHeader('Поездки')}${errorState()}` })),
  ]) + section('Форма поездки', [
    shot('Новая поездка — пустая', '', phone({ tab: 'trips', content: tripsAll(), overlay: tripSheet({}) })),
    shot('Редактирование — заполнено', '', phone({ tab: 'trips', content: tripsAll(), overlay: tripSheet({ filled: true, edit: true }) })),
    shot('Ошибки валидации', '', phone({ tab: 'trips', content: tripsAll(), overlay: tripSheet({ errors: true }) })),
  ]),
});

/* =========================== TRIP DETAIL =========================== */
const PLACES = [
  { t: 'Большое Алматинское озеро', c: 'view', st: 'want', note: 'Ехать рано утром, вход через пропускной пункт нацпарка', link: '2GIS', g: 'teal', i: 'view' },
  { t: 'Чарынский каньон', c: 'activity', st: 'want', note: 'Целый день, лучше с гидом. Взять воду и кепки', link: 'Google Maps', g: 'coral', i: 'activity' },
  { t: 'Кофейня Nedelka', c: 'food', st: 'want', note: 'Говорят, лучший флэт уайт в городе', link: '2GIS', g: 'sand', i: 'cup' },
  { t: 'Шымбулак', c: 'activity', st: 'been', r: 5, note: 'Канатка до Талгарского перевала. Брать тёплое даже в октябре', link: '2GIS', g: 'sky', i: 'activity' },
  { t: 'Кок-Тобе', c: 'view', st: 'been', r: 4, note: 'Подниматься на закате, обратно пешком по тропе', link: '2GIS', g: 'lilac', i: 'view' },
  { t: 'Navat', c: 'food', st: 'been', r: 4, note: 'Бешбармак и баурсаки — обязательно. Столик лучше бронировать', link: '2GIS', g: 'amber', i: 'food' },
  { t: 'Rixos Almaty', c: 'hotel', st: 'been', r: 5, note: '', link: '2GIS', g: 'rose', i: 'hotel' },
];

export function placeCard(p) {
  return `<article class="card place">${photo(p.g, p.i, 'place__photo')}
<div class="place__body">
<div class="place__top"><h3 class="place__title">${p.t}</h3>${p.link ? `<a class="map-link" href="#" aria-label="Открыть в ${p.link}"><span class="map-link__in">${p.link}${icon('external')}</span></a>` : ''}</div>
<div class="place__meta">${cat(p.c)}<span class="dot-sep">·</span>${badge(p.st === 'been' ? 'been' : 'wantP')}${p.r ? stars(p.r) : ''}</div>
${p.note ? `<p class="place__note">${p.note}</p>` : ''}
</div></article>`;
}

const hero = (id, country, city, st, dates, n) => `<div class="hero">${COVERS[id]}
<div class="hero__nav"><a class="icon-btn" href="trips.html" aria-label="Назад к поездкам">${icon('chevron-left')}</a><button class="icon-btn" aria-label="Действия с поездкой">${icon('more')}</button></div>
<div class="hero__text"><div class="hero__country">${country}</div><h1 class="hero__city">${city}</h1>
<div class="hero__meta">${badge(st, 'badge--on-image')}${dates ? `<span>${dates}</span><span aria-hidden="true">·</span>` : ''}<span>${n ? plural(n, 'место', 'места', 'мест') : 'Пока без мест'}</span></div></div></div>`;
const almatyHero = () => hero('almaty', 'Казахстан', 'Алматы', 'been', '3–5 окт 2026', 7);
const CAT_CHIPS = [['Все', null, 7], ['Еда', 'food', 2], ['Вид', 'view', 2], ['Активность', 'activity', 2], ['Отель', 'hotel', 1], ['Шопинг', 'shop', 0]];
const catChips = (a) => `<div class="mt-3">${chips(CAT_CHIPS, a, a >= 4 ? 360 : 0)}</div>`;
const placesGrouped = (list) => {
  const want = list.filter(p => p.st === 'want'), been = list.filter(p => p.st === 'been');
  return `${want.length ? `<div class="section-label">Хотим <span class="section-label__count">${want.length}</span></div><div class="list">${want.map(placeCard).join('')}</div>` : ''}${been.length ? `<div class="section-label">Были <span class="section-label__count">${been.length}</span></div><div class="list">${been.map(placeCard).join('')}</div>` : ''}`;
};
const placeSkeleton = () => `<div class="list mt-6" aria-busy="true" aria-label="Загрузка">${[1, 2, 3, 4].map(() =>
  `<div class="card place"><div class="sk" style="width:64px;height:64px;border-radius:12px"></div><div class="place__body" style="gap:10px;padding-top:4px"><div class="sk sk-line" style="width:70%;height:16px"></div><div class="sk sk-line" style="width:50%"></div><div class="sk sk-line" style="width:90%"></div></div></div>`).join('')}</div>`;
const chipSkeleton = () => `<div class="chips mt-3" aria-hidden="true">${[56, 70, 64, 110, 80].map(w => `<span class="chip"><span class="sk" style="width:${w}px;height:36px;border-radius:999px"></span></span>`).join('')}</div>`;

const catChoice = (active, error = false) => `<div class="choice-grid" role="radiogroup" aria-label="Категория">${['food', 'view', 'activity', 'hotel', 'shop'].map(k =>
  `<button class="choice" role="radio" aria-pressed="${k === active}" aria-checked="${k === active}">${icon(CATS[k][1])}${CATS[k][0]}</button>`).join('')}</div>`;

function placeForm({ filled = false, been = false, errors = false, edit = false }) {
  const rating = been ? starInput(4) : starInput(0, true);
  return `<div class="form" style="flex:none">
${field({ label: 'Название', req: true, value: filled ? 'Navat' : '', placeholder: 'Например, Кок-Тобе', error: errors ? 'Добавьте название' : '' })}
${fieldWrap('Категория', catChoice(filled ? 'food' : null), { req: true, error: errors ? 'Выберите категорию' : '' })}
${fieldWrap('Статус', formSegment(['Хотим', 'Были'], been ? 1 : 0))}
${fieldWrap('Оценка', rating, { hint: been ? '' : 'Оценку можно поставить, когда отметите «Были»' })}
${field({ label: 'Ссылка на карту', opt: true, type: 'url', mode: 'url', value: errors ? '2gis' : filled ? 'https://2gis.kz/almaty/firm/70000001…' : '', placeholder: 'Ссылка из 2GIS или Google Maps', error: errors ? 'Вставьте полную ссылку, начиная с https://' : '' })}
${field({ label: 'Заметка', opt: true, textarea: true, value: filled ? 'Бешбармак и баурсаки — обязательно. Столик лучше бронировать' : '', placeholder: 'Что заказать, когда идти, с кем' })}
${fieldWrap('Фото', filled ? uploadPreview('amber', 'food') : upload(), { opt: true })}
${edit ? `<button class="btn btn--danger btn--block mt-2">${icon('trash', 'icon--20')}Удалить место</button>` : ''}
</div>`;
}
const placeSheet = (o) => sheet({ title: o.edit ? 'Место' : 'Новое место', body: placeForm(o), footer: `<button class="btn btn--primary btn--block">${o.edit ? 'Сохранить' : 'Добавить'}</button>` });
const placeSheetEnd = (o) => placeSheet(o).replace('class="sheet__body"', 'class="sheet__body" style="overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end"');

const almatyBase = () => `${almatyHero()}${catChips(0)}${placesGrouped(PLACES)}`;

export const tripDetailPage = () => page({
  title: 'Поездка и места',
  intro: 'Обложка на весь верх, поверх — кнопки «Назад» и «…» (редактировать / удалить поездку). Чипы категорий скроллятся горизонтально. Места сгруппированы «Хотим» → «Были». Оценка звёздами показывается только у мест со статусом «Были». Ссылка — пилюля с названием сервиса.',
  body: section('Экран поездки', [
    shot('Все места', 'Алматы, статус «Были»', phone({ tab: 'trips', heroStatus: true, fab: 'Добавить место', content: almatyBase() })),
    shot('Фильтр «Еда»', '', phone({ tab: 'trips', heroStatus: true, fab: 'Добавить место', content: `${almatyHero()}${catChips(1)}${placesGrouped(PLACES.filter(p => p.c === 'food'))}` })),
    shot('Пусто — нет мест', 'Токио, статус «Мечтаем», без дат. Чипы скрыты', phone({ tab: 'trips', heroStatus: true, content: `${hero('tokyo', 'Япония', 'Токио', 'dream', null, 0)}${emptyState({ ic: 'pin', title: 'Пока нет мест', text: 'Добавьте рестораны, виды и отели, которые хотите увидеть в Токио.', action: `<button class="btn btn--primary">${icon('plus', 'icon--20')}Добавить место</button>` })}` })),
    shot('Пусто по фильтру', 'Категория «Шопинг» — 0 мест', phone({ tab: 'trips', heroStatus: true, fab: 'Добавить место', content: `${almatyHero()}${catChips(5)}${emptyState({ quiet: true, ic: 'shop', title: 'В «Шопинге» пусто', text: 'Выберите другую категорию или добавьте место.', action: `<button class="btn btn--sm btn--secondary">Показать все места</button>` })}` })),
    shot('Загрузка', 'Шапка уже известна из списка, грузятся места', phone({ tab: 'trips', heroStatus: true, content: `${almatyHero()}${chipSkeleton()}${placeSkeleton()}` })),
    shot('Ошибка', '', phone({ tab: 'trips', heroStatus: true, content: `${almatyHero()}${errorState('Не получилось загрузить места. Проверьте интернет.')}` })),
    shot('Меню «…»', '', phone({ tab: 'trips', heroStatus: true, content: almatyBase(), overlay: actionSheet({ title: 'Казахстан → Алматы', items: [['Редактировать поездку', 'pencil'], ['Удалить поездку', 'trash', true]] }) })),
    shot('Удаление поездки', 'Предупреждаем, что места тоже удалятся', phone({ tab: 'trips', heroStatus: true, content: almatyBase(), overlay: dialog({ title: 'Удалить поездку?', text: '«Алматы» и все 7 мест в ней удалятся для вас обоих. Это нельзя отменить.', confirm: 'Удалить поездку' }) })),
  ]) + section('Форма места', [
    shot('Новое место — «Хотим»', 'Звёзды неактивны, пока статус «Хотим»', phone({ tab: 'trips', heroStatus: true, content: almatyBase(), overlay: placeSheet({}) })),
    shot('Редактирование — «Были», оценка 4', '', phone({ tab: 'trips', heroStatus: true, content: almatyBase(), overlay: placeSheet({ filled: true, been: true, edit: true }) })),
    shot('Редактирование — низ формы', 'Та же форма, прокручено вниз', phone({ tab: 'trips', heroStatus: true, content: almatyBase(), overlay: placeSheetEnd({ filled: true, been: true, edit: true }) })),
    shot('Ошибки валидации', '', phone({ tab: 'trips', heroStatus: true, content: almatyBase(), overlay: placeSheet({ errors: true }) })),
  ]),
});

/* =========================== TOGETHER =========================== */
const BUCKET = [
  { t: 'Поужинать в Gakku', c: 'restaurant', note: 'Забронировать столик у окна на пятницу', a: 'a' },
  { t: 'Посмотреть «Дюну 3»', c: 'movie', note: 'В IMAX, Kinopark 11 Esentai', a: 'b' },
  { t: 'Прыжок с парашютом', c: 'experience', note: 'Аэродром Байсерке, тандем-прыжок', a: 'b' },
  { t: 'Встретить рассвет на Кок-Жайляу', c: 'experience', note: '', a: 'a' },
  { t: 'Пересмотреть всего «Гарри Поттера»', c: 'movie', note: 'По фильму в выходные, с пледом', a: 'a' },
  { t: 'Собрать пазл на 1000 деталей', c: 'other', note: '', a: 'b' },
];
const BUCKET_DONE = [
  { t: 'Сходить на концерт Димаша', c: 'experience', note: 'Астана Арена, лучший вечер года', a: 'a', d: '14 ноя 2026' },
  { t: 'Поужинать в «Сандыке»', c: 'restaurant', note: '', a: 'b', d: '2 ноя 2026' },
  { t: 'Посмотреть «Интерстеллар» в кино', c: 'movie', note: 'Перевыпуск в IMAX', a: 'b', d: '19 окт 2026' },
];
export function bucketCard(b, done = false) {
  const name = b.a === 'b' ? 'Бекзат' : 'Анель';
  return `<article class="card bucket${done ? ' bucket--done' : ''}">
<button class="check" aria-pressed="${done}" aria-label="${done ? 'Вернуть в «Хотим»' : 'Отметить «Сделали»'}"><span class="check__box">${icon('check')}</span></button>
<div class="bucket__body"><h3 class="bucket__title">${b.t}</h3>${b.note ? `<p class="bucket__note">${b.note}</p>` : ''}
<div class="bucket__foot">${cat(b.c)}${done ? `<span class="author">${b.d}</span>` : `<span class="author">${avatar(b.a)}${name}</span>`}</div></div>
</article>`;
}
const togetherHeader = (active) => `${largeHeader('Вместе', { sub: 'Общие планы Бекзата и Анель', right: `<span class="avatar-pair" aria-hidden="true">${avatar('b', 'md')}${avatar('a', 'md')}</span>` })}${segment([['Хотим', BUCKET.length], ['Сделали', BUCKET_DONE.length]], active, 'Статус')}`;
const togetherWant = (first) => `${togetherHeader(0)}<div class="list mt-4">${(first ? BUCKET.slice(1) : BUCKET).map(b => bucketCard(b)).join('')}</div>`;
const bucketSkeleton = () => `<div class="list mt-4" aria-busy="true" aria-label="Загрузка">${[1, 2, 3, 4, 5].map(() =>
  `<div class="card bucket"><span style="display:flex;justify-content:center"><span class="sk" style="width:28px;height:28px;border-radius:50%"></span></span><div class="bucket__body" style="gap:10px;padding-top:2px"><div class="sk sk-line" style="width:70%;height:16px"></div><div class="sk sk-line" style="width:90%"></div><div class="sk sk-line" style="width:35%"></div></div></div>`).join('')}</div>`;

const BCATS = ['restaurant', 'movie', 'experience', 'other'];
function bucketForm({ filled = false, errors = false, edit = false }) {
  return `<div class="form">
${field({ label: 'Что хотим сделать', req: true, value: filled ? 'Поужинать в Gakku' : '', placeholder: 'Например, прыжок с парашютом', error: errors ? 'Добавьте название' : '' })}
${fieldWrap('Категория', `<div class="choice-grid choice-grid--4" role="radiogroup" aria-label="Категория">${BCATS.map(k => `<button class="choice choice--row" role="radio" aria-pressed="${filled && k === 'restaurant'}" aria-checked="${filled && k === 'restaurant'}">${icon(CATS[k][1], 'icon--20')}${CATS[k][0]}</button>`).join('')}</div>`, { req: true, error: errors ? 'Выберите категорию' : '' })}
${field({ label: 'Заметка', opt: true, textarea: true, value: filled ? 'Забронировать столик у окна на пятницу' : '', placeholder: 'Где, когда, что важно не забыть' })}
${edit ? fieldWrap('Статус', formSegment(['Хотим', 'Сделали'], 0)) : ''}
${edit ? `<button class="btn btn--danger btn--block mt-2">${icon('trash', 'icon--20')}Удалить</button>` : ''}
</div>`;
}
const bucketSheet = (o) => sheet({ title: o.edit ? 'План' : 'Новый план', body: bucketForm(o), footer: `<button class="btn btn--primary btn--block">${o.edit ? 'Сохранить' : 'Добавить'}</button>` });

export const togetherPage = () => page({
  title: 'Вместе',
  intro: 'Общий список планов (bucket list). Кружок слева — отметка «Сделали» в один тап (с тостом «Отменить»). Автор показан аватаром. Во вкладке «Сделали» вместо автора — дата.',
  body: section('Список', [
    shot('Хотим — список', '', phone({ tab: 'together', fab: 'Добавить план', content: togetherWant() })),
    shot('Отметили «Сделали»', 'Карточка уходит из списка, тост с отменой', phone({ tab: 'together', content: togetherWant(true), overlay: toast('«Поужинать в Gakku» — сделали!') })),
    shot('Сделали — список', '', phone({ tab: 'together', fab: 'Добавить план', content: `${togetherHeader(1)}<div class="list mt-4">${BUCKET_DONE.map(b => bucketCard(b, true)).join('')}</div>` })),
    shot('Пусто', '', phone({ tab: 'together', fab: 'Добавить план', content: `${largeHeader('Вместе', { sub: 'Общие планы Бекзата и Анель' })}${segment([['Хотим', 0], ['Сделали', 0]], 0, 'Статус')}${emptyState({ ic: 'heart', title: 'Общих планов пока нет', text: 'Ресторан, фильм или приключение — начните с чего-нибудь одного.', action: `<button class="btn btn--primary">${icon('plus', 'icon--20')}Добавить план</button>` })}` })),
    shot('Загрузка', '', phone({ tab: 'together', content: `${togetherHeader(0)}${bucketSkeleton()}` })),
    shot('Ошибка', '', phone({ tab: 'together', content: `${largeHeader('Вместе', { sub: 'Общие планы Бекзата и Анель' })}${errorState()}` })),
  ]) + section('Форма', [
    shot('Новый план — пустая', '', phone({ tab: 'together', content: togetherWant(), overlay: bucketSheet({}) })),
    shot('Редактирование — заполнено', '', phone({ tab: 'together', content: togetherWant(), overlay: bucketSheet({ filled: true, edit: true }) })),
    shot('Ошибки валидации', '', phone({ tab: 'together', content: togetherWant(), overlay: bucketSheet({ errors: true }) })),
  ]),
});

/* =========================== PROFILE =========================== */
function profile({ uploading = false } = {}) {
  return `${largeHeader('Профиль')}
<div class="profile-head">
<div class="avatar-edit">${avatar('b', 'lg', true)}${uploading ? `<div class="avatar-progress"><span class="spinner" aria-label="Загрузка фото"></span></div>` : ''}<button class="avatar-edit__btn" aria-label="Сменить фото">${icon('camera')}</button></div>
<div class="profile-name">Бекзат</div><div class="profile-mail">bekzat@mail.kz</div>
</div>
<div class="section-label" style="padding-top:0">Аккаунт</div>
<div class="group">
<button class="row"><span class="row__label"><span class="row__title">Имя</span></span><span class="row__value">Бекзат</span>${icon('chevron-right', 'icon-trail')}</button>
<div class="row"><span class="row__label"><span class="row__title">Эл. почта</span></span><span class="row__value">bekzat@mail.kz</span>${icon('lock', 'icon-trail')}</div>
</div>
<div class="section-label">Вместе с</div>
<div class="group"><div class="row">${avatar('a', 'md', true)}<span class="row__label"><span class="row__title">Анель</span><br><span class="row__sub">anel@mail.kz · в Cowishly с 1 дек 2026</span></span></div></div>
<div class="px-4 mt-6"><button class="btn btn--danger btn--block">${icon('logout', 'icon--20')}Выйти</button></div>
<p class="app-version">Cowishly · версия 1.0.0</p>`;
}
const profileSkeleton = () => `${largeHeader('Профиль')}<div class="profile-head" aria-busy="true"><div class="sk" style="width:104px;height:104px;border-radius:50%;margin-bottom:12px"></div><div class="sk sk-line" style="width:120px;height:20px"></div><div class="sk sk-line mt-2" style="width:160px"></div></div>
<div class="group" style="padding:16px;display:flex;flex-direction:column;gap:20px"><div class="sk sk-line" style="width:70%"></div><div class="sk sk-line" style="width:85%"></div></div>
<div class="group mt-6" style="padding:16px;display:flex;gap:12px;align-items:center"><div class="sk" style="width:40px;height:40px;border-radius:50%"></div><div style="flex:1;display:flex;flex-direction:column;gap:8px"><div class="sk sk-line" style="width:40%"></div><div class="sk sk-line" style="width:75%"></div></div></div>`;
const nameSheet = (err = false) => sheet({ auto: true, title: 'Имя', body: `<div class="form">${field({ label: 'Как вас видит Анель', value: err ? '' : 'Бекзат', placeholder: 'Ваше имя', focus: !err, error: err ? 'Имя не может быть пустым' : '', hint: 'До 30 символов' })}</div>`, footer: `<button class="btn btn--primary btn--block">Сохранить</button>` });

export const profilePage = () => page({
  title: 'Профиль',
  intro: 'Аватар (смена через меню), имя (редактируется в шите), почта только для чтения, карточка партнёра. «Выйти» — с подтверждением. Версия приложения мелко внизу.',
  body: section('', [
    shot('Профиль', '', phone({ tab: 'profile', content: profile() })),
    shot('Смена аватара', '', phone({ tab: 'profile', content: profile(), overlay: actionSheet({ title: 'Фото профиля', items: [['Выбрать из галереи', 'image'], ['Сделать фото', 'camera'], ['Удалить фото', 'trash', true]] }) })),
    shot('Аватар загружается', '', phone({ tab: 'profile', content: profile({ uploading: true }) })),
    shot('Редактирование имени', 'Клавиатура не показана; кнопка остаётся видимой над ней', phone({ tab: 'profile', content: profile(), overlay: nameSheet() })),
    shot('Имя — ошибка', '', phone({ tab: 'profile', content: profile(), overlay: nameSheet(true) })),
    shot('Выход — подтверждение', '', phone({ tab: 'profile', content: profile(), overlay: dialog({ ic: 'logout', title: 'Выйти из аккаунта?', text: 'Чтобы вернуться, понадобятся почта и пароль. Данные останутся на месте.', confirm: 'Выйти' }) })),
    shot('Загрузка', '', phone({ tab: 'profile', content: profileSkeleton() })),
    shot('Ошибка', '', phone({ tab: 'profile', content: `${largeHeader('Профиль')}${errorState()}` })),
  ]),
});
