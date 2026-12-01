// Cowishly — общие компоненты макетов. Генерирует статичный HTML.
// Запуск: node design/_build/build.mjs  (без зависимостей)

export const ICONS = {
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-3.7 3.7-6.5 7.5-6.5s6.9 2.8 7.5 6.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  'chevron-left': '<path d="m15 18-6-6 6-6"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  more: '<circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  pin: '<path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  star: '<path d="M11.5 2.9a.6.6 0 0 1 1 0l2.6 5.3 5.8.8a.6.6 0 0 1 .3 1l-4.2 4.1 1 5.8a.6.6 0 0 1-.8.6L12 17.8l-5.2 2.7a.6.6 0 0 1-.8-.6l1-5.8-4.2-4.1a.6.6 0 0 1 .3-1l5.8-.8z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  'check-circle': '<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  'image-plus': '<path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7"/><path d="M16 5h6M19 2v6"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
  pencil: '<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  'cloud-off': '<path d="m2 2 20 20"/><path d="M5.8 5.8A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.3-.2"/><path d="M21.5 16.5A4.5 4.5 0 0 0 17.5 10h-1.8A7 7 0 0 0 9.5 5.2"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
  food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  view: '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/><path d="m4.1 15.3 2.4-.8 1.8 1.2 2-1.4"/>',
  activity: '<circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>',
  hotel: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
  shop: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 7.5h4M3 12h18M3 16.5h4M17 7.5h4M17 16.5h4"/>',
  sparkles: '<path d="M9.9 15.5a2 2 0 0 0-1.4-1.4l-6.1-1.6a.5.5 0 0 1 0-1l6.1-1.6a2 2 0 0 0 1.4-1.4l1.6-6.1a.5.5 0 0 1 1 0l1.6 6.1a2 2 0 0 0 1.4 1.4l6.1 1.6a.5.5 0 0 1 0 1l-6.1 1.6a2 2 0 0 0-1.4 1.4l-1.6 6.1a.5.5 0 0 1-1 0z"/><path d="M20 3v4M22 5h-4"/>',
  other: '<path d="M8.3 10a.7.7 0 0 1-.6-1.1l3.7-6a.7.7 0 0 1 1.2 0l3.7 6a.7.7 0 0 1-.6 1.1z"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><circle cx="17.5" cy="17.5" r="3.5"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="M9.9 9.9a3 3 0 1 0 4.2 4.2"/><path d="M10.7 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a13 13 0 0 1-1.7 2.7"/><path d="M6.6 6.6A13.5 13.5 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="m2 2 20 20"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4.5M12 16h.01"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10z"/>',
  headphones: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  tablet: '<rect x="5" y="2" width="14" height="20" rx="2.5"/><path d="M8 6h8M8 9.5h8M8 13h5"/>',
  shoe: '<path d="M2 15.5V9.8c0-.5.4-.8.9-.7 1.6.3 2.9 1.2 3.8 2.4l2.1-1.2 1.6 1.4 1.7-.9 1.5 1.5c2.8.6 5.6 1.3 7.2 2.4.8.5 1.2 1.3 1.2 2.2v.6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/><path d="M2 15.5h20"/>',
  cup: '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v2M10 2v2M14 2v2"/>',
  bottle: '<rect x="5" y="9" width="14" height="13" rx="3.5"/><path d="M9 9V6h6v3"/><path d="M10 6V3h4v3"/><path d="M9 15h6"/>',
  wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>',
  candle: '<path d="M12 2.5c1 1.6 2 2.7 2 4a2 2 0 0 1-4 0c0-1.3 1-2.4 2-4z"/><rect x="7" y="11" width="10" height="11" rx="2"/><path d="M12 8.5V11"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
  flower: '<circle cx="12" cy="12" r="3"/><path d="M12 9a3 3 0 1 1 3-3M15 12a3 3 0 1 1 3 3M12 15a3 3 0 1 1-3 3M9 12a3 3 0 1 1-3-3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
};

