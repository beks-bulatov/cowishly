// Cowishly — QA Этапа 5 (Поездки + экран поездки с местами) на ЖИВОМ QA-проекте Supabase, два пользователя.
// WebKit + iPhone 13 (390×844), serviceWorkers: 'block'.
// Креды и ключи — ТОЛЬКО из окружения (см. tests/README.md). В файле секретов нет.
//
// Запуск: node tests/stage5.mjs   (env как у stage4.mjs + `vite preview` QA-сборки)

import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const need = (k) => {
  const v = process.env[k]
  if (!v) throw new Error(`Не задана переменная окружения ${k}`)
  return v
}

const req = createRequire(process.env.PLAYWRIGHT_DIR ? path.join(process.env.PLAYWRIGHT_DIR, 'package.json') : import.meta.url)
const { webkit, devices } = req('playwright')

const BASE = process.env.BASE_URL ?? 'http://localhost:4174/cowishly/'
const SB_URL = need('QA_SUPABASE_URL')
const SB_KEY = need('QA_SUPABASE_ANON_KEY')
const QA_REF = process.env.QA_PROJECT_REF ?? 'wqjcahphodnthvrlptyt'
const PROD_REF = 'jfksqmrcjtcyoexxrydd'
if (SB_URL.includes(PROD_REF) || QA_REF === PROD_REF) throw new Error('Это боевой проект! Тесты только против QA.')
const USERS = {
  A: { email: need('QA_USER_A_EMAIL'), password: need('QA_USER_A_PASSWORD'), name: 'Бекзат-QA' },
  B: { email: need('QA_USER_B_EMAIL'), password: need('QA_USER_B_PASSWORD'), name: 'Анель-QA' },
}
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const SHOTS = process.env.SHOTS_DIR ?? path.join(REPO, 'qa/screenshots/stage5')
const FX = need('FIXTURES_DIR')
fs.mkdirSync(SHOTS, { recursive: true })
const photo1 = path.join(FX, 'photo1-4000x3000.jpg')
const photo2 = path.join(FX, 'photo2-3000x4000.jpg')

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
  return { status: r.status, json, text }
}
async function signIn(u) {
  const r = await rest(null, 'POST', '/auth/v1/token?grant_type=password', { email: u.email, password: u.password })
  if (r.status !== 200) throw new Error(`signIn: ${r.status}`)
  return { token: r.json.access_token, uid: r.json.user.id }
}

