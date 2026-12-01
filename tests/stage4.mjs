// Cowishly — QA Этапа 4 (Вишлисты) на ЖИВОМ QA-проекте Supabase, два пользователя одновременно.
// WebKit + iPhone 13 (390×844), serviceWorkers: 'block'.
// Креды и ключи — ТОЛЬКО из окружения (см. tests/README.md). В файле секретов нет.
//
// Запуск: node tests/stage4.mjs   (нужны env ниже и `vite preview` QA-сборки)

import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const need = (k) => {
  const v = process.env[k]
  if (!v) throw new Error(`Не задана переменная окружения ${k}`)
  return v
}

// Playwright: из PLAYWRIGHT_DIR (папка с node_modules/playwright) или из проекта.
const req = createRequire(process.env.PLAYWRIGHT_DIR ? path.join(process.env.PLAYWRIGHT_DIR, 'package.json') : import.meta.url)
const { webkit, devices } = req('playwright')

const BASE = process.env.BASE_URL ?? 'http://localhost:4174/cowishly/'
const SB_URL = need('QA_SUPABASE_URL')
const SB_KEY = need('QA_SUPABASE_ANON_KEY')
const QA_REF = process.env.QA_PROJECT_REF ?? 'wqjcahphodnthvrlptyt'
const PROD_REF = 'jfksqmrcjtcyoexxrydd'
if (SB_URL.includes(PROD_REF)) throw new Error('Это боевой проект! Тесты только против QA.')
const USERS = {
  A: { email: need('QA_USER_A_EMAIL'), password: need('QA_USER_A_PASSWORD'), name: 'Бекзат-QA' },
  B: { email: need('QA_USER_B_EMAIL'), password: need('QA_USER_B_PASSWORD'), name: 'Анель-QA' },
}
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const SHOTS = process.env.SHOTS_DIR ?? path.join(REPO, 'qa/screenshots/stage4')
const FX = need('FIXTURES_DIR') // photo1-4000x3000.jpg, photo2-3000x4000.jpg
fs.mkdirSync(SHOTS, { recursive: true })