export const sprite = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${
  Object.entries(ICONS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('')
}</defs></svg>`;

export const icon = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/* ---------- Форматирование ---------- */
export const price = (n) => n == null ? '' : `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`;
export const plural = (n, one, few, many) => {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} ${one}`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} ${few}`;
  return `${n} ${many}`;
};

/* ---------- Каркас страницы ---------- */
export function page({ title, intro, body, back = true }) {
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title} — Cowishly · макеты</title>
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="app.css">
</head>
<body>
${sprite()}
<header class="doc-header">
  ${back ? `<a class="doc-header__back" href="index.html">${icon('chevron-left', 'icon--20')}Все экраны</a>` : ''}
  <h1>${title}</h1>
  ${intro ? `<p>${intro}</p>` : ''}
</header>
${body}
</body>
</html>
`;
}

export const section = (title, shots) => `${title ? `<h2 class="doc-section-title">${title}</h2>` : ''}<div class="gallery">${shots.join('\n')}</div>`;

export const shot = (label, note, phoneHtml) => `<figure class="shot"><figcaption class="shot__label">${label}${note ? `<small>${note}</small>` : ''}</figcaption>${phoneHtml}</figure>`;

const STATUS_ICONS = `<span class="statusbar__icons" aria-hidden="true">
<svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
<svg viewBox="0 0 16 12"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .4C5.2.4 2.7 1.5.8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4Zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3A6.8 6.8 0 0 0 8 4c-1.8 0-3.4.7-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3Zm0 3.6c-.5 0-.9.2-1.3.5L8 11.6l1.3-1.7c-.4-.3-.8-.5-1.3-.5Z"/></svg>
<svg viewBox="0 0 27 12"><rect x=".5" y=".5" width="23" height="11" rx="3" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="8" rx="1.8"/><path d="M25 4v4c.8-.3 1.3-1.1 1.3-2S25.8 4.3 25 4Z" opacity=".5"/></svg>
</span>`;

export const statusbar = (light = false, over = false) => `<div class="statusbar${light ? ' statusbar--light' : ''}${over ? ' over-hero' : ''}"><span>9:41</span>${STATUS_ICONS}</div>`;

