// Сборка макетов Cowishly: node design/_build/build.mjs
// Пишет статичные HTML-файлы в design/. Внешних зависимостей нет.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ICONS, icon, sprite, page, segment, chips, badge, priority, stars, cat, avatar, photo, COVERS,
  emptyState, errorState, sheet, dialog, actionSheet, toast, field, fieldWrap, formSegment, starInput, upload, uploadPreview, tabbar,
} from './lib.mjs';
import { authPage, wishlistPage, wishlistFormPage, wishCard, MY, ANEL, wishSkeleton } from './screens-a.mjs';
import { tripsPage, tripDetailPage, togetherPage, profilePage, tripCard, placeCard, bucketCard, TRIPS } from './screens-b.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const write = (f, s) => { writeFileSync(join(OUT, f), s); console.log('✓', f, (s.length / 1024).toFixed(0) + ' KB'); };

/* =========================== ICON =========================== */
const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#EE8A6B"/>
      <stop offset="1" stop-color="#CC5236"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="#D95F43"/>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <g transform="translate(200 214) scale(26)">
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" fill="#FFFFFF"/>
  </g>
  <path d="M800 118 C812 196 836 220 914 232 C836 244 812 268 800 346 C788 268 764 244 686 232 C764 220 788 196 800 118 Z" fill="#FFF1E8"/>
  <circle cx="246" cy="196" r="26" fill="#FFF1E8" opacity=".75"/>