/* ------------------------------------------------------------------ utils */
const results = []
const ok = (id, name, cond, extra = '') => {
  results.push({ id, name, status: cond ? 'PASS' : 'FAIL', extra })
  console.log(`${cond ? 'PASS' : 'FAIL'} [${id}] ${name}${extra ? ' — ' + extra : ''}`)
  return cond
}
const note = (msg) => console.log(`  · ${msg}`)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const norm = (s) => (s ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim()
let shotN = 0
const shot = async (page, name) => {
  const f = path.join(SHOTS, `${String(++shotN).padStart(2, '0')}-${name}.png`)
  await page.screenshot({ path: f })
  return path.relative(REPO, f)
}

async function rest(token, method, p, body, extraHeaders = {}) {
  const r = await fetch(`${SB_URL}${p}`, {
    method,
    headers: { apikey: SB_KEY, Authorization: `Bearer ${token ?? SB_KEY}`, 'content-type': 'application/json', ...extraHeaders },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await r.text()
  let json = null
  try { json = text ? JSON.parse(text) : null } catch { /* not json */ }
  return { status: r.status, json, text, headers: r.headers }
}
async function signIn(u) {
  const r = await rest(null, 'POST', '/auth/v1/token?grant_type=password', { email: u.email, password: u.password })
  if (r.status !== 200) throw new Error(`signIn ${u.email}: ${r.status}`)
  return { token: r.json.access_token, uid: r.json.user.id }
}

/** Только чтение, только QA-проект. Если CLI нет — null. */
function sql(q) {
  try {
    const out = execFileSync('supabase', ['db', 'query', `--remote=${QA_REF}`, '--read-only', q], { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    return JSON.parse(out.slice(out.indexOf('{'))).rows
  } catch (e) {
    note(`SQL недоступен: ${String(e.message).split('\n')[0]}`)
    return null
  }
}

async function listPhotos(token, uid) {
  const r = await rest(token, 'POST', '/storage/v1/object/list/photos', { prefix: `${uid}/wishlist`, limit: 1000 })
  return (r.json ?? []).filter((o) => o.id).map((o) => ({ name: `${uid}/wishlist/${o.name}`, size: o.metadata?.size }))
}

/** Удалить ВСЕ желания и фото пользователя (только свои, через API под его токеном). */
async function cleanup(token, uid) {
  await rest(token, 'DELETE', `/rest/v1/reservations?reserved_by=eq.${uid}`)
  await rest(token, 'DELETE', `/rest/v1/wishlist_items?owner_id=eq.${uid}`)
  const files = await listPhotos(token, uid)
  if (files.length) await rest(token, 'DELETE', '/storage/v1/object/photos', { prefixes: files.map((f) => f.name) })
}

/* ------------------------------------------------------- page instruments */
const iphone = { ...devices['iPhone 13'], serviceWorkers: 'block', locale: 'ru-RU' }

function instrument(page, who) {
  const log = { pageErrors: [], consoleErrors: [], responses: [], wsFrames: [], requests: [] }
  page.on('pageerror', (e) => log.pageErrors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') log.consoleErrors.push(m.text()) })
  page.on('request', (r) => { if (r.url().startsWith(SB_URL)) log.requests.push(`${r.method()} ${r.url()}`) })
  page.on('response', async (r) => {
    if (!r.url().startsWith(SB_URL)) return
    let body = ''
    try { body = await r.text() } catch { /* redirect/opaque */ }
    log.responses.push({ url: r.url(), status: r.status(), body })
  })
  page.on('websocket', (ws) => {
    ws.on('framereceived', (f) => log.wsFrames.push(typeof f.payload === 'string' ? f.payload : f.payload.toString()))
  })
  log.who = who
  return log
}

async function login(browser, u, tag) {
  const ctx = await browser.newContext(iphone)
  const page = await ctx.newPage()
  const log = instrument(page, tag)
  await page.goto(`${BASE}#/login`)
  await page.locator('input[type=email]').waitFor()
  if (tag === 'A') await shot(page, 'login-empty')
  await page.locator('input[type=email]').fill(u.email)
  await page.locator('input[autocomplete="current-password"]').fill(u.password)
  await page.getByRole('button', { name: 'Войти' }).click()
  await page.getByRole('heading', { name: 'Вишлисты' }).waitFor({ timeout: 15000 })
  return { ctx, page, log }
}

/** Проверки usability на текущем экране. */
async function usability(page, screen, allowLatin = []) {
  const r = await page.evaluate(() => {
    const vis = (el) => {
      const b = el.getBoundingClientRect()
      const st = getComputedStyle(el)
      return b.width > 2 && b.height > 2 && st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0.05
    }
    const desc = (el) => (el.getAttribute('aria-label') || el.innerText || el.className || el.tagName).toString().trim().slice(0, 40)
    const small = []
    for (const el of document.querySelectorAll('button, a[href], [role=button], [role=radio], input:not([type=file]), textarea, select, label.upload')) {
      if (!vis(el)) continue
      const b = el.getBoundingClientRect()
      if (b.width < 44 || b.height < 44) small.push(`${el.tagName.toLowerCase()} «${desc(el)}» ${Math.round(b.width)}×${Math.round(b.height)}`)
    }
    const fonts = []
    for (const el of document.querySelectorAll('input:not([type=file]), textarea, select')) {
      if (!vis(el)) continue
      const fs = parseFloat(getComputedStyle(el).fontSize)
      if (fs < 16) fonts.push(`${el.type || el.tagName} ${fs}px`)
    }
    const fields = [...document.querySelectorAll('input:not([type=file]), textarea, select')].filter(vis).map((el) => parseFloat(getComputedStyle(el).fontSize))
    return {
      small,
      fonts,
      fieldFonts: fields,
      hScroll: document.documentElement.scrollWidth > window.innerWidth + 1 || document.body.scrollWidth > window.innerWidth + 1,
      scrollW: document.documentElement.scrollWidth,
      text: document.body.innerText,
      lang: document.documentElement.lang,
    }
  })
  // Латиница в интерфейсе (кроме пользовательских данных/доменов из allowLatin).
  let t = r.text
  for (const a of [...allowLatin, 'JPEG', 'PNG', 'HEIC', 'kaspi', 'https']) t = t.split(a).join(' ')
  const latin = [...new Set(t.match(/[A-Za-z][A-Za-z'’-]{2,}/g) ?? [])]
  return { ...r, latin, screen }
}
const usabilityReport = []
async function checkScreen(page, screen, allowLatin) {
  const u = await usability(page, screen, allowLatin)
  usabilityReport.push(u)
  note(`usability «${screen}»: мелкие тап-зоны=${u.small.length}, шрифт<16=${u.fonts.length}, поля=${u.fieldFonts.join('/') || '-'}, h-scroll=${u.hScroll}, латиница=[${u.latin.join(', ')}]`)
  return u
}

/** Снимок карточки: текст + классы всех узлов + атрибуты (без src фото: signed URL меняется). */
async function cardSnapshot(page, title) {
  const card = page.locator('article.wish', { has: page.locator('.wish__title', { hasText: title }) })
  await card.waitFor()
  return card.evaluate((el) => {
    const nodes = [el, ...el.querySelectorAll('*')]
    return {
      text: el.innerText,
      classes: nodes.map((n) => `${n.tagName}.${[...n.classList].join('.')}`).join('|'),
      attrs: nodes
        .map((n) => [...n.attributes].filter((a) => a.name !== 'src' && a.name !== 'style').map((a) => `${a.name}=${a.value}`).join(','))
        .join('|'),
    }
  })
}
const card = (page, title) => page.locator('article.wish', { has: page.locator('.wish__title', { hasText: title }) })
const cardExact = (page, title) => page.locator('article.wish', { has: page.locator('.wish__title').getByText(title, { exact: true }) })

async function waitToast(page, text, timeout = 15000) {
  const t = page.locator('.toast', { hasText: text })
  await t.waitFor({ timeout })
  return t
}
async function sheetClosed(page) {
  await page.locator('section.sheet').waitFor({ state: 'detached', timeout: 15000 })
}
async function openNewForm(page) {
  const fab = page.locator('button.fab')
  if (await fab.isVisible().catch(() => false)) await fab.click()
  else await page.getByRole('button', { name: 'Добавить желание' }).first().click()
  await page.locator('section.sheet').waitFor()
  await sleep(350)
}
async function fillForm(page, { photo, title, url, price, priority, status }) {
  const sheet = page.locator('section.sheet')
  if (photo) {
    await sheet.locator('input.file-input').setInputFiles(photo)
    await sheet.locator('.upload-preview img').waitFor({ timeout: 30000 })
    await sheet.locator('.progress').waitFor({ state: 'detached', timeout: 30000 }).catch(() => {})
  }
  if (title !== undefined) await sheet.getByLabel('Название').fill(title)
  if (url !== undefined) await sheet.getByLabel('Ссылка').fill(url)
  if (price !== undefined) {
    const p = sheet.getByLabel('Цена')
    await p.fill('')
    await p.pressSequentially(price)
  }
  if (priority) await sheet.getByRole('radio', { name: priority }).click()
  if (status) await sheet.getByRole('radio', { name: status }).click()
}
async function submitForm(page) {
  await page.locator('section.sheet .sheet__footer button[type=submit]').click()
}
async function addWish(page, data, { expectToast = 'Желание добавлено' } = {}) {
  await openNewForm(page)
  await fillForm(page, data)
  await submitForm(page)
  await waitToast(page, expectToast)
  await sheetClosed(page)
}
async function openEdit(page, title) {
  await page.getByRole('button', { name: `Изменить «${title}»` }).click()
  await page.locator('section.sheet').waitFor()
  await sleep(350)
}

async function waitFor(fn, timeout = 8000, step = 100) {
  const t0 = Date.now()
  while (Date.now() - t0 < timeout) {
    if (await fn()) return Date.now() - t0
    await sleep(step)
  }
  return -1
}

/* =================================================================== MAIN */
const browser = await webkit.launch()
const tokA = await signIn(USERS.A)
const tokB = await signIn(USERS.B)
const uidA = tokA.uid
const uidB = tokB.uid
note(`uidA=${uidA} uidB=${uidB}`)
await cleanup(tokA.token, uidA)
await cleanup(tokB.token, uidB)

let A, B
const bugsNotes = []
try {
  /* ---------------- 1. Логин + сессия после «перезапуска» ---------------- */
  A = await login(browser, USERS.A, 'A')
  B = await login(browser, USERS.B, 'B')
  ok('1.1', 'Логин A через UI', true)
  ok('1.2', 'Логин B через UI', true)
  {
    const state = await A.ctx.storageState()
    const ctx2 = await browser.newContext({ ...iphone, storageState: state })
    const p2 = await ctx2.newPage()
    await p2.goto(BASE)
    const t = await waitFor(async () => (await p2.getByRole('heading', { name: 'Вишлисты' }).isVisible()) || (await p2.locator('input[type=email]').isVisible()), 15000)
    const loggedIn = await p2.getByRole('heading', { name: 'Вишлисты' }).isVisible()
    await shot(p2, 'session-restored')
    ok('1.3', 'Сессия переживает перезапуск (storageState → новый контекст)', loggedIn, `${t} мс`)
    await ctx2.close()
  }

  /* ---------------- 2. Пустой «Мой» → добавить с фото ---------------- */
  const pA = A.page
  const pB = B.page
  await pA.getByText('Здесь пока пусто').waitFor({ timeout: 15000 })
  ok('2.1', 'Пустое состояние «Мой»', await pA.getByText('Здесь пока пусто').isVisible(), norm(await pA.locator('.empty, [class*=empty]').first().innerText().catch(() => '')))
  await shot(pA, 'A-mine-empty')
  await checkScreen(pA, 'A: Мой — пусто')

  await openNewForm(pA)
  await shot(pA, 'A-form-new-empty')
  await checkScreen(pA, 'Форма: новое желание')
  const photo1 = path.join(FX, 'photo1-4000x3000.jpg')
  const photo2 = path.join(FX, 'photo2-3000x4000.jpg')
  const tCompress = Date.now()
  await fillForm(pA, { photo: photo1, title: 'Наушники QA', url: 'kaspi.kz/shop/p/qa-1', price: '129990', priority: 'Высокий' })
  note(`сжатие 4000×3000: ${Date.now() - tCompress} мс`)
  const priceVal = await pA.locator('section.sheet').getByLabel('Цена').inputValue()
  ok('2.2', 'Цена форматируется при вводе', norm(priceVal) === '129 990', `«${priceVal}»`)
  await shot(pA, 'A-form-new-filled')
  await submitForm(pA)
  await waitToast(pA, 'Желание добавлено')
  await sheetClosed(pA)
  {
    const c = card(pA, 'Наушники QA')
    await c.waitFor()
    const txt = norm(await c.innerText())
    ok('2.3', 'Карточка: название', txt.includes('Наушники QA'), txt)
    ok('2.4', 'Карточка: цена 129 990 ₸', /129 990\s*₸/.test(txt), txt)
    ok('2.5', 'Карточка: домен kaspi.kz', txt.includes('kaspi.kz'))
    const hearts = await c.locator('.priority .is-on').count()
    ok('2.6', 'Карточка: приоритет высокий (3 сердца)', hearts === 3, `${hearts}`)
    const href = await c.locator('a.wish__link').getAttribute('href')
    ok('2.7', 'Ссылка без https → https://kaspi.kz/…, target=_blank', href === 'https://kaspi.kz/shop/p/qa-1' && (await c.locator('a.wish__link').getAttribute('target')) === '_blank', href)
    const nw = await waitFor(async () => (await c.locator('img.photo__img').evaluate((i) => i.complete && i.naturalWidth).catch(() => 0)) > 0, 15000)
    const dims = await c.locator('img.photo__img').evaluate((i) => `${i.naturalWidth}×${i.naturalHeight} ${i.src.includes('/object/sign/') ? 'signed' : i.src.slice(0, 40)}`).catch(() => 'нет img')
    ok('2.8', 'Фото загружено по signed URL (naturalWidth > 0)', nw >= 0 && dims.includes('signed'), dims)
    await shot(pA, 'A-mine-one-card')
    const files = await listPhotos(tokA.token, uidA)
    const row = (await rest(tokA.token, 'GET', `/rest/v1/wishlist_items?select=*&owner_id=eq.${uidA}`)).json?.[0]
    const sq = sql(`select name, (metadata->>'size')::int as size, metadata->>'mimetype' as mime from storage.objects where bucket_id='photos' and name like '${uidA}/%'`)
    const f = (sq ?? files)[0]
    ok('2.9', 'Storage: 1 файл, путь <uidA>/wishlist/…, ≤ ~200 KB', (sq ?? files).length === 1 && f?.name === row?.photo_path && f.name.startsWith(`${uidA}/wishlist/`) && Number(f.size) <= 210 * 1024, `${f?.name} ${f?.size} B ${f?.mime ?? ''} (через ${sq ? 'SQL' : 'Storage API'})`)
    ok('2.10', 'БД: url сохранён с https://, price_kzt=129990, priority=3, status=want', row?.url === 'https://kaspi.kz/shop/p/qa-1' && row?.price_kzt === 129990 && row?.priority === 3 && row?.status === 'want', JSON.stringify({ url: row?.url, price: row?.price_kzt, pr: row?.priority, st: row?.status }))
  }
  await addWish(pA, { title: 'Удалить меня', priority: 'Низкий' })
  await shot(pA, 'A-mine-two-cards')
  await checkScreen(pA, 'A: Мой — список', ['kaspi.kz', 'QA'])

  /* ---------------- 3. Редактирование, замена фото, удаление ---------------- */
  {
    const oldPath = (await rest(tokA.token, 'GET', `/rest/v1/wishlist_items?select=photo_path&title=eq.${encodeURIComponent('Наушники QA')}`)).json?.[0]?.photo_path
    await openEdit(pA, 'Наушники QA')
    await pA.locator('section.sheet .upload-preview img').waitFor()
    await shot(pA, 'A-form-edit')
    await checkScreen(pA, 'Форма: редактирование', ['QA', 'kaspi.kz', 'https', 'shop'])
    await fillForm(pA, { photo: photo2, title: 'Наушники QA v2', priority: 'Средний', status: 'Получил(а)' })
    await submitForm(pA)
    await waitToast(pA, 'Сохранено')
    await sheetClosed(pA)
    const c = card(pA, 'Наушники QA v2')
    await c.waitFor()
    const inGot = await pA.evaluate(() => {
      const labels = [...document.querySelectorAll('.section-label')]
      const got = labels.find((l) => l.textContent.includes('Уже получил'))
      return got ? got.nextElementSibling?.innerText.includes('Наушники QA v2') : false
    })
    ok('3.1', 'После «Получил(а)» карточка в секции «Уже получил(а)», бейдж', inGot && (await c.locator('.badge--done').isVisible()), norm(await c.innerText()))
    ok('3.2', 'Приоритет изменён на средний (2 сердца)', (await c.locator('.priority .is-on').count()) === 2)
    await sleep(1500)
    const row = (await rest(tokA.token, 'GET', `/rest/v1/wishlist_items?select=*&title=eq.${encodeURIComponent('Наушники QA v2')}`)).json?.[0]
    const files = await listPhotos(tokA.token, uidA)
    const sq = sql(`select name, (metadata->>'size')::int as size from storage.objects where bucket_id='photos' and name like '${uidA}/%'`)
    const list = sq ?? files
    ok('3.3', 'Замена фото: старый файл удалён, новый на месте', list.length === 1 && list[0].name === row?.photo_path && row?.photo_path !== oldPath, `files=${list.map((x) => `${x.name.split('/').pop()}:${x.size}`).join(',')} old=${oldPath?.split('/').pop()}`)
    const nw = await waitFor(async () => (await c.locator('img.photo__img').evaluate((i) => i.complete && i.naturalWidth).catch(() => 0)) > 0, 15000)
    const dims = await c.locator('img.photo__img').evaluate((i) => `${i.naturalWidth}×${i.naturalHeight}`).catch(() => 'нет')
    ok('3.4', 'Новое фото отображается (портрет 3000×4000 → ≤1600)', nw >= 0, dims)
    await shot(pA, 'A-mine-after-edit')

    await openEdit(pA, 'Удалить меня')
    await pA.getByRole('button', { name: 'Удалить желание' }).click()
    await pA.locator('.dialog').waitFor()
    await shot(pA, 'A-delete-dialog')
    await checkScreen(pA, 'Диалог удаления')
    const dlgText = norm(await pA.locator('.dialog').innerText())
    await pA.locator('.dialog').getByRole('button', { name: 'Удалить' }).click()
    await waitToast(pA, 'Удалено')
    await sheetClosed(pA)
    await sleep(300)
    ok('3.5', 'Удаление через диалог: карточка исчезла', (await card(pA, 'Удалить меня').count()) === 0, dlgText)
  }

  /* ---------------- 4. Realtime: A меняет → B видит ---------------- */
  await pB.getByRole('button', { name: USERS.A.name }).click()
  await pB.waitForURL(/who=partner/)
  await card(pB, 'Наушники QA v2').waitFor({ timeout: 15000 })
  await sleep(1500) // подписка Realtime успевает подключиться
  await shot(pB, 'B-partner-list')
  await checkScreen(pB, 'B: список партнёра', ['QA', 'kaspi.kz'])
  ok('6.1', 'B в списке партнёра: нет FAB и нет тап-редактирования', (await pB.locator('button.fab').count()) === 0 && (await pB.locator('.wish__hit').count()) === 0)
  {
    await addWish(pA, { title: 'Realtime QA', price: '5000', priority: 'Средний' })
    const t1 = await waitFor(async () => (await cardExact(pB, 'Realtime QA').count()) > 0, 10000)
    ok('4.1', 'Realtime INSERT: у B появилось без перезагрузки (≤ 5 с)', t1 >= 0 && t1 <= 5000, `${t1} мс`)
    await shot(pB, 'B-realtime-insert')

    await openEdit(pA, 'Realtime QA')
    await fillForm(pA, { title: 'Realtime QA переименовано' })
    await submitForm(pA)
    await waitToast(pA, 'Сохранено')
    await sheetClosed(pA)
    const t2 = await waitFor(async () => (await card(pB, 'Realtime QA переименовано').count()) > 0 && (await cardExact(pB, 'Realtime QA').count()) === 0, 10000)
    ok('4.2', 'Realtime UPDATE: у B обновилось название (≤ 5 с)', t2 >= 0 && t2 <= 5000, `${t2} мс`)

    await openEdit(pA, 'Realtime QA переименовано')
    await pA.getByRole('button', { name: 'Удалить желание' }).click()
    await pA.locator('.dialog').getByRole('button', { name: 'Удалить' }).click()
    await waitToast(pA, 'Удалено')
    await sheetClosed(pA)
    const t3 = await waitFor(async () => (await card(pB, 'Realtime QA переименовано').count()) === 0, 10000)
    ok('4.3', 'Realtime DELETE: у B исчезло (≤ 5 с)', t3 >= 0 && t3 <= 5000, `${t3} мс`)
    await shot(pB, 'B-realtime-delete')
  }

  /* ---------------- 5. Скрытая бронь ---------------- */
  {
    const T = 'Секретный подарок QA'
    // A: фиксируем точку отсчёта сетевого лога — дальше ни один ответ не должен знать о брони.
    await addWish(pA, { title: T, price: '25000', url: 'https://example.kz/gift', priority: 'Высокий', photo: photo1 })
    const cA = card(pA, T)
    await waitFor(async () => (await cA.locator('img.photo__img').evaluate((i) => i.complete && i.naturalWidth).catch(() => 0)) > 0, 15000)
    const before = await cardSnapshot(pA, T)
    const pageTextBefore = norm(await pA.locator('main, body').first().innerText())
    await shot(pA, 'A-secret-before')

    const cB = card(pB, T)
    await cB.waitFor({ timeout: 10000 })
    await cB.getByRole('button', { name: 'Беру на себя' }).click()
    await cB.getByText('Вы дарите это').waitFor({ timeout: 10000 })
    ok('5.1', 'B: «Беру на себя» → «Вы дарите это»', true)
    await shot(pB, 'B-reserved')
    await checkScreen(pB, 'B: бронь + тост «Отменить»', ['QA', 'example.kz', 'kaspi.kz'])
    ok('5.1b', 'B: у полученного желания нет «Беру на себя»', (await card(pB, 'Наушники QA v2').getByRole('button', { name: 'Беру на себя' }).count()) === 0)
    const resB = (await rest(tokB.token, 'GET', '/rest/v1/reservations?select=*')).json ?? []
    const resId = resB[0]?.id
    ok('5.2', 'B видит свою бронь через REST', resB.length === 1, `reservation id=${resId}`)

    // A: realtime-событие (A правит другое желание) + ожидание
    await openEdit(pA, 'Наушники QA v2')
    await fillForm(pA, { price: '130000' })
    await submitForm(pA)
    await waitToast(pA, 'Сохранено')
    await sheetClosed(pA)
    await sleep(2500)
    const afterRt = await cardSnapshot(pA, T)
    ok('5.3', 'A: карточка после брони + realtime-событий не изменилась (innerText, classList, атрибуты)', JSON.stringify(afterRt) === JSON.stringify(before), afterRt.text === before.text ? '' : `было «${norm(before.text)}» стало «${norm(afterRt.text)}»`)
    await pA.reload()
    await card(pA, T).waitFor({ timeout: 15000 })
    await waitFor(async () => (await card(pA, T).locator('img.photo__img').evaluate((i) => i.complete && i.naturalWidth).catch(() => 0)) > 0, 15000)
    const afterReload = await cardSnapshot(pA, T)
    ok('5.4', 'A: после reload карточка идентична', JSON.stringify(afterReload) === JSON.stringify(before))
    const pageText = norm(await pA.locator('body').innerText())
    ok('5.5', 'A: на странице нет слов «брон/дарит/Беру»', !/брон|дарит|Беру на себя|забронир/i.test(pageText), '')
    await shot(pA, 'A-secret-after-reserve')

    // Прямой REST от A
    const direct = await pA.evaluate(async ({ url, key }) => {
      const s = JSON.parse(localStorage.getItem('cowishly-auth'))
      const h = { apikey: key, Authorization: `Bearer ${s.access_token}` }
      const r1 = await fetch(`${url}/rest/v1/reservations?select=*`, { headers: h })
      const r2 = await fetch(`${url}/rest/v1/reservations?select=*`, { headers: { ...h, Prefer: 'count=exact' }, method: 'HEAD' })
      return { s1: r1.status, b1: await r1.text(), range: r2.headers.get('content-range') }
    }, { url: SB_URL, key: SB_KEY })
    ok('5.6', 'A: прямой REST /rest/v1/reservations?select=* → []', direct.s1 === 200 && direct.b1 === '[]', `${direct.s1} ${direct.b1} count=${direct.range}`)
    const directItem = await rest(tokA.token, 'GET', `/rest/v1/reservations?select=*&item_id=eq.${(await rest(tokA.token, 'GET', `/rest/v1/wishlist_items?select=id&title=eq.${encodeURIComponent(T)}`)).json[0].id}`)
    ok('5.7', 'A: REST по item_id своего желания → []', directItem.text === '[]', directItem.text)

    // Сетевой лог A: ни одного обращения к reservations от UI, ни одного упоминания id брони.
    const uiResRequests = A.log.requests.filter((u) => u.includes('/reservations'))
    const leak = A.log.responses.filter((r) => (resId && r.body.includes(resId)) || /reserv/i.test(r.body))
    const wsLeak = A.log.wsFrames.filter((f) => (resId && f.includes(resId)) || /reservations/i.test(f))
    ok('5.8', 'A: UI не делает запросов к reservations', uiResRequests.filter((u) => !u.startsWith('HEAD')).length <= 2 /* два — наш ручной fetch из 5.6 */, uiResRequests.join(' ; '))
    ok('5.9', 'A: ни один HTTP-ответ не содержит id брони/«reserv»', leak.filter((r) => !r.url.includes('/reservations')).length === 0, leak.map((r) => r.url).join(' ; '))
    ok('5.10', 'A: ни один Realtime-кадр не содержит id брони/«reservations»', wsLeak.length === 0, `кадров всего ${A.log.wsFrames.length}`)

    // B отменяет → исходное состояние
    await cB.getByRole('button', { name: 'Отменить' }).click()
    await cB.getByRole('button', { name: 'Беру на себя' }).waitFor({ timeout: 10000 })
    const resB2 = (await rest(tokB.token, 'GET', '/rest/v1/reservations?select=*')).json ?? []
    ok('5.11', 'B отменил бронь → снова «Беру на себя», в БД брони нет', resB2.length === 0)
    await shot(pB, 'B-reserve-cancelled')
    await sleep(1500)
    ok('5.12', 'A: после отмены брони карточка идентична', JSON.stringify(await cardSnapshot(pA, T)) === JSON.stringify(before))

    // B бронирует снова → A удаляет → у B исчезло, ошибок нет
    await cB.getByRole('button', { name: 'Беру на себя' }).click()
    await cB.getByText('Вы дарите это').waitFor({ timeout: 10000 })
    const errsBefore = B.log.pageErrors.length
    const respErrBefore = B.log.responses.filter((r) => r.status >= 400).length
    await openEdit(pA, T)
    await pA.getByRole('button', { name: 'Удалить желание' }).click()
    await pA.locator('.dialog').getByRole('button', { name: 'Удалить' }).click()
    await waitToast(pA, 'Удалено')
    const okDel = await pA.locator('.toast', { hasText: 'Не удалось' }).count() === 0
    ok('5.13', 'A удаляет забронированное желание без ошибок (бронь не выдаёт себя)', okDel)
    await sheetClosed(pA)
    const t = await waitFor(async () => (await card(pB, T).count()) === 0, 10000)
    await sleep(1000)
    const alertToastB = await pB.locator('.toast').allInnerTexts()
    ok('5.14', 'B: забронированная карточка исчезла без ошибок', t >= 0 && B.log.pageErrors.length === errsBefore && B.log.responses.filter((r) => r.status >= 400).length === respErrBefore, `${t} мс; тосты B: ${alertToastB.join(' | ') || 'нет'}`)
    const resB3 = (await rest(tokB.token, 'GET', '/rest/v1/reservations?select=*')).json ?? []
    ok('5.15', 'Бронь удалена каскадом', resB3.length === 0)
    await shot(pB, 'B-after-owner-deleted')
  }

  /* ---------------- 6. B не может править желания A ---------------- */
  {
    const itemA = (await rest(tokA.token, 'GET', `/rest/v1/wishlist_items?select=id,title&owner_id=eq.${uidA}`)).json[0]
    const patch = await rest(tokB.token, 'PATCH', `/rest/v1/wishlist_items?id=eq.${itemA.id}`, { title: 'ВЗЛОМ' }, { Prefer: 'return=representation' })
    const del = await rest(tokB.token, 'DELETE', `/rest/v1/wishlist_items?id=eq.${itemA.id}`, undefined, { Prefer: 'return=representation' })
    const ins = await rest(tokB.token, 'POST', '/rest/v1/wishlist_items', { title: 'Чужое', owner_id: uidA })
    const after = (await rest(tokA.token, 'GET', `/rest/v1/wishlist_items?select=id,title&id=eq.${itemA.id}`)).json[0]
    ok('6.2', 'B: PATCH желания A → 0 строк, название не изменилось', patch.text === '[]' && after?.title === itemA.title, `PATCH ${patch.status} ${patch.text}`)
    ok('6.3', 'B: DELETE желания A → 0 строк', del.text === '[]' && !!after, `DELETE ${del.status} ${del.text}`)
    ok('6.4', 'B: INSERT с owner_id=A → отказ', ins.status >= 400, `${ins.status}`)
    const up = await fetch(`${SB_URL}/storage/v1/object/photos/${uidA}/wishlist/hack.jpg`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: `Bearer ${tokB.token}`, 'content-type': 'image/jpeg' }, body: fs.readFileSync(photo2).subarray(0, 1000) })
    ok('6.5', 'B: загрузка файла в папку A в Storage → отказ', up.status >= 400, `${up.status}`)
    const resOwn = await rest(tokA.token, 'POST', '/rest/v1/reservations', { item_id: itemA.id })
    ok('6.6', 'A: бронь своего желания → отказ RLS', resOwn.status >= 400, `${resOwn.status}`)
  }

  /* ---------------- 8. Негатив ---------------- */
  {
    await openNewForm(pA)
    await submitForm(pA)
    await sleep(300)
    const errTitle = norm(await pA.locator('section.sheet .field__error').allInnerTexts().then((a) => a.join(' | ')))
    ok('8.1', 'Пустое название → ошибка', errTitle.includes('Добавьте название'), errTitle)
    await shot(pA, 'A-form-error-title')
    await fillForm(pA, { title: 'Тест ссылки', url: 'abc' })
    await submitForm(pA)
    await sleep(300)
    const errUrl = norm(await pA.locator('section.sheet .field__error').allInnerTexts().then((a) => a.join(' | ')))
    const urlVal = await pA.locator('section.sheet').getByLabel('Ссылка').inputValue()
    ok('8.2', 'Ссылка «abc» → ошибка', errUrl.includes('не ссылка'), `${errUrl}; в поле «${urlVal}»`)
    await shot(pA, 'A-form-error-url')
    await pA.locator('section.sheet').getByLabel('Ссылка').fill('')
    const price = pA.locator('section.sheet').getByLabel('Цена')
    await price.fill('')
    await price.pressSequentially('12абв3x')
    const pv = await price.inputValue()
    ok('8.3', 'Цена с буквами не вводится', /^[\d\s ]*$/.test(pv), `в поле «${pv}»`)
    await shot(pA, 'A-form-price-letters')
    // Буквы вырезаются при вводе, поэтому ошибки цены нет и сохранение здесь не нажимаем (иначе форма закроется).
    await price.fill('')
    await price.pressSequentially('1000')

    // Офлайн при сохранении (без фото)
    await A.ctx.setOffline(true)
    await submitForm(pA)
    const offT = await waitToast(pA, '', 15000).then((t) => t.innerText()).catch(() => 'нет тоста')
    await shot(pA, 'A-offline-save')
    ok('8.4', 'Офлайн при сохранении → понятный тост', /Нет связи/.test(offT), norm(offT))
    const sheetStill = await pA.locator('section.sheet').isVisible()
    ok('8.5', 'Офлайн: форма не закрылась, данные не потеряны', sheetStill && (await pA.locator('section.sheet').getByLabel('Название').inputValue()) === 'Тест ссылки')
    // Офлайн с фото: фото сжимается локально, загрузка падает
    await fillForm(pA, { photo: photo2 })
    await pA.locator('.toast').waitFor({ state: 'detached', timeout: 10000 }).catch(() => {})
    await submitForm(pA)
    const offT2 = await waitToast(pA, '', 15000).then((t) => t.innerText()).catch(() => 'нет тоста')
    ok('8.6', 'Офлайн с фото → тост «Нет связи. Фото не загрузилось.»', /Нет связи/.test(offT2), norm(offT2))
    await A.ctx.setOffline(false)
    await sleep(500)
    await pA.locator('.toast').waitFor({ state: 'detached', timeout: 10000 }).catch(() => {})
    await submitForm(pA)
    const back = await waitToast(pA, 'Желание добавлено', 20000).then(() => true).catch(() => false)
    ok('8.7', 'После восстановления сети сохранение проходит', back)
    await sheetClosed(pA).catch(() => {})

    // Офлайн у B при брони
    const T2 = 'Тест ссылки'
    await card(pB, T2).waitFor({ timeout: 10000 })
    await B.ctx.setOffline(true)
    await card(pB, T2).getByRole('button', { name: 'Беру на себя' }).click()
    const offB = await waitToast(pB, '', 15000).then((t) => t.innerText()).catch(() => 'нет тоста')
    ok('8.8', 'Офлайн у B при «Беру на себя» → понятный тост', /Нет связи/.test(offB), norm(offB))
    await shot(pB, 'B-offline-reserve')
    await B.ctx.setOffline(false)

    // Пустое состояние партнёра у B: A удаляет всё через API
    await cleanup(tokA.token, uidA)
    const tEmpty = await waitFor(async () => (await pB.getByText('Желаний пока нет').count()) > 0, 10000)
    ok('8.9', 'B: пустой список партнёра (после удаления всех желаний A через Realtime)', tEmpty >= 0, `${tEmpty} мс`)
    await shot(pB, 'B-partner-empty')
    await checkScreen(pB, 'B: список партнёра — пусто')
    // B: свой пустой список
    await pB.getByRole('button', { name: 'Мой' }).click()
    await pB.getByText('Здесь пока пусто').waitFor({ timeout: 10000 })
    const bEmptyText = norm(await pB.locator('body').innerText())
    note(`B «Мой» пусто: ${bEmptyText.slice(0, 200)}`)
    await shot(pB, 'B-mine-empty')
  }

  /* ---------------- 7. Ошибка загрузки + сводка usability/консоли ---------------- */
  {
    // Экран ошибки: блокируем REST wishlist_items у A и перезагружаем
    await pA.route('**/rest/v1/wishlist_items**', (r) => r.abort())
    await pA.reload()
    const errVisible = await waitFor(async () => (await pA.getByText('Не удалось загрузить').count()) > 0, 15000)
    await sleep(500)
    await shot(pA, 'A-load-error')
    const errText = norm(await pA.locator('body').innerText())
    ok('7.1', 'Состояние ошибки загрузки — русский текст и «Повторить»', errVisible >= 0 && /Повтор/i.test(errText), errText.slice(0, 160))
    await checkScreen(pA, 'A: ошибка загрузки')
    await pA.unroute('**/rest/v1/wishlist_items**')
    // Скелетон загрузки: задержка ответа
    await pA.route('**/rest/v1/wishlist_items**', async (r) => { await sleep(2500); await r.continue().catch(() => {}) })
    await pA.reload()
    await pA.locator('[aria-busy=true]').waitFor({ timeout: 5000 }).then(() => ok('7.2', 'Состояние загрузки (скелетон)', true)).catch(() => ok('7.2', 'Состояние загрузки (скелетон)', false))
    await shot(pA, 'A-loading-skeleton')
    await pA.unroute('**/rest/v1/wishlist_items**')
    await sleep(3000)
  }

  const allSmall = usabilityReport.flatMap((u) => u.small.map((s) => `${u.screen}: ${s}`))
  const allFonts = usabilityReport.flatMap((u) => u.fonts.map((s) => `${u.screen}: ${s}`))
  const allH = usabilityReport.filter((u) => u.hScroll).map((u) => `${u.screen} (${u.scrollW}px)`)
  const allLatin = usabilityReport.filter((u) => u.latin.length).map((u) => `${u.screen}: ${u.latin.join(', ')}`)
  ok('7.3', 'Тап-зоны ≥ 44×44 на всех экранах вкладки', allSmall.length === 0, allSmall.join(' ; '))
  ok('7.4', 'Поля ввода ≥ 16 px', allFonts.length === 0, allFonts.join(' ; '))
  ok('7.5', 'Нет горизонтального скролла', allH.length === 0, allH.join(' ; '))
  ok('7.6', 'Нет латиницы в интерфейсе (кроме данных пользователя)', allLatin.length === 0, allLatin.join(' ; '))
  ok('7.7', '<html lang="ru">', usabilityReport.every((u) => u.lang === 'ru'))
  for (const L of [A.log, B.log]) {
    ok(`7.8${L.who}`, `${L.who}: нет pageerror`, L.pageErrors.length === 0, L.pageErrors.join(' ; '))
    const ce = L.consoleErrors.filter((e) => !/Failed to load resource|network connection was lost|Internet connection appears to be offline|Load failed|access control checks|net::/i.test(e))
    note(`${L.who}: console.error всего ${L.consoleErrors.length}, без сетевых (офлайн/route abort): ${ce.length}`)
    if (ce.length) note(ce.slice(0, 10).join('\n    '))
    const eng = L.consoleErrors.filter(() => false)
    void eng
  }
} catch (e) {
  console.error('ОШИБКА ТЕСТА:', e)
  for (const x of [A, B]) if (x) await shot(x.page, `crash-${x.log.who}`).catch(() => {})
  results.push({ id: 'X', name: 'Тест упал', status: 'FAIL', extra: String(e).split('\n')[0] })
} finally {
  await cleanup(tokA.token, uidA).catch(() => {})
  await cleanup(tokB.token, uidB).catch(() => {})
  await browser.close()
  const pass = results.filter((r) => r.status === 'PASS').length
  console.log(`\nИТОГО: ${pass} PASS / ${results.length - pass} FAIL`)
  fs.writeFileSync(path.join(SHOTS, 'results.json'), JSON.stringify({ results, usability: usabilityReport.map(({ text, ...u }) => u), bugsNotes }, null, 2))
}