const TABS = [
  ['wishlist', 'Вишлисты', 'gift', 'wishlist.html'],
  ['trips', 'Поездки', 'plane', 'trips.html'],
  ['together', 'Вместе', 'heart', 'together.html'],
  ['profile', 'Профиль', 'user', 'profile.html'],
];
export const tabbar = (active) => `<nav class="tabbar" aria-label="Разделы">${TABS.map(([k, label, ic, href]) =>
  `<a class="tabbar__item" href="${href}"${k === active ? ' aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></a>`).join('')}</nav>`;

/**
 * Рамка iPhone 390×844.
 * opts: tab (активная вкладка | null), content, overlay (поверх: шит/диалог/тост), fab, light (белый статус-бар), heroStatus, locked
 */
export function phone({ cls = '', tab = null, content = '', overlay = '', fab = false, light = false, heroStatus = false, locked = false }) {
  const screenCls = ['screen', tab ? '' : 'screen--no-tabbar', locked ? 'screen--locked' : ''].filter(Boolean).join(' ');
  return `<div class="phone${cls ? ' ' + cls : ''}">
${heroStatus ? '' : statusbar(light)}
<main class="${screenCls}">${content}</main>
${heroStatus ? statusbar(true, true) : ''}
${fab ? `<button class="fab" aria-label="${fab}">${icon('plus')}</button>` : ''}
${tab ? tabbar(tab) : ''}
${overlay}
<div class="home-indicator" aria-hidden="true"></div>
</div>`;
}

/* ---------- Шапки ---------- */
export const largeHeader = (title, { sub = '', right = '' } = {}) =>
  `<header class="large-header"><div><h1 class="large-header__title">${title}</h1>${sub ? `<p class="large-header__sub">${sub}</p>` : ''}</div>${right}</header>`;

export const segment = (opts, active, label = '') => `<div class="segment" role="group" aria-label="${label}">${opts.map((o, i) => {
  const [text, count] = Array.isArray(o) ? o : [o];
  return `<button class="segment__btn" aria-pressed="${i === active}">${text}${count != null ? ` <span class="segment__count">${count}</span>` : ''}</button>`;
}).join('')}</div>`;

export const chips = (items, active, shift = 0) => `<div class="chips" role="group" aria-label="Фильтр">${items.map((c, i) => {
  const [text, ic, count] = c;
  return `<button class="chip" aria-pressed="${i === active}"${i === 0 && shift ? ` style="margin-left:-${shift}px"` : ''}><span class="chip__in">${ic ? icon(ic) : ''}${text}${count != null ? ` <span class="chip__count">${count}</span>` : ''}</span></button>`;
}).join('')}</div>`;

/* ---------- Мелкие элементы ---------- */
export const BADGE = {
  want: ['want', 'Хочу'], got: ['done', 'Получил'], gotF: ['done', 'Получила'],
  dream: ['dream', 'Мечтаем'], plan: ['plan', 'Планируем'], been: ['done', 'Были'],
  wantP: ['want', 'Хотим'], done: ['done', 'Сделали'],
};
export const badge = (key, extra = '') => { const [k, t] = BADGE[key]; return `<span class="badge badge--${k}${extra ? ' ' + extra : ''}">${t}</span>`; };

const PRIO = { 1: 'Низкий', 2: 'Средний', 3: 'Высокий' };
export const priority = (n, withLabel = false) => `<span class="priority" role="img" aria-label="Приоритет: ${PRIO[n].toLowerCase()}">${[1, 2, 3].map(i => icon('heart', i <= n ? 'is-on' : 'is-off')).join('')}${withLabel ? `<span class="priority__label">${PRIO[n]}</span>` : ''}</span>`;

export const stars = (n) => `<span class="stars" role="img" aria-label="Оценка ${n} из 5">${[1, 2, 3, 4, 5].map(i => icon('star', i <= n ? '' : 'is-off')).join('')}</span>`;

export const CATS = {
  food: ['Еда', 'food'], view: ['Вид', 'view'], activity: ['Активность', 'activity'], hotel: ['Отель', 'hotel'], shop: ['Шопинг', 'shop'],
  restaurant: ['Ресторан', 'food'], movie: ['Фильм', 'film'], experience: ['Опыт', 'sparkles'], other: ['Другое', 'other'],
};
export const cat = (k) => `<span class="cat">${icon(CATS[k][1])}${CATS[k][0]}</span>`;

export const avatar = (who, size = 'sm', photo = false) => {
  const cls = who === 'b' ? (photo ? 'avatar--photo' : 'avatar--b') : (photo ? 'avatar--photo-a' : 'avatar--a');
  const name = who === 'b' ? 'Бекзат' : 'Анель';
  const inner = photo ? '<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true"><circle cx="20" cy="16" r="7.5" fill="rgba(255,255,255,.6)"/><path d="M5 41c1.2-8.5 7.4-13.5 15-13.5S33.8 32.5 35 41z" fill="rgba(255,255,255,.6)"/></svg>' : name[0];
  return `<span class="avatar avatar--${size} ${cls}" role="img" aria-label="${name}">${inner}</span>`;
};

/* ---------- Фото-плейсхолдеры (CSS-градиенты) ---------- */
export const GRAD = {
  graphite: 'linear-gradient(135deg,#E9E6E2 0%,#C9C3BC 100%)',
  ink: 'linear-gradient(135deg,#5B6472 0%,#2F3540 100%)',
  sand: 'linear-gradient(135deg,#F3D9B8 0%,#D9A877 100%)',
  coral: 'linear-gradient(135deg,#F7B9A2 0%,#D9674B 100%)',
  rose: 'linear-gradient(135deg,#F6D3D6 0%,#D98E99 100%)',
  sage: 'linear-gradient(135deg,#CFE2D6 0%,#7FA88F 100%)',
  sky: 'linear-gradient(135deg,#CFE3F3 0%,#7DA7CF 100%)',
  lilac: 'linear-gradient(135deg,#E0DAF4 0%,#9C8ED1 100%)',
  amber: 'linear-gradient(135deg,#FBE2A8 0%,#E3A33B 100%)',
  night: 'linear-gradient(135deg,#6B5B95 0%,#2E2A4A 100%)',
  teal: 'linear-gradient(135deg,#BFE3DE 0%,#4E9A92 100%)',
};
export const photo = (grad, ic, cls = '', muted = false) =>
  `<div class="photo ${cls}${muted ? ' photo--muted' : ''}" style="background:${GRAD[grad]}" role="img" aria-label="Фото">${icon(ic)}</div>`;

/* ---------- Обложки поездок (inline SVG) ---------- */
export const COVERS = {
  istanbul: `<svg class="art" viewBox="0 0 390 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="gIst" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6B48C"/><stop offset=".6" stop-color="#F08A6E"/><stop offset="1" stop-color="#C9566A"/></linearGradient></defs><rect width="390" height="300" fill="url(#gIst)"/><circle cx="290" cy="150" r="38" fill="#FFE2B8" opacity=".85"/><path d="M0 230h40v-20h10v-60l4-12 4 12v60h20v-22a42 42 0 0 1 84 0v-6h6v-30l4-10 4 10v30h4a30 30 0 0 1 56 0h8v-70l4-14 4 14v70h20v-16a24 24 0 0 1 48 0v6h30v-60l4-12 4 12v60h32v100H0z" fill="#5B2A3F" opacity=".92"/><path d="M0 262c60-10 120 6 195-4s140 8 195-2v44H0z" fill="#3E1C2E"/></svg>`,
  tokyo: `<svg class="art" viewBox="0 0 390 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="gTok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9DDF6"/><stop offset="1" stop-color="#F6C7CF"/></linearGradient></defs><rect width="390" height="300" fill="url(#gTok)"/><circle cx="110" cy="96" r="34" fill="#E0574A" opacity=".9"/><path d="M60 260 210 92l28 20 18-6 134 154z" fill="#7C6FA8"/><path d="m210 92-34 38 18-6 14 10 14-12 16 8 10-12-10-4-18 6z" fill="#fff"/><path d="M0 260c80-14 150 6 230-4s110 6 160 0v44H0z" fill="#5E4F8C"/></svg>`,
  almaty: `<svg class="art" viewBox="0 0 390 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="gAlm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFDDF2"/><stop offset="1" stop-color="#E8F1F5"/></linearGradient></defs><rect width="390" height="300" fill="url(#gAlm)"/><path d="m-10 240 90-120 50 50 70-100 90 110 40-40 70 100z" fill="#6E8FB0"/><path d="m80 120-22 30 14-4 8 10 10-12 16 8zm120-70-28 40 16-6 12 12 12-14 14 8z" fill="#fff"/><path d="M0 230c60-30 120-10 190-30s140 10 200-10v110H0z" fill="#5E8A74"/><path d="M0 262c70-16 140 4 210-6s120 4 180-4v48H0z" fill="#3D6652"/></svg>`,
  shymkent: `<svg class="art" viewBox="0 0 390 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="gShy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FCE6B4"/><stop offset="1" stop-color="#F5C98A"/></linearGradient></defs><rect width="390" height="300" fill="url(#gShy)"/><circle cx="300" cy="90" r="30" fill="#FFF4D6"/><path d="M0 210c70-40 130-20 200-34s130 10 190-6v130H0z" fill="#D9A26A"/><path d="M0 250c80-24 150 0 220-12s110 4 170-8v70H0z" fill="#B9773F"/></svg>`,
  tbilisi: `<svg class="art" viewBox="0 0 390 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="gTbi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FB6D9"/><stop offset="1" stop-color="#E9C2B5"/></linearGradient></defs><rect width="390" height="300" fill="url(#gTbi)"/><path d="M0 200c60-50 120-60 190-40s140-10 200-30v170H0z" fill="#8A7A9E"/><path d="M40 250v-34h20v-12h16v46zm60 0v-50h26v50zm40 0v-30h30v30zm150 0v-40h22v-14h14v54z" fill="#5C4C6E"/><path d="M0 260c80-10 160 4 240-4s110 4 150 0v44H0z" fill="#4A3B5A"/></svg>`,
};

/* ---------- Состояния ---------- */
export const emptyState = ({ ic, title, text, action = '', quiet = false }) =>
  `<div class="state"><div class="state__art${quiet ? ' state__art--quiet' : ''}">${icon(ic)}</div><h2 class="state__title">${title}</h2><p class="state__text">${text}</p>${action}</div>`;

export const errorState = (text = 'Проверьте интернет и попробуйте ещё раз.') =>
  `<div class="state" role="alert"><div class="state__art state__art--danger">${icon('cloud-off')}</div><h2 class="state__title">Не удалось загрузить</h2><p class="state__text">${text}</p><button class="btn btn--secondary">${icon('refresh', 'icon--20')}Повторить</button></div>`;

/* ---------- Оверлеи ---------- */
/* Шит-форма: «Отмена · Заголовок · Действие». Главное действие — ТОЛЬКО в шапке справа
   (iOS PWA обрезает fixed-футер / прячет его под клавиатуру). Футера у шитов нет.
   action — 'Добавить' | 'Готово'; saving — показать «Добавляем…/Сохраняем…»; disabled — opacity .45 */
export const sheet = ({ title, left = 'Отмена', action = '', saving = false, disabled = false, body, auto = false }) => {
  const busyLabel = action === 'Готово' ? 'Сохраняем…' : 'Добавляем…';
  const right = action
    ? `<button class="text-btn text-btn--bold"${saving || disabled ? ' disabled' : ''}${saving ? ' aria-busy="true"' : ''}>${saving ? busyLabel : action}</button>`
    : '<span></span>';
  return `<div class="scrim"></div>
<section class="sheet${auto ? ' sheet--auto' : ''}" role="dialog" aria-modal="true" aria-label="${title}">
<div class="sheet__grabber" aria-hidden="true"></div>
<div class="sheet__header"><button class="text-btn"${saving ? ' disabled' : ''}>${left}</button><h2 class="sheet__title">${title}</h2>${right}</div>
<div class="sheet__body">${body}</div>
</section>`;
};

export const dialog = ({ title, text, confirm, cancel = 'Отмена', ic = 'trash' }) => `<div class="scrim"></div>
<div class="dialog-wrap"><div class="dialog" role="alertdialog" aria-modal="true" aria-label="${title}">
<div class="dialog__icon">${icon(ic, 'icon--28')}</div>
<h2 class="dialog__title">${title}</h2><p class="dialog__text">${text}</p>
<div class="dialog__actions"><button class="btn btn--danger-solid btn--block">${confirm}</button><button class="btn btn--neutral btn--block">${cancel}</button></div>
</div></div>`;

export const actionSheet = ({ title, items }) => `<div class="scrim"></div>
<div class="action-sheet" role="dialog" aria-modal="true" aria-label="${title}">
<div class="action-sheet__group"><div class="action-sheet__title">${title}</div>${items.map(([t, ic, danger]) =>
  `<button class="action-sheet__btn${danger ? ' action-sheet__btn--danger' : ''}">${ic ? icon(ic, 'icon--20') : ''}${t}</button>`).join('')}</div>
<div class="action-sheet__group"><button class="action-sheet__btn action-sheet__btn--cancel">Отмена</button></div>
</div>`;

export const toast = (text, action = 'Отменить', ic = 'check-circle') =>
  `<div class="toast" role="status"><span>${icon(ic)}${text}</span>${action ? `<button class="btn btn--sm btn--ghost">${action}</button>` : ''}</div>`;

/* ---------- Поля ---------- */
let fieldSeq = 0;
export function field({ label, req = false, opt = false, value = '', placeholder = '', error = '', hint = '', suffix = '', type = 'text', textarea = false, readonly = false, focus = false, btn = '', mode = '' }) {
  const id = 'f' + (++fieldSeq);
  const lab = `<label class="field__label" for="${id}">${label}${req ? ' <span class="req">*</span>' : ''}${opt ? ' <span class="opt">· необязательно</span>' : ''}</label>`;
  const attrs = `id="${id}" placeholder="${placeholder}"${value ? ` value="${esc(value)}"` : ''}${readonly ? ' readonly' : ''}${mode ? ` inputmode="${mode}"` : ''}${error ? ' aria-invalid="true"' : ''}`;
  let control = textarea
    ? `<textarea class="textarea" id="${id}" placeholder="${placeholder}"${error ? ' aria-invalid="true"' : ''}>${esc(value)}</textarea>`
    : `<input class="input${focus ? ' is-focus' : ''}" type="${type}" ${attrs}>`;
  if (suffix || btn) control = `<div class="input-wrap">${control}${suffix ? `<span class="input-wrap__suffix">${suffix}</span>` : ''}${btn ? `<span class="input-wrap__btn">${btn}</span>` : ''}</div>`;
  return `<div class="field${error ? ' has-error' : ''}">${lab}${control}${error ? `<p class="field__error">${icon('alert')}${error}</p>` : hint ? `<p class="field__hint">${hint}</p>` : ''}</div>`;
}

export const fieldWrap = (label, inner, { req = false, opt = false, hint = '', error = '' } = {}) =>
  `<div class="field${error ? ' has-error' : ''}"><span class="field__label">${label}${req ? ' <span class="req">*</span>' : ''}${opt ? ' <span class="opt">· необязательно</span>' : ''}</span>${inner}${error ? `<p class="field__error">${icon('alert')}${error}</p>` : hint ? `<p class="field__hint">${hint}</p>` : ''}</div>`;

export const formSegment = (opts, active) => `<div class="segment segment--in-form" role="radiogroup">${opts.map((o, i) =>
  `<button class="segment__btn" role="radio" aria-pressed="${i === active}" aria-checked="${i === active}">${o}</button>`).join('')}</div>`;

export const starInput = (n, disabled = false) => `<div class="star-input${disabled ? ' is-disabled' : ''}" role="radiogroup" aria-label="Оценка">${[1, 2, 3, 4, 5].map(i =>
  `<button class="star-input__btn${i <= n ? '' : ' is-off'}" role="radio" aria-checked="${i === n}" aria-label="${i} из 5"${disabled ? ' disabled' : ''}>${icon('star')}</button>`).join('')}</div>`;

export const upload = () => `<button class="upload">${icon('image-plus')}Добавить фото<small>JPEG или HEIC, сожмём до 200 КБ</small></button>`;
export const uploadPreview = (grad, ic, progress = null) => `<div class="upload-preview">${photo(grad, ic)}${progress != null
  ? `<div class="progress">Загружаем фото… ${progress}%<div class="progress__bar"><i style="width:${progress}%"></i></div></div>`
  : `<div class="upload-preview__actions"><button class="btn btn--sm">${icon('camera', 'icon--18')}Заменить</button><button class="btn btn--sm" aria-label="Удалить фото">${icon('trash', 'icon--18')}</button></div>`}</div>`;