/** Только чтение, только QA-проект. */
function sql(q) {
  try {
    const out = execFileSync('supabase', ['db', 'query', `--remote=${QA_REF}`, '--read-only', q], { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    return JSON.parse(out.slice(out.indexOf('{'))).rows
  } catch (e) {
    note(`SQL недоступен: ${String(e.message).split('\n')[0]}`)
    return null
  }
}

async function listFiles(token, uid, entity) {
  const r = await rest(token, 'POST', '/storage/v1/object/list/photos', { prefix: `${uid}/${entity}`, limit: 1000 })
  return (r.json ?? []).filter((o) => o.id).map((o) => ({ name: `${uid}/${entity}/${o.name}`, size: o.metadata?.size }))
}

/** Удалить поездки/места и файлы trip/place пользователя (только свои, под его токеном). */
async function cleanup(token, uid) {
  await rest(token, 'DELETE', `/rest/v1/places?created_by=eq.${uid}`)
  await rest(token, 'DELETE', `/rest/v1/trips?created_by=eq.${uid}`)
  const files = [...(await listFiles(token, uid, 'trip')), ...(await listFiles(token, uid, 'place'))]
  if (files.length) await rest(token, 'DELETE', '/storage/v1/object/photos', { prefixes: files.map((f) => f.name) })
}

/* ------------------------------------------------------- page instruments */
const iphone = { ...devices['iPhone 13'], serviceWorkers: 'block', locale: 'ru-RU' }

function instrument(page, who) {
  const log = { pageErrors: [], consoleErrors: [], who }
  page.on('pageerror', (e) => log.pageErrors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') log.consoleErrors.push(m.text()) })
  return log
}

async function login(browser, u, tag) {
  const ctx = await browser.newContext(iphone)
  const page = await ctx.newPage()
  const log = instrument(page, tag)
  await page.goto(`${BASE}#/login`)
  await page.locator('input[type=email]').waitFor()
  await page.locator('input[type=email]').fill(u.email)
  await page.locator('input[autocomplete="current-password"]').fill(u.password)
  await page.getByRole('button', { name: 'Войти' }).click()
  await page.getByRole('heading', { name: 'Вишлисты' }).waitFor({ timeout: 15000 })
  return { ctx, page, log }
}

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
    // Поля — включая прозрачный нативный date input (opacity 0): iOS зумит и по нему.
    for (const el of document.querySelectorAll('input:not([type=file]), textarea, select')) {
      const b = el.getBoundingClientRect()
      if (b.width < 2 || b.height < 2) continue
      const fs = parseFloat(getComputedStyle(el).fontSize)
      if (fs < 16) fonts.push(`${el.type || el.tagName} ${fs}px`)
    }
    const fields = [...document.querySelectorAll('input:not([type=file]), textarea, select')].filter((el) => el.getBoundingClientRect().width > 2).map((el) => parseFloat(getComputedStyle(el).fontSize))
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
  let t = r.text
  for (const a of [...allowLatin, 'JPEG', 'PNG', 'HEIC', '2GIS', 'Google Maps', 'https', 'QA', 'example.jp', 'hotel', 'Hyatt']) t = t.split(a).join(' ')
  const latin = [...new Set(t.match(/[A-Za-z][A-Za-z'’-]{2,}/g) ?? [])]
  return { ...r, latin, screen }
}
const usabilityReport = []
async function checkScreen(page, screen, allowLatin) {
  const u = await usability(page, screen, allowLatin)
  usabilityReport.push(u)
  note(`usability «${screen}»: мелкие=${u.small.length}${u.small.length ? ' [' + u.small.join('; ') + ']' : ''}, шрифт<16=${u.fonts.length}, поля=${u.fieldFonts.join('/') || '-'}, h-scroll=${u.hScroll}, латиница=[${u.latin.join(', ')}]`)
  return u
}

async function waitFor(fn, timeout = 8000, step = 100) {
  const t0 = Date.now()
  while (Date.now() - t0 < timeout) {
    if (await fn().catch(() => false)) return Date.now() - t0
    await sleep(step)
  }
  return -1
}
async function waitToast(page, text, timeout = 15000) {
  const t = page.locator('.toast', { hasText: text })
  await t.first().waitFor({ timeout })
  return t.first()
}
async function toastGone(page) { await page.locator('.toast').first().waitFor({ state: 'detached', timeout: 10000 }).catch(() => {}) }
async function sheetClosed(page) { await page.locator('section.sheet').waitFor({ state: 'detached', timeout: 15000 }) }
async function sheetOpen(page) { await page.locator('section.sheet').waitFor(); await sleep(350) }
const sheet = (page) => page.locator('section.sheet')
async function submit(page) { await page.locator('section.sheet .sheet__header button[type=submit]').click() }
async function sheetErrors(page) { return norm((await sheet(page).locator('.field__error').allInnerTexts()).join(' | ')) }

async function goTrips(page) {
  await page.locator('nav.tabbar').getByRole('link', { name: 'Поездки' }).click()
  await page.getByRole('heading', { name: 'Поездки' }).waitFor({ timeout: 15000 })
}
const tripCard = (page, city) => page.locator('a.card.trip', { has: page.locator('.trip__title', { hasText: city }) })
const placeCard = (page, title) => page.locator('article.place', { has: page.locator('.place__title').getByText(title, { exact: true }) })
const chip = (page, label) => page.locator('.chips .chip', { has: page.locator('.chip__in', { hasText: new RegExp(`^${label}\\s*\\d*$`) }) })
async function chipCount(page, label) {
  const t = await chip(page, label).locator('.chip__count').innerText().catch(() => null)
  return t == null ? null : Number(t)
}

async function fillTrip(page, { country, city, status, from, to, photo }) {
  const s = sheet(page)
  if (country !== undefined) await s.getByLabel('Страна').fill(country)
  if (city !== undefined) await s.getByLabel('Город').fill(city)
  if (status) await s.getByRole('radio', { name: status, exact: true }).click()
  if (from !== undefined) await s.getByLabel('Дата начала', { exact: true }).fill(from)
  if (to !== undefined) await s.getByLabel('Дата окончания', { exact: true }).fill(to)
  if (photo) {
    await s.locator('input.file-input').setInputFiles(photo)
    await s.locator('.upload-preview img').waitFor({ timeout: 30000 })
    await s.locator('.progress').waitFor({ state: 'detached', timeout: 30000 }).catch(() => {})
  }
}
async function openNewTrip(page) {
  const fab = page.locator('button.fab')
  if (await fab.isVisible().catch(() => false)) await fab.click()
  else await page.getByRole('button', { name: 'Добавить поездку' }).first().click()
  await sheetOpen(page)
}
async function addTrip(page, data) {
  await openNewTrip(page)
  await fillTrip(page, data)
  await submit(page)
  await waitToast(page, 'Поездка добавлена')
  await sheetClosed(page)
  await toastGone(page)
}
async function openTrip(page, city) {
  await tripCard(page, city).click()
  await page.locator('.hero__city', { hasText: city }).waitFor({ timeout: 15000 })
  await page.locator('[aria-busy=true]').first().waitFor({ state: 'detached', timeout: 15000 }).catch(() => {})
}
async function openTripMenu(page) {
  await page.getByRole('button', { name: 'Действия с поездкой' }).click()
  await page.locator('.action-sheet').waitFor()
  await sleep(300)
}
async function openEditTrip(page) {
  await openTripMenu(page)
  await page.locator('.action-sheet').getByRole('button', { name: 'Редактировать поездку' }).click()
  await sheetOpen(page)
}

async function fillPlace(page, { title, category, status, rating, url, note: n, photo }) {
  const s = sheet(page)
  if (title !== undefined) await s.getByLabel('Название').fill(title)
  if (category) await s.locator('.choice-grid').getByRole('radio', { name: category }).click()
  if (status) await s.locator('.segment').getByRole('radio', { name: status, exact: true }).click()
  if (rating) await s.getByRole('radio', { name: `${rating} из 5` }).click()
  if (url !== undefined) await s.getByLabel('Ссылка на карту').fill(url)
  if (n !== undefined) await s.getByLabel('Заметка').fill(n)
  if (photo) {
    await s.locator('input.file-input').setInputFiles(photo)
    await s.locator('.upload-preview img').waitFor({ timeout: 30000 })
    await s.locator('.progress').waitFor({ state: 'detached', timeout: 30000 }).catch(() => {})
  }
}
async function openNewPlace(page) {
  const fab = page.locator('button.fab')
  if (await fab.isVisible().catch(() => false)) await fab.click()
  else await page.getByRole('button', { name: 'Добавить место' }).first().click()
  await sheetOpen(page)
}
async function addPlace(page, data) {
  await openNewPlace(page)
  await fillPlace(page, data)
  await submit(page)
  await waitToast(page, 'Место добавлено')
  await sheetClosed(page)
  await toastGone(page)
}
async function openEditPlace(page, title) {
  await page.getByRole('button', { name: `Изменить «${title}»` }).click()
  await sheetOpen(page)
}
async function imgLoaded(loc, timeout = 15000) {
  return waitFor(async () => (await loc.evaluate((i) => i.complete && i.naturalWidth).catch(() => 0)) > 0, timeout)
}

/** Шторка: нет футера, действие в шапке видно и нажимается, тело прокручивается до кнопки удаления. */
async function checkSheetLayout(page, id, label, deleteText) {
  const r = await page.evaluate((deleteText) => {
    const s = document.querySelector('section.sheet')
    const hit = (el) => {
      if (!el) return false
      const b = el.getBoundingClientRect()
      const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
      return b.height >= 44 && b.top >= 0 && b.bottom <= innerHeight && !!t && (el === t || el.contains(t))
    }
    const head = s.querySelector('.sheet__header button[type=submit]')
    const res = { footer: !!s.querySelector('.sheet__footer'), headText: head?.innerText, headHit: hit(head) }
    const app = document.querySelector('.app')?.getBoundingClientRect()
    res.bottom = `${Math.round(s.getBoundingClientRect().bottom)}/${Math.round(app?.bottom ?? -1)}`
    if (deleteText) {
      const body = s.querySelector('.sheet__body')
      body.scrollTop = body.scrollHeight
      const del = [...s.querySelectorAll('button')].find((b) => b.innerText.includes(deleteText))
      res.delHit = hit(del)
    }
    return res
  }, deleteText)
  await sleep(100)
  ok(`${id}a`, `${label}: футера нет, «${r.headText}» в шапке видна и нажимается`, !r.footer && r.headHit, `низ шторки/приложения ${r.bottom}`)
  if (deleteText) ok(`${id}b`, `${label}: тело прокручивается до «${deleteText}», кнопка видна и нажимается`, r.delHit)
  return r
}

/* =================================================================== MAIN */
const browser = await webkit.launch()
const tokA = await signIn(USERS.A)
const tokB = await signIn(USERS.B)
const uidA = tokA.uid
const uidB = tokB.uid
await cleanup(tokA.token, uidA)
await cleanup(tokB.token, uidB)
{
  const left = (await rest(tokA.token, 'GET', '/rest/v1/trips?select=id')).json ?? []
  note(`поездок в QA-проекте после очистки: ${left.length}`)
}

let A, B
const tripId = {}
try {
  A = await login(browser, USERS.A, 'A')
  B = await login(browser, USERS.B, 'B')
  const pA = A.page
  const pB = B.page

  /* ---------------- 1. Пусто → создание поездки с обложкой ---------------- */
  await goTrips(pA)
  await pA.getByText('Куда поедем?').waitFor({ timeout: 15000 })
  ok('1.1', 'Пустое состояние «Поездки»: «Куда поедем?» + кнопка', await pA.getByRole('button', { name: 'Добавить поездку' }).first().isVisible(), norm(await pA.locator('.empty, [class*=empty]').first().innerText().catch(() => '')))
  await shot(pA, 'A-trips-empty')
  await checkScreen(pA, 'A: Поездки — пусто')

  await openNewTrip(pA)
  await shot(pA, 'A-trip-form-new')
  await checkScreen(pA, 'Форма: новая поездка')
  await checkSheetLayout(pA, '10.1', 'Форма новой поездки', null)

  /* ---------------- 2. Валидация ---------------- */
  {
    await submit(pA)
    await sleep(300)
    const e1 = await sheetErrors(pA)
    ok('2.1', 'Пустые страна и город → «Укажите страну», «Укажите город»', e1.includes('Укажите страну') && e1.includes('Укажите город'), e1)
    const focused = await pA.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.id || document.activeElement?.tagName)
    note(`фокус после ошибки: ${focused}`)
    await shot(pA, 'A-trip-form-errors')
    await fillTrip(pA, { country: '   ', city: 'Токио' })
    await submit(pA)
    await sleep(200)
    ok('2.2', 'Страна из пробелов → ошибка', (await sheetErrors(pA)).includes('Укажите страну'))
    await fillTrip(pA, { country: 'Япония', status: 'Планируем', from: '2027-03-20', to: '2027-03-12' })
    await submit(pA)
    await sleep(300)
    const e2 = await sheetErrors(pA)
    ok('2.3', 'Дата «по» раньше «с» → «Дата окончания раньше начала», форма не закрылась', e2.includes('Дата окончания раньше начала') && (await sheet(pA).isVisible()), e2)
    await shot(pA, 'A-trip-form-date-error')
    const fromText = norm(await sheet(pA).locator('.input--date__text').first().innerText())
    ok('2.4', 'Выбранная дата показана как «20 мар 2027»', fromText === '20 мар 2027', fromText)
    await sheet(pA).getByRole('button', { name: 'Очистить: дата окончания' }).click()
    await sleep(200)
    const toVal = await sheet(pA).getByLabel('Дата окончания', { exact: true }).inputValue()
    const toText = norm(await sheet(pA).locator('.input--date__text').nth(1).innerText())
    const e3 = await sheetErrors(pA)
    ok('2.5', 'Кнопка «×» очищает дату: поле пустое, «Не выбрано», ошибка дат ушла', toVal === '' && toText === 'Не выбрано' && !e3.includes('Дата окончания'), `value=«${toVal}» text=«${toText}» errors=«${e3}»`)
    await shot(pA, 'A-trip-form-date-cleared')
  }

  /* ---------------- 1 (прод.). Создание «Япония → Токио» ---------------- */
  {
    await fillTrip(pA, { from: '2027-03-12', to: '2027-03-20', photo: photo1 })
    await shot(pA, 'A-trip-form-filled')
    await checkScreen(pA, 'Форма: новая поездка заполнена')
    await submit(pA)
    await waitToast(pA, 'Поездка добавлена')
    await sheetClosed(pA)
    const c = tripCard(pA, 'Токио')
    await c.waitFor()
    const title = norm(await c.locator('.trip__title').innerText())
    const meta = norm(await c.locator('.trip__meta').innerText())
    ok('1.2', 'Карточка: «Япония → Токио»', title === 'Япония → Токио', title)
    ok('1.3', 'Карточка: даты «12–20 мар 2027»', meta.includes('12–20 мар 2027'), meta)
    ok('1.4', 'Карточка: «Пока без мест»', meta.includes('Пока без мест'), meta)
    ok('1.5', 'Карточка: бейдж «Планируем»', norm(await c.locator('.badge').innerText()) === 'Планируем')
    const t = await imgLoaded(c.locator('img.cover-img'))
    const src = await c.locator('img.cover-img').evaluate((i) => `${i.naturalWidth}×${i.naturalHeight} ${i.src.includes('/object/sign/') ? 'signed' : 'не signed'}`).catch(() => 'нет img')
    ok('1.6', 'Обложка загружена по signed URL (naturalWidth > 0)', t >= 0 && src.includes('signed'), src)
    const row = (await rest(tokA.token, 'GET', `/rest/v1/trips?select=*&city=eq.${encodeURIComponent('Токио')}`)).json?.[0]
    tripId.tokyo = row?.id
    const sq = sql(`select name, (metadata->>'size')::int as size, metadata->>'mimetype' as mime from storage.objects where bucket_id='photos' and name like '${uidA}/trip/%'`)
    const f = sq?.[0]
    ok('1.7', 'Storage: путь <uidA>/trip/…, ≤ ~200 KB, совпадает с cover_path', sq?.length === 1 && f.name === row?.cover_path && Number(f.size) <= 210 * 1024, `${f?.name?.replace(uidA, '<uidA>')} ${f?.size} B ${f?.mime}`)
    ok('1.8', 'БД: status=plan, date_from=2027-03-12, date_to=2027-03-20, created_by=A', row?.status === 'plan' && row?.date_from === '2027-03-12' && row?.date_to === '2027-03-20' && row?.created_by === uidA, JSON.stringify({ st: row?.status, f: row?.date_from, t: row?.date_to }))
    await toastGone(pA)
    await shot(pA, 'A-trips-one-card')
    await checkScreen(pA, 'A: Поездки — список')
  }

  /* ---------------- 3. Фильтры по статусу, группы ---------------- */
  {
    await addTrip(pA, { country: 'Италия', city: 'Рим', status: 'Мечтаем' })
    const romeMeta = norm(await tripCard(pA, 'Рим').locator('.trip__meta').innerText())
    ok('3.1', 'Поездка без дат: «Без дат»', romeMeta.includes('Без дат'), romeMeta)
    const counts = { all: await chipCount(pA, 'Все'), plan: await chipCount(pA, 'Планируем'), dream: await chipCount(pA, 'Мечтаем'), visited: await chipCount(pA, 'Были') }
    ok('3.2', 'Счётчики чипов: Все 2, Планируем 1, Мечтаем 1, Были 0', counts.all === 2 && counts.plan === 1 && counts.dream === 1 && counts.visited === 0, JSON.stringify(counts))
    await chip(pA, 'Были').click()
    await pA.getByText('«Были» — пока пусто').waitFor({ timeout: 5000 }).catch(() => {})
    const emptyTxt = norm(await pA.locator('main').innerText().catch(() => pA.locator('body').innerText()))
    ok('3.3', 'Фильтр «Были» пуст → «Были» — пока пусто + «Показать все», ?status=visited', /«Были» — пока пусто/.test(emptyTxt) && pA.url().includes('status=visited'), pA.url().split('#')[1])
    await shot(pA, 'A-trips-filter-empty')
    await checkScreen(pA, 'A: Поездки — пусто по фильтру')
    await pA.getByRole('button', { name: 'Показать все' }).click()
    await sleep(300)
    ok('3.4', '«Показать все» → фильтр сброшен, видны обе поездки', !pA.url().includes('status=') && (await tripCard(pA, 'Рим').count()) === 1 && (await tripCard(pA, 'Токио').count()) === 1, pA.url().split('#')[1])
    await chip(pA, 'Мечтаем').click()
    await sleep(300)
    ok('3.5', 'Фильтр «Мечтаем» → только Рим', (await tripCard(pA, 'Рим').count()) === 1 && (await tripCard(pA, 'Токио').count()) === 0)
    await chip(pA, 'Все').click()
    await addTrip(pA, { country: 'Грузия', city: 'Тбилиси', status: 'Были', from: '2026-05-01', to: '2026-05-05', photo: photo2 })
    const groups = await pA.locator('section[aria-label]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
    ok('3.6', 'Группы в порядке Планируем → Мечтаем → Были', JSON.stringify(groups) === JSON.stringify(['Планируем', 'Мечтаем', 'Были']), groups.join(' → '))
    const labels = norm((await pA.locator('.section-label').allInnerTexts()).join(' | '))
    note(`подписи групп: ${labels}`)
    ok('3.7', 'Счётчики после 3-й поездки: Все 3, Были 1', (await chipCount(pA, 'Все')) === 3 && (await chipCount(pA, 'Были')) === 1)
    await shot(pA, 'A-trips-three-groups')
    const rows = (await rest(tokA.token, 'GET', '/rest/v1/trips?select=id,city')).json ?? []
    for (const r of rows) tripId[{ 'Токио': 'tokyo', 'Рим': 'rome', 'Тбилиси': 'tbilisi' }[r.city]] = r.id
  }

  /* ---------------- 4. Экран поездки + места ---------------- */
  {
    await openTrip(pA, 'Токио')
    await pA.getByText('Пока нет мест').waitFor({ timeout: 15000 })
    const hero = norm(await pA.locator('.hero__text').innerText())
    ok('4.1', 'Экран поездки: шапка «Япония / Токио / Планируем / 12–20 мар 2027», пусто «Пока нет мест»', hero.includes('Япония') && hero.includes('Токио') && hero.includes('12–20 мар 2027') && hero.includes('Планируем'), hero)
    const heroImg = await imgLoaded(pA.locator('.hero img.cover-img'))
    ok('4.2', 'Обложка в шапке загружена', heroImg >= 0)
    await shot(pA, 'A-trip-detail-empty')
    await checkScreen(pA, 'A: Поездка — без мест')

    await openNewPlace(pA)
    await shot(pA, 'A-place-form-new')
    await checkScreen(pA, 'Форма: новое место')
    await checkSheetLayout(pA, '10.2', 'Форма нового места', null)
    // валидация места
    await submit(pA)
    await sleep(300)
    const pe = await sheetErrors(pA)
    ok('4.3', 'Место: пустое название и нет категории → ошибки', pe.includes('Добавьте название') && pe.includes('Выберите категорию'), pe)
    const starsDisabled = await sheet(pA).getByRole('radio', { name: '4 из 5' }).isDisabled()
    ok('4.4', 'Оценка недоступна при «Хотим» + подсказка', starsDisabled && (await sheet(pA).getByText('Оценку можно поставить, когда отметите «Были»').isVisible()))
    await fillPlace(pA, { title: 'Ичиран рамен', category: 'Еда', url: '2gis.kz/almaty/firm/70000001', note: 'Взять острый', photo: photo2 })
    await shot(pA, 'A-place-form-filled')
    await submit(pA)
    await waitToast(pA, 'Место добавлено')
    await sheetClosed(pA)
    await toastGone(pA)
    await addPlace(pA, { title: 'Токийская башня', category: 'Вид', url: 'https://maps.google.com/?q=Tokyo+Tower' })
    await addPlace(pA, { title: 'Парк Хаятт', category: 'Отель', status: 'Были', rating: 4, url: 'https://example.jp/hotel' })

    const p1 = placeCard(pA, 'Ичиран рамен')
    const p2 = placeCard(pA, 'Токийская башня')
    const p3 = placeCard(pA, 'Парк Хаятт')
    const pill1 = norm(await p1.locator('a.map-link').innerText().catch(() => ''))
    const href1 = await p1.locator('a.map-link').getAttribute('href').catch(() => null)
    const tgt1 = await p1.locator('a.map-link').getAttribute('target').catch(() => null)
    ok('4.5', 'Пилюля «2GIS ↗», href нормализован в https://2gis.kz/…, target=_blank', pill1 === '2GIS' && href1 === 'https://2gis.kz/almaty/firm/70000001' && tgt1 === '_blank' && (await p1.locator('a.map-link .icon, a.map-link svg').count()) > 0, `«${pill1}» ${href1} ${tgt1}`)
    const pill2 = norm(await p2.locator('a.map-link').innerText().catch(() => ''))
    ok('4.6', 'Пилюля «Google Maps ↗» для maps.google.com', pill2 === 'Google Maps', `«${pill2}»`)
    const pill3 = norm(await p3.locator('a.map-link').innerText().catch(() => ''))
    note(`пилюля для example.jp: «${pill3}»`)
    ok('4.7', 'Звёзды только у «Были»: у отеля «Оценка 4 из 5», у остальных нет', (await p3.locator('.stars').getAttribute('aria-label')) === 'Оценка 4 из 5' && (await p1.locator('.stars').count()) === 0 && (await p2.locator('.stars').count()) === 0)
    const ph = await imgLoaded(p1.locator('img.photo__img'))
    ok('4.8', 'Фото места загружено', ph >= 0)
    const groups = await pA.locator('section[aria-label]').evaluateAll((els) => els.map((e) => `${e.getAttribute('aria-label')}:${e.querySelectorAll('article.place').length}`))
    ok('4.9', 'Группы Хотим (2) → Были (1)', JSON.stringify(groups) === JSON.stringify(['Хотим:2', 'Были:1']), groups.join(' → '))
    const cc = {}
    for (const l of ['Все', 'Еда', 'Вид', 'Активность', 'Отель', 'Шопинг']) cc[l] = await chipCount(pA, l)
    ok('4.10', 'Счётчики категорий: Все 3, Еда 1, Вид 1, Активность 0, Отель 1, Шопинг 0', JSON.stringify(cc) === JSON.stringify({ 'Все': 3, 'Еда': 1, 'Вид': 1, 'Активность': 0, 'Отель': 1, 'Шопинг': 0 }), JSON.stringify(cc))
    const heroMeta = norm(await pA.locator('.hero__meta').innerText())
    ok('4.11', 'Шапка: «3 места»', heroMeta.includes('3 места'), heroMeta)
    await shot(pA, 'A-trip-detail-3-places')
    await checkScreen(pA, 'A: Поездка — 3 места', ['Hyatt'])
    const placeRows = (await rest(tokA.token, 'GET', `/rest/v1/places?select=*&trip_id=eq.${tripId.tokyo}`)).json ?? []
    const r1 = placeRows.find((p) => p.title === 'Ичиран рамен')
    const pf = sql(`select name, (metadata->>'size')::int as size from storage.objects where bucket_id='photos' and name like '${uidA}/place/%'`)
    ok('4.12', 'Фото места: путь <uidA>/place/…, ≤ ~200 KB', pf?.length === 1 && pf[0].name === r1?.photo_path && pf[0].size <= 210 * 1024, `${pf?.[0]?.name?.replace(uidA, '<uidA>')} ${pf?.[0]?.size} B`)

    await chip(pA, 'Еда').click()
    await sleep(300)
    ok('4.13', 'Фильтр «Еда» → ?cat=food, только рамен', pA.url().includes('cat=food') && (await pA.locator('article.place').count()) === 1 && (await p1.count()) === 1, pA.url().split('#')[1])
    await shot(pA, 'A-trip-detail-filter-food')
    await chip(pA, 'Шопинг').click()
    await sleep(300)
    const fe = norm(await pA.locator('body').innerText())
    ok('4.14', 'Фильтр «Шопинг» пуст → «В категории «Шопинг» пусто» + «Показать все места»', fe.includes('В категории «Шопинг» пусто') && (await pA.getByRole('button', { name: 'Показать все места' }).isVisible()))
    await shot(pA, 'A-trip-detail-filter-empty')
    await checkScreen(pA, 'A: Поездка — пусто по фильтру')
    // Новое место из фильтра: категория предвыбрана
    await openNewPlace(pA)
    const preChecked = await sheet(pA).locator('.choice-grid [aria-checked=true]').innerText().catch(() => '')
    ok('4.15', 'Новое место при фильтре «Шопинг» → категория «Шопинг» предвыбрана', norm(preChecked) === 'Шопинг', norm(preChecked))
    await sheet(pA).getByRole('button', { name: 'Отмена' }).click()
    await sheetClosed(pA)
    await pA.getByRole('button', { name: 'Показать все места' }).click()
    await sleep(300)
    ok('4.16', '«Показать все места» → 3 места, без ?cat', (await pA.locator('article.place').count()) === 3 && !pA.url().includes('cat='))

    // Были → Хотим сбрасывает оценку
    await openEditPlace(pA, 'Парк Хаятт')
    await shot(pA, 'A-place-form-edit')
    await checkScreen(pA, 'Форма: редактирование места', ['example.jp', 'hotel'])
    await checkSheetLayout(pA, '10.3', 'Форма редактирования места', 'Удалить место')
    await fillPlace(pA, { status: 'Хотим' })
    const starOff = await sheet(pA).locator('.star-input [aria-checked=true]').count()
    await submit(pA)
    await waitToast(pA, 'Сохранено')
    await sheetClosed(pA)
    await sleep(800)
    const db = sql(`select status, rating from public.places where id='${placeRows.find((p) => p.title === 'Парк Хаятт')?.id}'`)
    ok('4.17', '«Были» → «Хотим»: звёзды сброшены в форме, в БД rating is null', starOff === 0 && db?.[0]?.status === 'want' && db?.[0]?.rating === null, JSON.stringify(db))
    ok('4.18', 'После смены статуса у отеля нет звёзд, группа «Были» исчезла', (await p3.locator('.stars').count()) === 0 && (await pA.locator('section[aria-label="Были"]').count()) === 0)
    // Возвращаем «Были» 5 — пригодится для проверки «Хотим»→«Были» без оценки
    await openEditPlace(pA, 'Парк Хаятт')
    await fillPlace(pA, { status: 'Были' })
    const ratingAfter = await sheet(pA).locator('.star-input [aria-checked=true]').count()
    ok('4.19', 'Снова «Были»: старая оценка не вернулась (0 звёзд)', ratingAfter === 0)
    await fillPlace(pA, { rating: 5 })
    await submit(pA)
    await waitToast(pA, 'Сохранено')
    await sheetClosed(pA)
    await toastGone(pA)
    ok('4.20', '«Были» с оценкой 5 → «Оценка 5 из 5»', (await p3.locator('.stars').getAttribute('aria-label').catch(() => '')) === 'Оценка 5 из 5')

    // Редактирование поездки — шторка
    await openEditTrip(pA)
    await shot(pA, 'A-trip-form-edit')
    await checkScreen(pA, 'Форма: редактирование поездки')
    await checkSheetLayout(pA, '10.4', 'Форма редактирования поездки', 'Удалить поездку')
    await sheet(pA).getByRole('button', { name: 'Отмена' }).click()
    await sheetClosed(pA)
  }

  /* ---------------- 9. «Назад» сохраняет фильтр; прямая ссылка ---------------- */
  {
    await pA.getByRole('button', { name: 'Назад к поездкам' }).click()
    await pA.getByRole('heading', { name: 'Поездки' }).waitFor()
    const meta = norm(await tripCard(pA, 'Токио').locator('.trip__meta').innerText())
    ok('5.1', 'Список: у Токио «3 места»', meta.includes('3 места'), meta)
    await chip(pA, 'Планируем').click()
    await sleep(300)
    await openTrip(pA, 'Токио')
    await pA.getByRole('button', { name: 'Назад к поездкам' }).click()
    await pA.getByRole('heading', { name: 'Поездки' }).waitFor()
    await sleep(300)
    const pressed = await chip(pA, 'Планируем').getAttribute('aria-pressed')
    ok('9.1', '«Назад» с экрана поездки сохраняет фильтр ?status=plan', pA.url().includes('status=plan') && pressed === 'true', pA.url().split('#')[1])
    await chip(pA, 'Все').click()

    const ctx = await browser.newContext({ ...iphone, storageState: await A.ctx.storageState() })
    const p = await ctx.newPage()
    const log = instrument(p, 'A-direct')
    await p.goto(`${BASE}#/trips/${tripId.tokyo}?cat=food`)
    await p.locator('article.place').first().waitFor({ timeout: 15000 })
    await sleep(500)
    const n = await p.locator('article.place').count()
    const pr = await chip(p, 'Еда').getAttribute('aria-pressed')
    ok('9.2', 'Прямая ссылка #/trips/<id>?cat=food: фильтр «Еда», 1 место', n === 1 && pr === 'true', `${n} мест, Еда pressed=${pr}`)
    await shot(p, 'A-direct-link-cat-food')
    await p.getByRole('button', { name: 'Назад к поездкам' }).click()
    const back = await waitFor(async () => p.url().endsWith('#/trips') && (await p.getByRole('heading', { name: 'Поездки' }).isVisible()), 8000)
    ok('9.3', '«Назад» после прямой ссылки → список поездок', back >= 0, p.url().split('#')[1])
    await p.goto(`${BASE}#/trips/00000000-0000-0000-0000-000000000000`)
    await p.getByText('Поездка не найдена').waitFor({ timeout: 15000 }).catch(() => {})
    ok('9.4', 'Ссылка на несуществующую поездку → «Поездка не найдена» + «К поездкам»', (await p.getByText('Поездка не найдена').isVisible()) && (await p.getByRole('button', { name: 'К поездкам', exact: true }).isVisible()))
    await shot(p, 'A-trip-not-found')
    await checkScreen(p, 'Поездка не найдена')
    await p.goto(`${BASE}#/trips/not-a-uuid`)
    await sleep(3000)
    const bad = norm(await p.locator('body').innerText())
    ok('9.5', 'Ссылка с не-UUID id → понятное состояние, без pageerror', /не найдена|Не получилось/i.test(bad) && log.pageErrors.length === 0, bad.slice(0, 120))
    await shot(p, 'A-trip-bad-id')
    await ctx.close()
  }

  /* ---------------- 6. Realtime A ↔ B ---------------- */
  {
    await goTrips(pB)
    await tripCard(pB, 'Токио').waitFor({ timeout: 15000 })
    await sleep(1500)
    await shot(pB, 'B-trips-list')
    await checkScreen(pB, 'B: Поездки — список')
    ok('6.0', 'B видит поездки A (общие)', (await pB.locator('a.card.trip').count()) === 3)

    await addTrip(pA, { country: 'Франция', city: 'Париж', status: 'Мечтаем' })
    const t1 = await waitFor(async () => (await tripCard(pB, 'Париж').count()) > 0, 10000)
    ok('6.1', 'Realtime: A создал поездку → у B появилась (≤ 5 с)', t1 >= 0 && t1 <= 5000, `${t1} мс`)
    const cntB = await chipCount(pB, 'Все')
    ok('6.1b', 'У B счётчик «Все» обновился до 4', cntB === 4, `${cntB}`)
    await openTrip(pA, 'Париж')
    await openEditTrip(pA)
    await fillTrip(pA, { city: 'Ницца' })
    await submit(pA)
    await waitToast(pA, 'Сохранено')
    await sheetClosed(pA)
    const t2 = await waitFor(async () => (await tripCard(pB, 'Ницца').count()) > 0 && (await tripCard(pB, 'Париж').count()) === 0, 10000)
    ok('6.2', 'Realtime: A переименовал → у B «Франция → Ницца» (≤ 5 с)', t2 >= 0 && t2 <= 5000, `${t2} мс`)
    ok('6.2b', 'У A шапка обновилась на «Ницца» сразу после сохранения', norm(await pA.locator('.hero__city').innerText()) === 'Ницца')
    // Удаление через форму (8: способ 2)
    await openEditTrip(pA)
    await sheet(pA).getByRole('button', { name: 'Удалить поездку' }).click()
    await pA.locator('.dialog').waitFor()
    const dlg = norm(await pA.locator('.dialog').innerText())
    await shot(pA, 'A-delete-trip-dialog-from-form')
    await checkScreen(pA, 'Диалог удаления поездки (из формы)')
    ok('8.1', 'Диалог удаления из формы: «Удалить поездку?», «Ницца» удалится для вас обоих', dlg.includes('Удалить поездку?') && dlg.includes('«Ницца» удалится для вас обоих'), dlg)
    await pA.locator('.dialog').getByRole('button', { name: 'Удалить поездку' }).click()
    await waitToast(pA, 'Поездка удалена')
    const onList = await waitFor(async () => (await pA.getByRole('heading', { name: 'Поездки' }).isVisible()) && (await pA.locator('section.sheet').count()) === 0, 8000)
    ok('8.2', 'После удаления из формы: шторка закрыта, A на списке, карточки нет', onList >= 0 && (await tripCard(pA, 'Ницца').count()) === 0, pA.url().split('#')[1])
    await shot(pA, 'A-after-delete-from-form')
    const t3 = await waitFor(async () => (await tripCard(pB, 'Ницца').count()) === 0, 10000)
    ok('6.3', 'Realtime: A удалил поездку → у B исчезла (≤ 5 с)', t3 >= 0 && t3 <= 5000, `${t3} мс`)

    // Счётчик мест у B на списке: A добавляет место в Рим
    await openTrip(pA, 'Рим')
    await addPlace(pA, { title: 'Колизей', category: 'Активность' })
    const t4 = await waitFor(async () => norm(await tripCard(pB, 'Рим').locator('.trip__meta').innerText()).includes('1 место'), 10000)
    ok('6.4', 'Realtime: у B на списке у Рима «1 место» (≤ 5 с)', t4 >= 0 && t4 <= 5000, `${t4} мс; ${norm(await tripCard(pB, 'Рим').locator('.trip__meta').innerText())}`)
    ok('5.2', 'Склонение: «1 место» (Рим), «3 места» (Токио) у B', norm(await tripCard(pB, 'Токио').locator('.trip__meta').innerText()).includes('3 места'))
    await shot(pB, 'B-trips-counts')

    // B на экране Токио, A добавляет/правит/удаляет место
    await pA.getByRole('button', { name: 'Назад к поездкам' }).click()
    await pA.getByRole('heading', { name: 'Поездки' }).waitFor()
    await openTrip(pA, 'Токио')
    await openTrip(pB, 'Токио')
    await pB.locator('article.place').first().waitFor()
    await sleep(1500)
    await shot(pB, 'B-trip-detail')
    await checkScreen(pB, 'B: Поездка Токио', ['Hyatt'])
    await addPlace(pA, { title: 'Рынок Цукидзи', category: 'Шопинг' })
    const t5 = await waitFor(async () => (await placeCard(pB, 'Рынок Цукидзи').count()) > 0, 10000)
    ok('6.5', 'Realtime: A добавил место → у B на экране поездки (≤ 5 с)', t5 >= 0 && t5 <= 5000, `${t5} мс`)
    ok('6.5b', 'У B счётчики обновились: Все 4, Шопинг 1, шапка «4 места»', (await chipCount(pB, 'Все')) === 4 && (await chipCount(pB, 'Шопинг')) === 1 && norm(await pB.locator('.hero__meta').innerText()).includes('4 места'))
    await openEditPlace(pA, 'Рынок Цукидзи')
    await fillPlace(pA, { title: 'Рынок Тоёсу', status: 'Были', rating: 3 })
    await submit(pA)
    await waitToast(pA, 'Сохранено')
    await sheetClosed(pA)
    const t6 = await waitFor(async () => (await placeCard(pB, 'Рынок Тоёсу').locator('.stars').count()) > 0 && (await placeCard(pB, 'Рынок Цукидзи').count()) === 0, 10000)
    ok('6.6', 'Realtime: A изменил место (название, «Были», 3★) → у B (≤ 5 с)', t6 >= 0 && t6 <= 5000, `${t6} мс`)
    await shot(pB, 'B-realtime-place-edit')
    await openEditPlace(pA, 'Рынок Тоёсу')
    await sheet(pA).getByRole('button', { name: 'Удалить место' }).click()
    await pA.locator('.dialog').waitFor()
    await shot(pA, 'A-delete-place-dialog')
    await pA.locator('.dialog').getByRole('button', { name: 'Удалить' }).click()
    await waitToast(pA, 'Удалено')
    await sheetClosed(pA)
    const t7 = await waitFor(async () => (await placeCard(pB, 'Рынок Тоёсу').count()) === 0, 10000)
    ok('6.7', 'Realtime: A удалил место → у B исчезло (≤ 5 с)', t7 >= 0 && t7 <= 5000, `${t7} мс`)
    // Realtime правки поездки на экране поездки у B
    await openEditTrip(pA)
    await fillTrip(pA, { to: '2027-03-25' })
    await submit(pA)
    await waitToast(pA, 'Сохранено')
    await sheetClosed(pA)
    await toastGone(pA)
    const t8 = await waitFor(async () => norm(await pB.locator('.hero__meta').innerText()).includes('12–25 мар 2027'), 10000)
    ok('6.8', 'Realtime: A изменил даты поездки → у B в шапке «12–25 мар 2027»', t8 >= 0 && t8 <= 5000, `${t8} мс`)
  }

  /* ---------------- 7. Общий доступ: B правит поездку и место A ---------------- */
  {
    const before = (await rest(tokA.token, 'GET', `/rest/v1/trips?select=cover_path&id=eq.${tripId.tokyo}`)).json?.[0]?.cover_path
    await openEditTrip(pB)
    await fillTrip(pB, { photo: photo2, status: 'Мечтаем' })
    await submit(pB)
    const toastB = await waitToast(pB, '', 30000).then((t) => t.innerText()).catch(() => 'нет тоста')
    await sheetClosed(pB).catch(() => {})
    const row = (await rest(tokB.token, 'GET', `/rest/v1/trips?select=*&id=eq.${tripId.tokyo}`)).json?.[0]
    ok('7.1', 'B редактирует поездку A (статус + новая обложка) → «Сохранено»', /Сохранено/.test(toastB) && row?.status === 'dream' && row?.cover_path?.startsWith(`${uidB}/trip/`), `тост «${norm(toastB)}», cover=${row?.cover_path?.replace(uidB, '<uidB>')}`)
    await sleep(1500)
    const old = sql(`select name from storage.objects where bucket_id='photos' and name='${before}'`)
    ok('7.2', 'Старая обложка A осталась в Storage (известный P2: B не может удалить чужой файл)', old?.length === 1, `${before?.replace(uidA, '<uidA>')} → ${old?.length ? 'есть' : 'нет'}`)
    const tA = await waitFor(async () => norm(await pA.locator('.hero__meta').innerText()).includes('Мечтаем'), 10000)
    const heroA = await imgLoaded(pA.locator('.hero img.cover-img'))
    ok('7.3', 'A видит новую обложку и статус от B без перезагрузки', tA >= 0 && heroA >= 0, `${tA} мс`)
    await shot(pA, 'A-sees-B-cover')
    await openEditPlace(pB, 'Токийская башня')
    await fillPlace(pB, { note: 'Вечером, на закате' })
    await submit(pB)
    await waitToast(pB, 'Сохранено')
    await sheetClosed(pB)
    const n = await waitFor(async () => norm(await placeCard(pA, 'Токийская башня').innerText()).includes('Вечером, на закате'), 10000)
    ok('7.4', 'B редактирует место A → успех, A видит заметку', n >= 0, `${n} мс`)
    await toastGone(pB)
    await shot(pB, 'B-edited-A-place')
    // B создаёт своё место с фото в поездке A
    await addPlace(pB, { title: 'Сибуя', category: 'Вид', photo: photo1 })
    ok('7.5', 'B добавляет место с фото в поездку A', (await placeCard(pA, 'Сибуя').count()) > 0 || (await waitFor(async () => (await placeCard(pA, 'Сибуя').count()) > 0, 8000)) >= 0)
  }

  /* ---------------- 8. Удаление поездки через «…» + каскад + B на экране ---------------- */
  {
    // Тбилиси: обложка A + место A с фото; B смотрит на экран Тбилиси.
    await pA.getByRole('button', { name: 'Назад к поездкам' }).click()
    await pA.getByRole('heading', { name: 'Поездки' }).waitFor()
    await openTrip(pA, 'Тбилиси')
    await addPlace(pA, { title: 'Серные бани', category: 'Активность', status: 'Были', rating: 4, photo: photo1 })
    await pB.getByRole('button', { name: 'Назад к поездкам' }).click()
    await pB.getByRole('heading', { name: 'Поездки' }).waitFor()
    await openTrip(pB, 'Тбилиси')
    await placeCard(pB, 'Серные бани').waitFor({ timeout: 10000 })
    await sleep(1500)
    const files = sql(`select name from storage.objects where bucket_id='photos' and name like '${uidA}/%'`) ?? []
    const tb = (await rest(tokA.token, 'GET', `/rest/v1/trips?select=cover_path&id=eq.${tripId.tbilisi}`)).json?.[0]
    const pl = (await rest(tokA.token, 'GET', `/rest/v1/places?select=id,photo_path&trip_id=eq.${tripId.tbilisi}`)).json ?? []
    const mine = [tb?.cover_path, ...pl.map((p) => p.photo_path)].filter(Boolean)
    note(`Тбилиси: обложка + ${pl.length} мест, файлов A к удалению: ${mine.length}, в Storage у A сейчас ${files.length}`)
    const errsB = B.log.pageErrors.length

    await openTripMenu(pA)
    await shot(pA, 'A-trip-action-sheet')
    await checkScreen(pA, 'Меню «…» поездки')
    const menuTitle = norm(await pA.locator('.action-sheet__title').innerText())
    ok('8.3', 'Меню «…»: заголовок «Грузия → Тбилиси», пункты «Редактировать», «Удалить», «Отмена»', menuTitle === 'Грузия → Тбилиси' && (await pA.locator('.action-sheet button').count()) === 3, menuTitle)
    await pA.locator('.action-sheet').getByRole('button', { name: 'Удалить поездку' }).click()
    await pA.locator('.dialog').waitFor()
    const dlg = norm(await pA.locator('.dialog').innerText())
    ok('8.4', 'Диалог: «Тбилиси» и место в ней удалятся для вас обоих', dlg.includes('«Тбилиси» и место в ней удалятся для вас обоих'), dlg)
    await shot(pA, 'A-delete-trip-dialog')
    await checkScreen(pA, 'Диалог удаления поездки (из меню)')
    // Отмена — ничего не удаляется
    await pA.locator('.dialog').getByRole('button', { name: 'Отмена' }).click()
    await sleep(300)
    ok('8.5', '«Отмена» в диалоге: поездка на месте', (await pA.locator('.hero__city', { hasText: 'Тбилиси' }).count()) === 1 && (await pA.locator('.dialog').count()) === 0)
    await openTripMenu(pA)
    await pA.locator('.action-sheet').getByRole('button', { name: 'Удалить поездку' }).click()
    await pA.locator('.dialog').getByRole('button', { name: 'Удалить поездку' }).click()
    await waitToast(pA, 'Поездка удалена')
    const onList = await waitFor(async () => pA.getByRole('heading', { name: 'Поездки' }).isVisible(), 8000)
    ok('8.6', 'После удаления A на списке, карточки Тбилиси нет', onList >= 0 && (await tripCard(pA, 'Тбилиси').count()) === 0, pA.url().split('#')[1])
    await sleep(2000)
    const plDb = sql(`select count(*)::int as n from public.places where trip_id='${tripId.tbilisi}'`)
    const trDb = sql(`select count(*)::int as n from public.trips where id='${tripId.tbilisi}'`)
    ok('8.7', 'БД: поездка удалена, места удалены каскадом', plDb?.[0]?.n === 0 && trDb?.[0]?.n === 0, JSON.stringify({ places: plDb, trips: trDb }))
    const left = sql(`select name from storage.objects where bucket_id='photos' and name in (${mine.map((m) => `'${m}'`).join(',') || "''"})`)
    ok('8.8', 'Storage: обложка и фото места A удалены', left?.length === 0 && mine.length === 2, `осталось ${left?.length} из ${mine.length}`)
    const tB = await waitFor(async () => pB.getByText('Поездка не найдена').isVisible(), 10000)
    await sleep(500)
    await shot(pB, 'B-trip-deleted-by-A')
    const bTxt = norm(await pB.locator('body').innerText())
    ok('8.9', 'B на экране удалённой поездки → «Поездка не найдена», нет pageerror', tB >= 0 && B.log.pageErrors.length === errsB, `${tB} мс; ${bTxt.slice(0, 120)}`)
    const heroLeft = await pB.locator('.hero__city').count()
    const fabLeft = await pB.locator('button.fab').count()
    ok('8.10', 'B: шапка/FAB/меню удалённой поездки не остались', heroLeft === 0 && fabLeft === 0 && (await pB.getByRole('button', { name: 'Действия с поездкой' }).count()) === 0, `hero=${heroLeft} fab=${fabLeft}`)
    await checkScreen(pB, 'B: поездка удалена')
    await pB.getByRole('button', { name: 'К поездкам', exact: true }).click()
    await pB.getByRole('heading', { name: 'Поездки' }).waitFor()
    ok('8.11', 'B: «К поездкам» → список без Тбилиси', (await tripCard(pB, 'Тбилиси').count()) === 0)
  }

  /* ---------------- 12. Офлайн ---------------- */
  {
    await openTrip(pA, 'Рим')
    await openEditTrip(pA)
    await fillTrip(pA, { city: 'Рим офлайн' })
    await A.ctx.setOffline(true)
    await submit(pA)
    const t = await waitToast(pA, '', 15000).then((x) => x.innerText()).catch(() => 'нет тоста')
    await shot(pA, 'A-offline-trip-save')
    ok('12.1', 'Офлайн при сохранении поездки → понятный тост', /Нет связи/.test(t), norm(t))
    ok('12.2', 'Офлайн: форма поездки не закрылась, введённое на месте', (await sheet(pA).isVisible()) && (await sheet(pA).getByLabel('Город').inputValue()) === 'Рим офлайн')
    await A.ctx.setOffline(false)
    await sheet(pA).getByRole('button', { name: 'Отмена' }).click()
    await sheetClosed(pA)
    await toastGone(pA)
    await openNewPlace(pA)
    await fillPlace(pA, { title: 'Пантеон', category: 'Вид' })
    await A.ctx.setOffline(true)
    await submit(pA)
    const t2 = await waitToast(pA, '', 15000).then((x) => x.innerText()).catch(() => 'нет тоста')
    await shot(pA, 'A-offline-place-save')
    ok('12.3', 'Офлайн при сохранении места → понятный тост', /Нет связи/.test(t2), norm(t2))
    ok('12.4', 'Офлайн: форма места не закрылась', (await sheet(pA).isVisible()) && (await sheet(pA).getByLabel('Название').inputValue()) === 'Пантеон')
    // Офлайн с фото
    await fillPlace(pA, { photo: photo2 })
    await toastGone(pA)
    await submit(pA)
    const t3 = await waitToast(pA, '', 15000).then((x) => x.innerText()).catch(() => 'нет тоста')
    ok('12.5', 'Офлайн с фото → тост «Нет связи…»', /Нет связи/.test(t3), norm(t3))
    await A.ctx.setOffline(false)
    await sleep(800)
    await toastGone(pA)
    await submit(pA)
    const back = await waitToast(pA, 'Место добавлено', 20000).then(() => true).catch(() => false)
    ok('12.6', 'Сеть вернулась → место сохраняется', back)
    await sheetClosed(pA).catch(() => {})
    await toastGone(pA)
  }

  /* ---------------- 11. Состояния загрузки/ошибки ---------------- */
  {
    await pA.route('**/rest/v1/places**', (r) => r.abort())
    await pA.reload()
    const e = await waitFor(async () => (await pA.getByText('Не получилось загрузить места').count()) > 0, 15000)
    await sleep(300)
    await shot(pA, 'A-trip-detail-error')
    ok('11.1', 'Экран поездки: ошибка загрузки — русский текст + «Повторить»', e >= 0 && (await pA.getByRole('button', { name: /Повтор/ }).count()) > 0, norm(await pA.locator('body').innerText()).slice(0, 120))
    await checkScreen(pA, 'A: поездка — ошибка')
    await pA.unroute('**/rest/v1/places**')
    await pA.route('**/rest/v1/places**', async (r) => { await sleep(2500); await r.continue().catch(() => {}) })
    await pA.reload()
    const sk = await pA.locator('[aria-busy=true]').first().waitFor({ timeout: 5000 }).then(() => true).catch(() => false)
    await shot(pA, 'A-trip-detail-loading')
    ok('11.2', 'Экран поездки: скелетон загрузки', sk)
    await pA.unroute('**/rest/v1/places**')
    await sleep(3000)
    await pA.route('**/rest/v1/trips**', (r) => r.abort())
    await pA.getByRole('button', { name: 'Назад к поездкам' }).click()
    const e2 = await waitFor(async () => (await pA.getByRole('button', { name: /Повтор/ }).count()) > 0, 15000)
    await shot(pA, 'A-trips-error')
    ok('11.3', 'Список поездок: ошибка загрузки + «Повторить»', e2 >= 0, norm(await pA.locator('body').innerText()).slice(0, 120))
    await checkScreen(pA, 'A: Поездки — ошибка')
    await pA.unroute('**/rest/v1/trips**')
    await pA.getByRole('button', { name: /Повтор/ }).first().click()
    const rec = await waitFor(async () => (await tripCard(pA, 'Токио').count()) > 0, 15000)
    ok('11.4', '«Повторить» после ошибки → список загружен', rec >= 0)
  }

  /* ---------------- 1.9 Сессия после «перезапуска» ---------------- */
  {
    const ctx2 = await browser.newContext({ ...iphone, storageState: await A.ctx.storageState() })
    const p2 = await ctx2.newPage()
    await p2.goto(`${BASE}#/trips`)
    const t = await waitFor(async () => p2.getByRole('heading', { name: 'Поездки' }).isVisible(), 15000)
    ok('1.9', 'Сессия переживает перезапуск, открывается #/trips', t >= 0 && (await tripCard(p2, 'Токио').count()) >= 0)
    await ctx2.close()
  }

  const allSmall = usabilityReport.flatMap((u) => u.small.map((s) => `${u.screen}: ${s}`))
  const allFonts = usabilityReport.flatMap((u) => u.fonts.map((s) => `${u.screen}: ${s}`))
  const allH = usabilityReport.filter((u) => u.hScroll).map((u) => `${u.screen} (${u.scrollW}px)`)
  const allLatin = usabilityReport.filter((u) => u.latin.length).map((u) => `${u.screen}: ${u.latin.join(', ')}`)
  ok('11.5', `Тап-зоны ≥ 44×44 (${usabilityReport.length} экранов)`, allSmall.length === 0, allSmall.join(' ; '))
  ok('11.6', 'Поля ввода ≥ 16 px (включая нативный date)', allFonts.length === 0, allFonts.join(' ; '))
  ok('11.7', 'Нет горизонтального скролла', allH.length === 0, allH.join(' ; '))
  ok('11.8', 'Нет латиницы в интерфейсе (кроме 2GIS/Google Maps и данных)', allLatin.length === 0, allLatin.join(' ; '))
  ok('11.9', '<html lang="ru">', usabilityReport.every((u) => u.lang === 'ru'))
  for (const L of [A.log, B.log]) {
    ok(`11.10${L.who}`, `${L.who}: нет pageerror`, L.pageErrors.length === 0, L.pageErrors.join(' ; '))
    const ce = L.consoleErrors.filter((e) => !/Failed to load resource|network connection was lost|Internet connection appears to be offline|Load failed|access control checks|net::|save trip|save place|Сеть|TypeError: Load failed/i.test(e))
    note(`${L.who}: console.error всего ${L.consoleErrors.length}, без сетевых/офлайн: ${ce.length}`)
    if (ce.length) note(ce.slice(0, 10).join('\n    '))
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
  fs.writeFileSync(path.join(SHOTS, 'results.json'), JSON.stringify({ results, usability: usabilityReport.map(({ text, ...u }) => u) }, null, 2))
  process.exit(results.some((r) => r.status === 'FAIL') ? 1 : 0)
}