</svg>
`;

/* =========================== DESIGN SYSTEM =========================== */
const sw = (name, hex, note = '') => `<div class="ds-swatch"><div class="ds-swatch__chip" style="background:var(${name})"></div><div><code>${name}</code><div class="ds-swatch__hex">${hex}</div>${note ? `<div class="ds-swatch__note">${note}</div>` : ''}</div></div>`;
const demo = (title, inner, note = '') => `<div class="ds-demo"><div class="ds-demo__title">${title}</div>${note ? `<p class="ds-demo__note">${note}</p>` : ''}<div class="ds-demo__body">${inner}</div></div>`;
const frame = (h, inner, extra = '') => `<div class="ds-frame" style="height:${h}px;${extra}">${inner}</div>`;

const DS_CSS = `<style>
.ds { max-width: 1100px; margin: 0 auto; padding: 8px 24px 80px; }
.ds h2 { font-size: var(--fs-title-2); line-height: var(--lh-title-2); font-weight: 700; margin: 40px 0 12px; }
.ds .sheet__title { font-size: var(--fs-headline); line-height: var(--lh-headline); font-weight: 600; margin: 0; }
.ds h2 + p { color: var(--color-text-2); font-size: var(--fs-subhead); margin-bottom: 16px; max-width: 720px; }
.ds-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px; }
.ds-swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 12px; }
.ds-swatch { display: flex; gap: 12px; align-items: center; background: var(--color-surface); border-radius: var(--radius-md); padding: 10px; box-shadow: var(--shadow-card); }
.ds-swatch__chip { width: 52px; height: 52px; border-radius: 12px; flex: none; box-shadow: inset 0 0 0 1px rgba(0,0,0,.06); }
.ds-swatch code { font-size: 12px; font-family: ui-monospace, Menlo, monospace; word-break: break-all; }
.ds-swatch__hex { font-size: 13px; color: var(--color-text-2); }
.ds-swatch__note { font-size: 12px; color: var(--color-text-3); line-height: 16px; }
.ds-demo { background: var(--color-surface); border-radius: var(--radius-lg); box-shadow: var(--shadow-card); padding: 16px; min-width: 0; }
.ds-demo__title { font-size: var(--fs-footnote); font-weight: 600; text-transform: uppercase; letter-spacing: .4px; color: var(--color-text-2); }
.ds-demo__note { font-size: var(--fs-footnote); line-height: var(--lh-footnote); color: var(--color-text-2); margin-top: 4px; }
.ds-demo__body { margin-top: 12px; display: flex; flex-direction: column; gap: 12px; align-items: flex-start; }
.ds-demo__body > .list, .ds-demo__body > .card, .ds-demo__body > .ds-frame, .ds-demo__body > .field, .ds-demo__body > .segment, .ds-demo__body > .chips, .ds-demo__body > .btn--block { align-self: stretch; }
.ds-demo__body .list, .ds-demo__body .segment, .ds-demo__body .chips { margin-left: 0; margin-right: 0; padding-left: 0; padding-right: 0; }
.ds-frame { --safe-top: 0px; --safe-bottom: 34px; position: relative; overflow: hidden; border-radius: var(--radius-md); background: var(--color-bg); border: 1px solid var(--color-border); width: 100%; }
.ds-frame .home-indicator { bottom: 8px; }
.ds-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.ds-type { display: flex; flex-direction: column; gap: 10px; }
.ds-type div { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.ds-type code, .ds-meta { font-size: 12px; color: var(--color-text-3); font-family: ui-monospace, Menlo, monospace; }
.ds-space { display: flex; align-items: center; gap: 12px; font-size: 13px; }
.ds-space i { display: block; height: 16px; background: var(--color-accent); border-radius: 4px; opacity: .8; }
.ds-radius { width: 72px; height: 72px; background: var(--color-accent-soft); border: 1.5px solid var(--color-accent); }
.ds-shadow { width: 120px; height: 72px; background: var(--color-surface); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; font-size: 12px; color: var(--color-text-2); }
.ds-icons { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 8px; }
.ds-icons div { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 12px 4px; background: var(--color-surface); border-radius: var(--radius-sm); font-size: 11px; color: var(--color-text-2); text-align: center; word-break: break-all; }
.ds-appicon { display: flex; gap: 24px; align-items: flex-end; flex-wrap: wrap; }
.ds-appicon figure { margin: 0; text-align: center; font-size: 13px; color: var(--color-text-2); }
.ds-appicon img { display: block; margin-bottom: 8px; }
.ds-home { width: 100%; max-width: 320px; border-radius: 24px; padding: 24px; background: linear-gradient(160deg, #A8C3D9, #E7C7B9); display: grid; grid-template-columns: repeat(4, 60px); justify-content: space-between; gap: 18px 0; }
.ds-home span { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 11px; color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.3); }
.ds-home i { width: 60px; height: 60px; border-radius: 14px; background: rgba(255,255,255,.45); display: block; }
.ds-home img { width: 60px; height: 60px; border-radius: 14px; }
@media (max-width: 440px) { .ds { padding: 4px 16px 64px; } .ds-grid { grid-template-columns: 1fr; } .ds-demo { padding: 12px; } }
</style>`;

const designSystem = () => {
  const colors = [
    ['Основа', [['--color-bg', '#FAF6F1', 'фон экранов'], ['--color-surface', '#FFFFFF', 'карточки, шиты'], ['--color-surface-2', '#F5EFE8', 'поля ввода'], ['--color-surface-3', '#EDE5DC', 'скелетон, трек сегмента'], ['--color-border', '#EBE2D8', 'разделители'], ['--color-border-strong', '#D8CBBE', 'чекбокс, пунктир']]],
    ['Текст', [['--color-text', '#2B2420', 'основной'], ['--color-text-2', '#6E625A', 'вторичный'], ['--color-text-3', '#9A8E85', 'плейсхолдер, неактивное']]],
    ['Акцент — коралл', [['--color-accent', '#D95F43', 'CTA, активная вкладка'], ['--color-accent-pressed', '#BF4E34', 'нажатие'], ['--color-accent-soft', '#FBE9E3', 'вторичная кнопка'], ['--color-accent-ink', '#A8432B', 'текст на soft']]],
    ['Вторичный — шалфей', [['--color-sage', '#5E8A74', 'готово, Анель'], ['--color-sage-soft', '#E4EFE8', 'бейдж «Были»'], ['--color-sage-ink', '#3D6652', 'текст на soft']]],
    ['Статусы и семантика', [['--color-lilac-soft', '#EEEAF8', '«Мечтаем»'], ['--color-lilac-ink', '#5A4A9E', ''], ['--color-amber-soft', '#FBF0DA', '«Планируем»'], ['--color-amber-ink', '#8A5B0A', ''], ['--color-danger', '#C8392F', 'удаление'], ['--color-danger-soft', '#FBE6E3', 'ошибка поля'], ['--color-danger-ink', '#A32C23', 'текст ошибки'], ['--color-star', '#F0A53A', 'звёзды'], ['--color-toast', '#2B2420', 'тост']]],
  ];
  const type = [
    ['Large Title', 'large-title', 700, 'Вишлисты'], ['Title 1', 'title-1', 700, 'Стамбул'], ['Title 2', 'title-2', 700, 'Бекзат'],
    ['Title 3', 'title-3', 600, 'Здесь пока пусто'], ['Headline', 'headline', 600, 'AirPods Pro 2'], ['Body', 'body', 400, 'Поле ввода, основной текст'],
    ['Callout', 'callout', 400, 'Минимум для полей — 16 px'], ['Subhead', 'subhead', 400, 'Заметка к месту, чипы'], ['Footnote', 'footnote', 600, 'ПОДПИСЬ ПОЛЯ, мета'],
    ['Caption', 'caption', 600, 'Бейдж «Хочу»'], ['Tab', 'tab', 600, 'Подпись вкладки'],
  ];
  const spaces = [1, 2, 3, 4, 5, 6, 8, 10, 12];
  const radii = [['xs', 8], ['sm', 12], ['md', 16], ['lg', 20], ['xl', 28], ['full', 999]];

  const body = `${DS_CSS}<div class="ds">
<h2>Цвета</h2><p>Тёплая нейтральная база + один акцент (коралл) + спокойный шалфей для «готово/получено/были». Лиловый и янтарный — только для статусов поездок.</p>
${colors.map(([g, list]) => `<h3 class="ds-demo__title" style="margin:16px 0 8px">${g}</h3><div class="ds-swatches">${list.map(c => sw(...c)).join('')}</div>`).join('')}

<h2>Типографика</h2><p>Системный шрифт (SF Pro на iPhone), шкала iOS. Все поля ввода — 17 px (не меньше 16 px, иначе iOS зумит).</p>
<div class="ds-demo"><div class="ds-type">${type.map(([n, k, w, s]) => `<div><span style="font-size:var(--fs-${k});line-height:var(--lh-${k});font-weight:${w}">${s}</span><code>${n} · --fs-${k} · ${w}</code></div>`).join('')}</div></div>

<h2>Отступы, радиусы, тени</h2><p>Сетка 4 pt. Горизонтальный отступ экрана — 16 px, внутри шита — 20 px, между карточками — 12 px.</p>
<div class="ds-grid">
${demo('Отступы', `<div style="display:flex;flex-direction:column;gap:8px">${spaces.map(n => `<div class="ds-space"><code class="ds-meta" style="width:76px">--space-${n}</code><i style="width:calc(var(--space-${n}) * 2)"></i>${n * 4} px</div>`).join('')}</div>`)}
${demo('Радиусы', `<div class="ds-row" style="gap:16px">${radii.map(([k, v]) => `<div style="text-align:center"><div class="ds-radius" style="border-radius:var(--radius-${k})"></div><div class="ds-meta" style="margin-top:6px">${k} · ${v === 999 ? 'pill' : v + ' px'}</div></div>`).join('')}</div>`)}
${demo('Тени', `<div class="ds-row" style="gap:20px;padding:8px">${['card', 'raised', 'segment'].map(k => `<div class="ds-shadow" style="box-shadow:var(--shadow-${k})">--shadow-${k}</div>`).join('')}<div class="ds-shadow" style="box-shadow:var(--shadow-fab);background:var(--color-accent);color:#fff;border-radius:999px;width:72px">fab</div></div>`)}
</div>

<h2>Иконки</h2><p>Inline SVG, outline, 24×24, stroke 1.75, скруглённые концы. Цвет — currentColor. Внешних библиотек нет.</p>
<div class="ds-icons">${Object.keys(ICONS).map(k => `<div>${icon(k)}<span>${k}</span></div>`).join('')}</div>

<h2>Иконка приложения</h2><p>Файл <code>design/icon.svg</code>: квадрат без прозрачности (iOS сам скругляет углы). Белое сердце + искра «желания» на коралловом градиенте. Для <code>apple-touch-icon</code> экспортируется в PNG 180×180.</p>
<div class="ds-grid">${demo('Размеры', `<div class="ds-appicon"><figure><img src="icon.svg" width="180" height="180" alt="Иконка Cowishly 180 px" style="border-radius:40px">180 px</figure><figure><img src="icon.svg" width="60" height="60" alt="Иконка Cowishly 60 px" style="border-radius:14px">60 px</figure><figure><img src="icon.svg" width="40" height="40" alt="" style="border-radius:9px">40 px</figure></div>`)}
${demo('На экране «Домой»', `<div class="ds-home"><span><i></i>Фото</span><span><i></i>Kaspi</span><span><img src="icon.svg" alt="">Cowishly</span><span><i></i>2GIS</span><span><i></i>Карты</span><span><i></i>Заметки</span><span><i></i>Музыка</span><span><i></i>Погода</span></div>`)}</div>

<h2>Навигация</h2>
<div class="ds-grid">
${demo('Таб-бар', frame(83, tabbar('wishlist') + '<div class="home-indicator"></div>'), '49 px + safe-area снизу (34 px на iPhone с home indicator). Активная вкладка — коралл, иконка жирнее. Фон белый 92% + blur.')}
${demo('Шапка экрана', frame(150, `<div style="padding-top:12px"><header class="large-header"><div><h1 class="large-header__title">Поездки</h1></div></header><div class="navbar"><a class="back-btn" href="#">${icon('chevron-left')}Поездки</a><span class="navbar__title">Алматы</span><span class="navbar__right"><button class="icon-btn" aria-label="Ещё">${icon('more')}</button></span></div></div>`), 'Large Title 34 px на корневых экранах. Навбар 44 px с «Назад» — для вложенных (в поездке он лежит поверх обложки).')}
${demo('Сегмент «Мой / Анель»', `${segment(['Мой', 'Анель'], 0, 'Чей список')}${segment([['Хотим', 6], ['Сделали', 3]], 1, 'Статус')}`, 'Трек surface-3, активный — белая «таблетка» с тенью. Кнопки 44 px.')}
${demo('Фильтр-чипы', `${chips([['Все', null, 7], ['Еда', 'food', 2], ['Вид', 'view', 2], ['Активность', 'activity', 2], ['Отель', 'hotel', 1], ['Шопинг', 'shop', 0]], 0)}`, 'Видимая пилюля 36 px, тап-зона 44 px. Выбранный — тёмный (не коралл), чтобы не спорить с кнопками действия. Скролл по горизонтали.')}
</div>

<h2>Кнопки</h2>
<div class="ds-grid">
${demo('Варианты', `<button class="btn btn--primary btn--block">Добавить</button><button class="btn btn--secondary btn--block">${icon('gift', 'icon--20')}Беру на себя</button><button class="btn btn--ghost">Зарегистрироваться</button><button class="btn btn--danger btn--block">${icon('trash', 'icon--20')}Удалить желание</button><button class="btn btn--danger-solid btn--block">Удалить</button><button class="btn btn--neutral btn--block">Отмена</button>`, 'Высота 50 px (основная) / 44 px (компактная), форма — «пилюля». Primary — одно главное действие на экране.')}
${demo('Состояния', `<button class="btn btn--primary btn--block">Обычная</button><button class="btn btn--primary btn--block" style="background:var(--color-accent-pressed);transform:scale(.98)">Нажата</button><button class="btn btn--primary btn--block is-loading"><span class="spinner" aria-hidden="true"></span>Сохраняем…</button><button class="btn btn--primary btn--block" disabled>Неактивна</button><div class="ds-row"><button class="btn btn--sm btn--secondary">Компактная 44</button><button class="icon-btn icon-btn--tinted" aria-label="Ссылка">${icon('external', 'icon--20')}</button><button class="icon-btn" aria-label="Ещё">${icon('more')}</button></div>`)}
${demo('FAB «+»', frame(190, `<button class="fab" aria-label="Добавить">${icon('plus')}</button>${tabbar('trips')}<div class="home-indicator"></div>`), '56 px, справа, на 16 px выше таб-бара. Есть только там, где можно добавлять (нет в списке Анель).')}
</div>

<h2>Поля ввода</h2>
<div class="ds-grid">
${demo('Поле', `${field({ label: 'Название', req: true, placeholder: 'Например, AirPods Pro 2' })}${field({ label: 'Название', req: true, value: 'AirPods Pro 2', focus: true })}${field({ label: 'Цена', opt: true, value: '129 990', suffix: '₸', mode: 'numeric' })}`, 'Высота 50 px, шрифт 17 px, фон surface-2, фокус — коралловая рамка + мягкое кольцо.')}
${demo('Ошибка, textarea, select', `${field({ label: 'Ссылка', value: 'kaspi kz/shop', error: 'Ссылка должна начинаться с https://' })}${field({ label: 'Заметка', textarea: true, placeholder: 'Что заказать, когда идти, с кем' })}<div class="field" style="align-self:stretch"><label class="field__label" for="dsSel">Категория</label><select class="select" id="dsSel"><option>Ресторан</option><option>Фильм</option><option>Опыт</option><option>Другое</option></select><p class="field__hint">Нативный select — запасной вариант; в формах используем плитки</p></div>`)}
${demo('Выбор в форме', `${fieldWrap('Статус', formSegment(['Мечтаем', 'Планируем', 'Были'], 1))}${fieldWrap('Категория', `<div class="choice-grid" role="radiogroup">${[['food', 'Еда'], ['view', 'Вид'], ['activity', 'Активность'], ['hotel', 'Отель'], ['shop', 'Шопинг']].map(([i, t], n) => `<button class="choice" aria-pressed="${n === 0}">${icon(i)}${t}</button>`).join('')}</div>`)}${fieldWrap('Оценка', starInput(4))}${fieldWrap('Оценка (статус «Хотим»)', starInput(0, true), { hint: 'Оценку можно поставить, когда отметите «Были»' })}`)}
${demo('Фото', `${upload()}<div style="align-self:stretch">${uploadPreview('graphite', 'headphones')}</div><div style="align-self:stretch">${uploadPreview('graphite', 'headphones', 64)}</div>`, 'Пусто → превью с «Заменить / удалить» → загрузка с прогрессом.')}
</div>

<h2>Статусы, приоритет, оценка</h2>
<div class="ds-grid">
${demo('Бейджи статусов', `<div class="ds-row">${badge('want')}${badge('got')}</div><div class="ds-meta">Желание: хочу / получил</div><div class="ds-row">${badge('dream')}${badge('plan')}${badge('been')}</div><div class="ds-meta">Поездка: мечтаем / планируем / были</div><div class="ds-row">${badge('wantP')}${badge('been')}</div><div class="ds-meta">Место: хотим / были</div><div class="ds-row">${badge('wantP')}${badge('done')}</div><div class="ds-meta">Вместе: хотим / сделали</div>`, 'Правило: «ещё не сделано» — коралл, «сделано» — шалфей.')}
${demo('Приоритет 1–3', `${priority(1, true)}${priority(2, true)}${priority(3, true)}`, 'Сердечки: залитые = уровень. В форме — сегмент «Низкий / Средний / Высокий».')}
${demo('Звёзды 1–5', `${stars(5)}${stars(4)}${stars(2)}`, 'Только для статуса «Были». В карточке 16 px, в форме 30 px (тап-зона 44).')}
${demo('Категории', `<div class="ds-row">${['food', 'view', 'activity', 'hotel', 'shop'].map(cat).join('')}</div><div class="ds-row">${['restaurant', 'movie', 'experience', 'other'].map(cat).join('')}</div>`, 'Иконка + подпись, вторичный цвет. Без цветового кодирования, чтобы не было «радуги».')}
</div>

<h2>Аватары и фото</h2>
<div class="ds-grid">
${demo('Аватар', `<div class="ds-row" style="gap:16px">${avatar('b', 'lg', true)}${avatar('b', 'md')}${avatar('a', 'md')}${avatar('b', 'sm')}${avatar('a', 'sm')}<span class="avatar-pair">${avatar('b', 'md')}${avatar('a', 'md')}</span></div>`, 'Без фото — инициал: Бекзат на коралле, Анель на шалфее. Размеры 104 / 40 / 24.')}
${demo('Плейсхолдер фото', `<div class="ds-row">${photo('graphite', 'headphones', 'wish__photo')}${photo('rose', 'bottle', 'wish__photo')}<div class="photo photo--empty wish__photo">${icon('image')}</div>${photo('teal', 'cup', 'wish__photo', true)}</div>`, 'Нет фото — светлая плашка с иконкой. Полученное — обесцвечено.')}
</div>

<h2>Карточки</h2>
<div class="ds-grid">
${demo('Желание — мой список', `<div class="list">${wishCard(MY[0])}</div>`, 'Никаких признаков брони.')}
${demo('Желание — список Анель', `<div class="list">${wishCard(ANEL[1], 'partner')}${wishCard(ANEL[0], 'partner')}</div>`)}
${demo('Поездка', `<div class="list">${tripCard(TRIPS[0])}</div>`)}
${demo('Место', `<div class="list">${placeCard({ t: 'Navat', c: 'food', st: 'been', r: 4, note: 'Бешбармак и баурсаки — обязательно', link: '2GIS', g: 'amber', i: 'food' })}${placeCard({ t: 'Чарынский каньон', c: 'activity', st: 'want', note: 'Целый день, лучше с гидом', link: 'Google Maps', g: 'coral', i: 'activity' })}</div>`)}
${demo('Вместе', `<div class="list">${bucketCard({ t: 'Посмотреть «Дюну 3»', c: 'movie', note: 'В IMAX, Kinopark 11 Esentai', a: 'b' })}${bucketCard({ t: 'Поужинать в «Сандыке»', c: 'restaurant', note: '', a: 'b', d: '2 ноя 2026' }, true)}</div>`)}
</div>

<h2>Состояния</h2>
<div class="ds-grid">
${demo('Пустое состояние', emptyState({ ic: 'gift', title: 'Здесь пока пусто', text: 'Добавьте первое желание — Анель увидит его у себя.', action: `<button class="btn btn--primary">${icon('plus', 'icon--20')}Добавить желание</button>` }))}
${demo('Ошибка с «Повторить»', errorState())}
${demo('Скелетон', `<div style="align-self:stretch">${wishSkeleton(2).replace('list mt-6', 'list')}</div>`, 'Повторяет форму карточек, мерцание 1.4 с; при reduce motion — без анимации.')}
</div>

<h2>Оверлеи</h2>
<div class="ds-grid">
${demo('Bottom sheet — форма', frame(560, sheet({ title: 'Новый план', action: 'Добавить', body: `<div class="form">${field({ label: 'Что хотим сделать', req: true, placeholder: 'Например, прыжок с парашютом' })}${field({ label: 'Заметка', opt: true, textarea: true, placeholder: 'Где, когда, что важно не забыть' })}</div>` }).replace('class="sheet"', 'class="sheet" style="top:24px"') + '<div class="home-indicator"></div>'), 'Радиус 28 сверху, «ручка», шапка «Отмена · Заголовок · Добавить». Главное действие формы — <b>только в шапке справа</b> (text-btn, accent, 600): «Добавить» для новой записи, «Готово» при редактировании. <b>Никогда не в футере</b>: в iOS PWA закреплённый снизу футер обрезается и уходит под клавиатуру. Тело скроллится, нижний отступ тела — safe-area + 24. «Удалить …» (danger) — последним элементом тела, только при редактировании.')}
${demo('Шапка шита — состояния', `<div style="align-self:stretch;display:flex;flex-direction:column;gap:12px">${[['Новое желание', 'Добавить', false, false], ['Желание', 'Готово', false, false], ['Новый план', 'Добавить', true, false], ['Желание', 'Готово', true, false], ['Новое место', 'Добавить', false, true]].map(([t, a, saving, dis]) => `<div class="sheet__header" style="background:var(--color-surface);border-radius:16px;box-shadow:var(--shadow-card)"><button class="text-btn"${saving ? ' disabled' : ''}>Отмена</button><h2 class="sheet__title">${t}</h2><button class="text-btn text-btn--bold"${saving || dis ? ' disabled' : ''}>${saving ? (a === 'Готово' ? 'Сохраняем…' : 'Добавляем…') : a}</button></div>`).join('')}</div>`, 'Обычное · редактирование · сохранение («Добавляем…» / «Сохраняем…», обе кнопки неактивны) · неактивно (opacity .45, например пока грузится фото). Заголовок 17/600 в одну строку, при нехватке места — многоточие; кнопки не сжимаются.')}
${demo('Диалог удаления', frame(400, dialog({ title: 'Удалить желание?', text: '«AirPods Pro 2» исчезнет из вашего списка. Это действие нельзя отменить.', confirm: 'Удалить' })))}
${demo('Action sheet', frame(330, actionSheet({ title: 'Фото профиля', items: [['Выбрать из галереи', 'image'], ['Сделать фото', 'camera'], ['Удалить фото', 'trash', true]] }) + '<div class="home-indicator"></div>'))}
${demo('Тост', frame(170, toast('«Поужинать в Gakku» — сделали!') + tabbar('together') + '<div class="home-indicator"></div>'), 'Тёмный, над таб-баром, 4–5 с, с действием «Отменить».')}
</div>
</div>`;
  return page({ title: 'Дизайн-система', intro: 'Токены — в <code>design/tokens.css</code> (CSS custom properties), компоненты — в <code>design/app.css</code>. Статус: утверждено пользователем 2026-12-01; 2026-12-01 — главное действие шита перенесено в шапку.', body });
};

/* =========================== INDEX =========================== */
const IDX = [
  ['Основа', [['design-system.html', 'Дизайн-система', 'Токены, иконки, иконка приложения, все компоненты']]],
  ['Вход', [['auth.html', 'Вход и регистрация', 'Вход · идёт вход · ошибка · регистрация пустая / заполненная / ошибки · регистрация закрыта']]],
  ['Вишлисты', [['wishlist.html', 'Списки «Мой / Анель»', 'Мой: список · пусто · загрузка · ошибка. Анель: список с бронью · тост «Беру на себя» · пусто · загрузка · ошибка'], ['wishlist-form.html', 'Форма желания', 'Пустая · загрузка фото · заполненная · ошибки · удаление']]],
  ['Поездки', [['trips.html', 'Список поездок + форма', 'Все (группы) · фильтр · пусто · загрузка · ошибка · форма пустая / заполненная / ошибки'], ['trip-detail.html', 'Поездка и места', 'Все места · фильтр · нет мест · пусто по фильтру · загрузка · ошибка · меню · удаление · форма места «Хотим» / «Были» / низ формы / ошибки']]],
  ['Вместе', [['together.html', 'Общий список', 'Хотим · отметка «Сделали» с тостом · Сделали · пусто · загрузка · ошибка · форма пустая / заполненная / ошибки']]],
  ['Профиль', [['profile.html', 'Профиль', 'Профиль · смена аватара · загрузка аватара · имя / ошибка · выход · загрузка · ошибка']]],
];
const INDEX_CSS = `<style>
.idx { max-width: 760px; margin: 0 auto; padding: 0 24px 64px; }
.idx h2 { font-size: var(--fs-footnote); text-transform: uppercase; letter-spacing: .4px; color: var(--color-text-2); margin: 28px 0 8px 4px; }
.idx a { display: flex; align-items: center; gap: 14px; padding: 14px 12px 14px 16px; min-height: 64px; }
.idx a + a { border-top: 0.5px solid var(--color-border); }
.idx strong { display: block; font-size: var(--fs-headline); }
.idx span.d { display: block; font-size: var(--fs-footnote); line-height: var(--lh-footnote); color: var(--color-text-2); margin-top: 2px; }
.idx .icon-trail { color: var(--color-text-3); margin-left: auto; }
.idx-hero { display: flex; align-items: center; gap: 16px; margin-top: 8px; }
.idx-hero img { width: 64px; height: 64px; border-radius: 16px; box-shadow: var(--shadow-raised); }
.idx .note { font-size: var(--fs-footnote); color: var(--color-text-2); margin-top: 24px; line-height: var(--lh-footnote); }
@media (max-width: 440px) { .idx { padding: 0 16px 48px; } }
</style>`;
const indexPage = () => page({
  back: false, title: 'Cowishly — макеты', intro: 'Этап 1: дизайн-система и все экраны. Эталон iPhone 390×844, светлая тема. Каждый экран показан во всех состояниях; рамки идут рядом на компьютере и друг под другом на телефоне.',
  body: `${INDEX_CSS}<div class="idx"><div class="idx-hero"><img src="icon.svg" alt="Иконка Cowishly"><div><strong style="font-size:var(--fs-title-3)">Cowishly</strong><span class="d">Статус: утверждено 2026-12-01</span></div></div>
${IDX.map(([g, items]) => `<h2>${g}</h2><div class="group" style="margin:0">${items.map(([href, t, d]) => `<a href="${href}"><span><strong>${t}</strong><span class="d">${d}</span></span>${icon('chevron-right', 'icon-trail')}</a>`).join('')}</div>`).join('')}
<p class="note">Макеты — статичный HTML, открываются офлайн. Исходник генератора: <code>design/_build/</code> (<code>node design/_build/build.mjs</code>).</p></div>`,
});

write('icon.svg', ICON_SVG);
write('index.html', indexPage());
write('design-system.html', designSystem());
write('auth.html', authPage());
write('wishlist.html', wishlistPage());
write('wishlist-form.html', wishlistFormPage());
write('trips.html', tripsPage());
write('trip-detail.html', tripDetailPage());
write('together.html', togetherPage());
write('profile.html', profilePage());
