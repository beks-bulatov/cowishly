// Cowishly — QA Этапа 6 («Вместе», профиль: имя и аватар, шапка поездки) на ЖИВОМ QA-проекте Supabase, два пользователя.
// WebKit + iPhone 13 (390×844), serviceWorkers: 'block'.
// Креды и ключи — ТОЛЬКО из окружения (см. tests/README.md). В файле секретов нет.
//
// Запуск: node tests/stage6.mjs   (env как у stage4/5.mjs + `vite preview` QA-сборки, нужен Supabase CLI для read-only SQL)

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
const SHOTS = process.env.SHOTS_DIR ?? path.join(REPO, 'qa/screenshots/stage6')
const FX = need('FIXTURES_DIR')
fs.mkdirSync(SHOTS, { recursive: true })
const photo1 = path.join(FX, 'photo1-4000x3000.jpg')
const photo2 = path.join(FX, 'photo2-3000x4000.jpg')
const HEADER_CITY = 'Шапка-QA'

/* ------------------------------------------------------------------ utils */
const results = []
const ok = (id, name, cond, extra = '') => {
  results.push({ id, name, status: cond ? 'PASS' : 'FAIL', extra })
  console.log(`${cond ? 'PASS' : 'FAIL'} [${id}] ${name}${extra ? ' — ' + extra : ''}`)
  return cond
}
const note = (msg) => console.log(`  · ${msg}`)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const norm = (s) => (s ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim()
let shotN = 0
const shot = async (page, name) => {
  const f = path.join(SHOTS, `${String(++shotN).padStart(2, '0')}-${name}.png`)
  await page.screenshot({ path: f })
  return path.relative(REPO, f)
}
const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
const fmtDate = (iso) => { const d = new Date(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` }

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
const uuidOk = (s) => /^[0-9a-f-]{36}$/i.test(s)
const avatarObjects = (uid) => (uuidOk(uid) ? sql(`select name, (metadata->>'size')::int as size, metadata->>'mimetype' as mime from storage.objects where bucket_id = 'photos' and name like '${uid}/avatar/%' order by created_at`) : null)
const bucketRow = (id) => (uuidOk(id) ? (sql(`select status, done_at, category, note, created_by from public.bucket_items where id = '${id}'`) ?? [])[0] ?? null : null)
const profileRow = (uid) => (uuidOk(uid) ? (sql(`select display_name, avatar_path from public.profiles where id = '${uid}'`) ?? [])[0] ?? null : null)

async function listFiles(token, uid, entity) {
  const r = await rest(token, 'POST', '/storage/v1/object/list/photos', { prefix: `${uid}/${entity}`, limit: 1000 })
  return (r.json ?? []).filter((o) => o.id).map((o) => ({ name: `${uid}/${entity}/${o.name}`, size: o.metadata?.size }))
}

/** Планы «Вместе» (свои), аватар (файлы + avatar_path), имя → исходное; тестовая поездка для шапки. */
async function cleanup(token, uid, name) {
  await rest(token, 'DELETE', `/rest/v1/bucket_items?created_by=eq.${uid}`)
  await rest(token, 'PATCH', `/rest/v1/profiles?id=eq.${uid}`, { display_name: name, avatar_path: null })
  const files = await listFiles(token, uid, 'avatar')
  if (files.length) await rest(token, 'DELETE', '/storage/v1/object/photos', { prefixes: files.map((f) => f.name) })
  await rest(token, 'DELETE', `/rest/v1/places?created_by=eq.${uid}&title=like.${encodeURIComponent('Место-шапка*')}`)
  await rest(token, 'DELETE', `/rest/v1/trips?created_by=eq.${uid}&city=eq.${encodeURIComponent(HEADER_CITY)}`)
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

async function usability(page, screen) {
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
  let t = r.text.replace(/[\w.+-]+@[\w.-]+/g, ' ')
  for (const a of ['Cowishly', 'JPEG', 'PNG', 'HEIC', 'QA']) t = t.split(a).join(' ')
  const latin = [...new Set(t.match(/[A-Za-z][A-Za-z'’-]{2,}/g) ?? [])]
  return { ...r, latin, screen }
}
const usabilityReport = []
async function checkScreen(page, screen) {
  const u = await usability(page, screen)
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
const anyToastText = (page, timeout = 15000) => waitToast(page, '', timeout).then((x) => x.innerText()).catch(() => 'нет тоста')
async function toastGone(page) { await page.locator('.toast').first().waitFor({ state: 'detached', timeout: 10000 }).catch(() => {}) }
async function sheetClosed(page) { await page.locator('section.sheet').waitFor({ state: 'detached', timeout: 15000 }) }
async function sheetOpen(page) { await page.locator('section.sheet').waitFor(); await sleep(350) }
const sheet = (page) => page.locator('section.sheet')
async function submit(page) { await page.locator('section.sheet .sheet__header button[type=submit]').click() }
async function sheetErrors(page) { return norm((await sheet(page).locator('.field__error').allInnerTexts()).join(' | ')) }

/* --------------------------------------------------------- «Вместе» helpers */
async function goTab(page, name, heading = name) {
  await page.locator('nav.tabbar').getByRole('link', { name }).click()
  await page.getByRole('heading', { name: heading, level: 1 }).waitFor({ timeout: 15000 })
}
const card = (page, title) => page.locator('article.bucket', { has: page.locator('.bucket__title').getByText(title, { exact: true }) })
const segBtn = (page, label) => page.locator('.segment').first().getByRole('button', { name: new RegExp(`^${label}`) })
async function segCount(page, label) {
  const t = await segBtn(page, label).locator('.segment__count').innerText().catch(() => null)
  return t == null ? null : Number(t)
}
async function titles(page) { return page.locator('article.bucket .bucket__title').allInnerTexts() }
async function openNewPlan(page) {
  const fab = page.locator('button.fab')
  if (await fab.isVisible().catch(() => false)) await fab.click()
  else await page.getByRole('button', { name: 'Добавить план' }).first().click()
  await sheetOpen(page)
}
async function fillPlan(page, { title, category, note: n, status }) {
  const s = sheet(page)
  if (title !== undefined) await s.getByLabel(/^Что хотим сделать/).fill(title)
  if (category) await s.locator('.choice-grid').getByRole('radio', { name: category }).click()
  if (n !== undefined) await s.getByLabel(/^Заметка/).fill(n)
  if (status) await s.locator('.segment').getByRole('radio', { name: status, exact: true }).click()
}
async function addPlan(page, data) {
  await openNewPlan(page)
  await fillPlan(page, data)
  await submit(page)
  await waitToast(page, 'План добавлен')
  await sheetClosed(page)
  await toastGone(page)
}
async function openEditPlan(page, title) {
  await page.getByRole('button', { name: `Изменить «${title}»` }).click()
  await sheetOpen(page)
}
async function planId(token, title) {
  const r = await rest(token, 'GET', `/rest/v1/bucket_items?select=id&title=eq.${encodeURIComponent(title)}`)
  return r.json?.[0]?.id ?? null
}
async function setTabUI(page, label) { await segBtn(page, label).click(); await sleep(250) }

/* ------------------------------------------------------- профиль helpers */
async function openName(page) {
  await page.locator('.group button.row', { hasText: 'Имя' }).click()
  await sheetOpen(page)
}
async function pickAvatar(page, file) {
  await page.locator('.avatar-edit__btn').click()
  await page.locator('.action-sheet').waitFor()
  await sleep(250)
  const [fc] = await Promise.all([
    page.waitForEvent('filechooser', { timeout: 10000 }),
    page.locator('.action-sheet').getByRole('button', { name: 'Выбрать фото' }).click(),
  ])
  await fc.setFiles(file)
}
const myAvatarImg = (page) => page.locator('.profile-head .avatar--lg img')
const partnerRow = (page) => page.locator('.row', { has: page.locator('.row__sub', { hasText: 'в Cowishly с' }) })
async function imgLoaded(loc, timeout = 15000) {
  return waitFor(async () => (await loc.evaluate((i) => i.complete && i.naturalWidth).catch(() => 0)) > 0, timeout)
}

/* =================================================================== MAIN */
const browser = await webkit.launch()
const tokA = await signIn(USERS.A)
const tokB = await signIn(USERS.B)
const uidA = tokA.uid
const uidB = tokB.uid
await cleanup(tokA.token, uidA, USERS.A.name)
await cleanup(tokB.token, uidB, USERS.B.name)
note(`планов в QA после очистки: ${((await rest(tokA.token, 'GET', '/rest/v1/bucket_items?select=id')).json ?? []).length}`)

let A, B
let headerTripId = null
try {
  A = await login(browser, USERS.A, 'A')
  B = await login(browser, USERS.B, 'B')
  const pA = A.page
  const pB = B.page

  /* ---------------- 1. Пусто → «Новый план» ---------------- */
  await goTab(pA, 'Вместе')
  await goTab(pB, 'Вместе')
  const emptyOk = await pA.getByText('Общих планов пока нет').waitFor({ timeout: 15000 }).then(() => true).catch(() => false)
  ok('1.1', 'Пустое состояние «Вместе»: «Общих планов пока нет» + «Добавить план»', emptyOk && (await pA.getByRole('button', { name: 'Добавить план' }).first().isVisible()))
  ok('1.2', 'Подзаголовок «Общие планы — A и B»', /Общие планы — Бекзат-QA и Анель-QA/.test(norm(await pA.locator('.large-header__sub').innerText().catch(() => ''))), norm(await pA.locator('.large-header__sub').innerText().catch(() => '')))
  await shot(pA, 'A-together-empty')
  await checkScreen(pA, 'A: Вместе — пусто')

  await openNewPlan(pA)
  await shot(pA, 'A-new-plan-sheet')
  await checkScreen(pA, 'A: шторка «Новый план»')
  ok('1.3', 'Шторка «Новый план»: действие «Добавить» в шапке, футера нет', (await sheet(pA).locator('.sheet__header button[type=submit]').innerText()) === 'Добавить' && (await sheet(pA).locator('.sheet__footer').count()) === 0)
  await submit(pA)
  await sleep(300)
  const e1 = await sheetErrors(pA)
  await shot(pA, 'A-new-plan-errors-empty')
  ok('1.4', 'Валидация: пустое название и без категории', /Добавьте название/.test(e1) && /Выберите категорию/.test(e1), e1)
  await fillPlan(pA, { title: '    ' })
  ok('1.5', 'Валидация: название из пробелов → «Добавьте название»', /Добавьте название/.test(await sheetErrors(pA)))
  await fillPlan(pA, { title: 'я'.repeat(201) })
  const e2 = await sheetErrors(pA)
  await shot(pA, 'A-new-plan-errors-201')
  ok('1.6', 'Валидация: 201 символ → «Не длиннее 200 символов (сейчас 201)»', /Не длиннее 200 символов \(сейчас 201\)/.test(e2), e2)
  await fillPlan(pA, { title: 'я'.repeat(200) })
  ok('1.7', '200 символов — ошибки названия нет', !/Не длиннее 200/.test(await sheetErrors(pA)))
  await fillPlan(pA, { note: 'з'.repeat(2001) })
  ok('1.8', 'Валидация: заметка 2001 символ → ошибка', /Не длиннее 2000/.test(await sheetErrors(pA)), await sheetErrors(pA))
  await fillPlan(pA, { title: 'Ужин в Тбилиси', category: 'Ресторан', note: 'Хинкали и хачапури' })
  const tBefore = Date.now()
  await submit(pA)
  await waitToast(pA, 'План добавлен')
  await sheetClosed(pA)
  const cU = card(pA, 'Ужин в Тбилиси')
  await cU.waitFor()
  const cuText = norm(await cU.innerText())
  await shot(pA, 'A-together-one-plan')
  ok('1.9', 'Карточка: название, заметка, категория «Ресторан», автор «Бекзат-QA»', /Хинкали и хачапури/.test(cuText) && /Ресторан/.test(cuText) && /Бекзат-QA/.test(cuText), cuText)
  ok('1.10', 'Автор: аватар (инициал «Б»)', norm(await cU.locator('.author .avatar').innerText().catch(() => '')) === 'Б')
  const rtCreate = await waitFor(async () => (await card(pB, 'Ужин в Тбилиси').count()) > 0, 10000)
  ok('4.1', 'Realtime: B видит новый план A без перезагрузки', rtCreate >= 0, `${Date.now() - tBefore} мс от сохранения`)
  ok('4.2', 'У B автор плана = «Бекзат-QA»', /Бекзат-QA/.test(norm(await card(pB, 'Ужин в Тбилиси').locator('.author').innerText().catch(() => ''))))
  await shot(pB, 'B-together-sees-A-plan')
  await toastGone(pA)
  await setTabUI(pA, 'Сделали')
  await shot(pA, 'A-done-empty')
  ok('3.7', 'Пустая вкладка «Сделали» → «Пока ничего не сделали» + «К планам»', (await pA.getByText('Пока ничего не сделали').count()) > 0 && (await pA.getByRole('button', { name: 'К планам' }).count()) > 0)
  await checkScreen(pA, 'A: Вместе — Сделали пусто')
  await pA.getByRole('button', { name: 'К планам' }).click()
  await sleep(250)
  ok('3.8', '«К планам» → вкладка «Хотим»', (await segBtn(pA, 'Хотим').getAttribute('aria-pressed')) === 'true')

  /* ---------------- 2. Ещё планы, сортировка, отметка «Сделали», «Отменить» ---------------- */
  await addPlan(pA, { title: 'Дюна 3', category: 'Фильм' })
  await sleep(1100)
  await addPlan(pA, { title: 'Парашют', category: 'Опыт', note: 'Летом' })
  const wantOrder = await titles(pA)
  ok('2.1', 'Сортировка «Хотим»: новые сверху', wantOrder.join(',') === 'Парашют,Дюна 3,Ужин в Тбилиси', wantOrder.join(', '))
  ok('2.2', 'Счётчики сегмента: Хотим 3 / Сделали 0', (await segCount(pA, 'Хотим')) === 3 && (await segCount(pA, 'Сделали')) === 0)
  await checkScreen(pA, 'A: Вместе — список')
  const idU = await planId(tokA.token, 'Ужин в Тбилиси')
  const idD = await planId(tokA.token, 'Дюна 3')
  const idP = await planId(tokA.token, 'Парашют')

  await cU.getByRole('button', { name: 'Отметить «Сделали»: Ужин в Тбилиси' }).click()
  const tst = await waitToast(pA, 'Отмечено: Ужин в Тбилиси', 5000).then(() => true).catch(() => false)
  await shot(pA, 'A-marked-done-toast')
  ok('2.3', 'Отметка одним тапом → тост «Отмечено: …» с «Отменить»', tst && (await pA.locator('.toast').getByRole('button', { name: 'Отменить' }).isVisible().catch(() => false)))
  ok('2.4', 'План ушёл из «Хотим», счётчик Сделали = 1', (await card(pA, 'Ужин в Тбилиси').count()) === 0 && (await segCount(pA, 'Сделали')) === 1)
  await sleep(400)
  // Быстро (REST, а не CLI): тост «Отменить» живёт 4,5 с.
  const r1 = (await rest(tokA.token, 'GET', `/rest/v1/bucket_items?select=status,done_at&id=eq.${idU}`)).json?.[0]
  ok('2.5', 'БД (REST под A): status=done, done_at not null', r1?.status === 'done' && !!r1?.done_at, JSON.stringify(r1 && { status: r1.status, done_at: r1.done_at }))
  const rtDone = await waitFor(async () => (await card(pB, 'Ужин в Тбилиси').count()) === 0 && (await segCount(pB, 'Сделали')) === 1, 10000)
  ok('4.3', 'Realtime: у B план A ушёл из «Хотим» (Сделали 1)', rtDone >= 0, `${rtDone} мс`)
  await pA.locator('.toast').getByRole('button', { name: 'Отменить' }).click()
  const undo = await waitFor(async () => (await card(pA, 'Ужин в Тбилиси').count()) === 1, 5000)
  await sleep(800)
  const r2 = bucketRow(idU)
  await shot(pA, 'A-undo')
  ok('2.6', '«Отменить» в тосте → план вернулся в «Хотим», в БД want и done_at=null', undo >= 0 && r2?.status === 'want' && r2?.done_at == null, JSON.stringify(r2 && { status: r2.status, done_at: r2.done_at }))
  ok('2.7', 'После «Отменить» порядок «Хотим» прежний', (await titles(pA)).join(',') === 'Парашют,Дюна 3,Ужин в Тбилиси', (await titles(pA)).join(', '))
  const rtUndo = await waitFor(async () => (await card(pB, 'Ужин в Тбилиси').count()) === 1, 10000)
  ok('4.4', 'Realtime: у B «Отменить» тоже отразилось', rtUndo >= 0)
  await toastGone(pA)

  // Две отметки → сортировка «Сделали» по done_at (свежие сверху)
  await card(pA, 'Ужин в Тбилиси').getByRole('button', { name: /^Отметить «Сделали»/ }).click()
  await waitToast(pA, 'Отмечено: Ужин в Тбилиси')
  await sleep(1500)
  await card(pA, 'Дюна 3').getByRole('button', { name: /^Отметить «Сделали»/ }).click()
  await waitToast(pA, 'Отмечено: Дюна 3')
  await sleep(500)
  await setTabUI(pA, 'Сделали')
  const doneOrder = await titles(pA)
  const rU = bucketRow(idU)
  const rD = bucketRow(idD)
  ok('2.8', 'Сортировка «Сделали»: недавно сделанные сверху', doneOrder.join(',') === 'Дюна 3,Ужин в Тбилиси' && rD?.done_at > rU?.done_at, doneOrder.join(', '))
  const dateTxt = norm(await card(pA, 'Ужин в Тбилиси').locator('.author').innerText().catch(() => ''))
  ok('2.9', 'Карточка «Сделали» показывает дату done_at', rU?.done_at && dateTxt === fmtDate(rU.done_at), `UI «${dateTxt}», БД ${rU?.done_at}`)
  ok('2.10', 'В «Сделали» кружок отмечен (aria-pressed=true)', (await card(pA, 'Дюна 3').locator('button.check').getAttribute('aria-pressed')) === 'true')
  ok('2.11', 'URL содержит ?tab=done', /tab=done/.test(pA.url()), pA.url())
  await shot(pA, 'A-done-tab')
  await checkScreen(pA, 'A: Вместе — Сделали')
  await toastGone(pA)
  await pA.reload()
  await card(pA, 'Дюна 3').waitFor({ timeout: 15000 }).catch(() => {})
  ok('2.12', '?tab=done переживает перезагрузку', (await segBtn(pA, 'Сделали').getAttribute('aria-pressed')) === 'true' && (await titles(pA)).join(',') === 'Дюна 3,Ужин в Тбилиси')
  // Возврат из «Сделали» кружком
  await card(pA, 'Дюна 3').getByRole('button', { name: 'Вернуть в «Хотим»: Дюна 3' }).click()
  const back = await waitToast(pA, 'Вернули в «Хотим»: Дюна 3', 5000).then(() => true).catch(() => false)
  await sleep(500)
  ok('2.13', 'Тап по кружку в «Сделали» → «Вернули в «Хотим»», в БД want/null', back && bucketRow(idD)?.status === 'want' && bucketRow(idD)?.done_at == null)
  await toastGone(pA)

  /* ---------------- 3. Редактирование и удаление ---------------- */
  await setTabUI(pA, 'Хотим')
  await openEditPlan(pA, 'Парашют')
  await shot(pA, 'A-edit-plan-sheet')
  await checkScreen(pA, 'A: шторка «План» (редактирование)')
  ok('3.1', 'Шторка «План»: поля предзаполнены, «Готово» в шапке', (await sheet(pA).getByLabel(/^Что хотим сделать/).inputValue()) === 'Парашют' && (await sheet(pA).getByLabel(/^Заметка/).inputValue()) === 'Летом' && (await sheet(pA).locator('.sheet__header button[type=submit]').innerText()) === 'Готово')
  await fillPlan(pA, { category: 'Другое', status: 'Сделали', note: 'Летом, в Алматы' })
  await submit(pA)
  await waitToast(pA, 'Сохранено')
  await sheetClosed(pA)
  await sleep(400)
  const rP = bucketRow(idP)
  ok('3.2', 'Правка статуса и категории: БД category=other, status=done, done_at≠null', rP?.category === 'other' && rP?.status === 'done' && !!rP?.done_at && rP?.note === 'Летом, в Алматы', JSON.stringify(rP && { c: rP.category, s: rP.status }))
  ok('3.3', 'После правки «Парашют» ушёл из «Хотим»', (await card(pA, 'Парашют').count()) === 0)
  const rtEdit = await waitFor(async () => {
    await setTabUI(pB, 'Сделали')
    return /Другое/.test(norm(await card(pB, 'Парашют').innerText()))
  }, 10000, 400)
  await shot(pB, 'B-sees-edit')
  ok('4.5', 'Realtime: B видит правку A (Парашют в «Сделали», категория «Другое»)', rtEdit >= 0)
  await toastGone(pA)
  // Удаление: «Отмена» в диалоге, затем «Удалить»
  await setTabUI(pA, 'Сделали')
  await openEditPlan(pA, 'Парашют')
  await sheet(pA).getByRole('button', { name: 'Удалить план' }).click()
  await pA.locator('.dialog').waitFor()
  await sleep(300)
  await shot(pA, 'A-delete-dialog')
  await checkScreen(pA, 'A: диалог «Удалить план?»')
  const dlg = norm(await pA.locator('.dialog').innerText())
  ok('3.4', 'Диалог «Удалить план?» с текстом про обоих', /Удалить план\?/.test(dlg) && /удалится для вас обоих/.test(dlg), dlg)
  await pA.locator('.dialog').getByRole('button', { name: 'Отмена' }).click()
  await sleep(400)
  ok('3.5', '«Отмена» в диалоге: план не удалён, шторка открыта', (await sheet(pA).isVisible()) && bucketRow(idP) != null)
  await sheet(pA).getByRole('button', { name: 'Удалить план' }).click()
  await pA.locator('.dialog').getByRole('button', { name: 'Удалить' }).click()
  await waitToast(pA, 'Удалено')
  await sheetClosed(pA)
  await sleep(400)
  ok('3.6', 'Удаление: тост «Удалено», карточки нет, в БД строки нет', (await card(pA, 'Парашют').count()) === 0 && bucketRow(idP) == null)
  const rtDel = await waitFor(async () => (await card(pB, 'Парашют').count()) === 0, 10000)
  ok('4.6', 'Realtime: у B удалённый план исчез', rtDel >= 0)
  await toastGone(pA)
  await setTabUI(pA, 'Хотим')

  /* ---------------- 5. Общий доступ: B отмечает и правит план A ---------------- */
  await setTabUI(pB, 'Хотим')
  await card(pB, 'Ужин в Тбилиси').waitFor({ timeout: 5000 }).catch(() => {})
  // У B «Ужин» в «Сделали» (A отметил выше) — ищем на обеих вкладках
  let where = (await card(pB, 'Дюна 3').count()) ? 'want' : 'none'
  note(`у B «Дюна 3»: ${where}`)
  await card(pB, 'Дюна 3').getByRole('button', { name: /^Отметить «Сделали»/ }).click()
  const bMark = await waitToast(pB, 'Отмечено: Дюна 3', 6000).then(() => true).catch(() => false)
  await sleep(500)
  const rDB = bucketRow(idD)
  ok('5.1', 'B отмечает план A «Сделали» (RLS разрешает)', bMark && rDB?.status === 'done' && rDB?.created_by === uidA, JSON.stringify(rDB && { s: rDB.status, author: rDB.created_by === uidA ? 'A' : rDB.created_by }))
  const rtB1 = await waitFor(async () => (await card(pA, 'Дюна 3').count()) === 0 && (await segCount(pA, 'Сделали')) === 2, 10000)
  ok('5.2', 'A видит отметку B без перезагрузки', rtB1 >= 0)
  await toastGone(pB)
  await setTabUI(pB, 'Сделали')
  await openEditPlan(pB, 'Ужин в Тбилиси')
  await fillPlan(pB, { note: 'Правка от B', status: 'Хотим' })
  await submit(pB)
  const bEdit = await waitToast(pB, 'Сохранено', 8000).then(() => true).catch(() => false)
  await sheetClosed(pB).catch(() => {})
  await sleep(500)
  const rUB = bucketRow(idU)
  ok('5.3', 'B правит заметку и статус плана A; автор остаётся A', bEdit && rUB?.note === 'Правка от B' && rUB?.status === 'want' && rUB?.created_by === uidA)
  const rtB2 = await waitFor(async () => /Правка от B/.test(norm(await card(pA, 'Ужин в Тбилиси').innerText())), 10000)
  ok('5.4', 'A видит правку B без перезагрузки; автор на карточке «Бекзат-QA»', rtB2 >= 0 && /Бекзат-QA/.test(norm(await card(pA, 'Ужин в Тбилиси').innerText().catch(() => ''))))
  await shot(pA, 'A-sees-B-edit')
  await toastGone(pB)

  /* ---------------- 9a. Офлайн: план и статус ---------------- */
  {
    await openNewPlan(pA)
    await fillPlan(pA, { title: 'Офлайн-план', category: 'Другое', note: 'не потерять' })
    await A.ctx.setOffline(true)
    await submit(pA)
    const t = await anyToastText(pA)
    await shot(pA, 'A-offline-plan-save')
    ok('9.1', 'Офлайн при сохранении плана → тост «Нет связи…»', /Нет связи/.test(t), norm(t))
    ok('9.2', 'Офлайн: шторка не закрылась, данные на месте', (await sheet(pA).isVisible()) && (await sheet(pA).getByLabel(/^Что хотим сделать/).inputValue()) === 'Офлайн-план' && (await sheet(pA).getByLabel(/^Заметка/).inputValue()) === 'не потерять')
    await A.ctx.setOffline(false)
    await sleep(1000)
    await toastGone(pA)
    await submit(pA)
    ok('9.3', 'Сеть вернулась → план сохраняется', await waitToast(pA, 'План добавлен', 15000).then(() => true).catch(() => false))
    await sheetClosed(pA).catch(() => {})
    await toastGone(pA)
    await A.ctx.setOffline(true)
    await card(pA, 'Офлайн-план').getByRole('button', { name: /^Отметить «Сделали»/ }).click()
    const t2 = await anyToastText(pA)
    await sleep(300)
    await shot(pA, 'A-offline-toggle')
    ok('9.4', 'Офлайн при отметке «Сделали» → тост и откат (план остался в «Хотим»)', /Нет связи/.test(t2) && (await card(pA, 'Офлайн-план').count()) === 1, norm(t2))
    await A.ctx.setOffline(false)
    await sleep(1500)
    await toastGone(pA)
  }

  /* ---------------- 8a. Состояния ошибка/загрузка «Вместе» ---------------- */
  {
    await pA.route('**/rest/v1/bucket_items**', (r) => r.abort())
    await pA.reload()
    const e = await waitFor(async () => (await pA.getByRole('button', { name: /Повтор/ }).count()) > 0, 15000)
    await shot(pA, 'A-together-error')
    ok('8.1', '«Вместе»: ошибка загрузки — русский текст + «Повторить»', e >= 0, norm(await pA.locator('main').innerText().catch(() => '')).slice(0, 120))
    await checkScreen(pA, 'A: Вместе — ошибка')
    await pA.unroute('**/rest/v1/bucket_items**')
    await pA.route('**/rest/v1/bucket_items**', async (r) => { await sleep(2500); await r.continue().catch(() => {}) })
    await pA.reload()
    const sk = await pA.locator('[aria-busy=true]').first().waitFor({ timeout: 5000 }).then(() => true).catch(() => false)
    await shot(pA, 'A-together-loading')
    ok('8.2', '«Вместе»: скелетон загрузки', sk)
    await pA.unroute('**/rest/v1/bucket_items**')
    await card(pA, 'Ужин в Тбилиси').waitFor({ timeout: 15000 }).catch(() => {})
  }

  /* ---------------- 6. Профиль: имя ---------------- */
  await goTab(pA, 'Профиль')
  await goTab(pB, 'Профиль')
  await shot(pA, 'A-profile')
  await checkScreen(pA, 'A: Профиль')
  ok('6.0', 'Профиль A: имя, почта, «Вместе с» = Анель-QA', /Бекзат-QA/.test(norm(await pA.locator('.profile-name').innerText())) && /Анель-QA/.test(norm(await partnerRow(pA).innerText().catch(() => ''))))
  await openName(pA)
  await shot(pA, 'A-name-sheet')
  await checkScreen(pA, 'A: шторка «Имя»')
  const nameLabel = norm(await sheet(pA).locator('.field__label').first().innerText())
  ok('6.1', 'Шторка «Имя»: подпись «Как вас видит Анель-QA», «Готово» в шапке', /Как вас видит Анель-QA/.test(nameLabel) && (await sheet(pA).locator('.sheet__header button[type=submit]').innerText()) === 'Готово', nameLabel)
  const nameInput = sheet(pA).locator('input').first()
  await nameInput.fill('')
  await submit(pA)
  await sleep(300)
  ok('6.2', 'Имя пустое → «Имя не может быть пустым»', /Имя не может быть пустым/.test(await sheetErrors(pA)), await sheetErrors(pA))
  await nameInput.fill('   ')
  ok('6.3', 'Имя из пробелов → ошибка', /не может быть пустым/.test(await sheetErrors(pA)))
  await nameInput.fill('Б'.repeat(31))
  await shot(pA, 'A-name-31')
  ok('6.4', 'Имя 31 символ → «Не длиннее 30 символов (сейчас 31)»', /Не длиннее 30 символов \(сейчас 31\)/.test(await sheetErrors(pA)), await sheetErrors(pA))
  await nameInput.fill('Б'.repeat(30))
  ok('6.5', 'Имя 30 символов — без ошибки', (await sheetErrors(pA)) === '')
  const NEW1 = 'Бекзат Новый'
  await nameInput.fill(`  ${NEW1}  `)
  await submit(pA)
  await waitToast(pA, 'Имя сохранено')
  await sheetClosed(pA)
  ok('6.6', 'Имя сохранено (trim), в шапке профиля и в БД', norm(await pA.locator('.profile-name').innerText()) === NEW1 && profileRow(uidA)?.display_name === NEW1)
  const rtName1 = await waitFor(async () => norm(await partnerRow(pB).locator('.row__title').innerText()) === NEW1, 10000)
  await shot(pB, 'B-profile-sees-new-name')
  ok('6.7', 'B: имя A в «Вместе с» обновилось без перезагрузки', rtName1 >= 0, `${rtName1} мс`)
  await goTab(pB, 'Вишлисты')
  const segName = norm(await pB.locator('.segment').first().innerText())
  ok('6.8', 'B: сегмент вишлиста «Мой / Бекзат Новый»', segName.includes(NEW1), segName)
  await goTab(pB, 'Вместе')
  await setTabUI(pB, 'Хотим')
  const authB = norm(await card(pB, 'Ужин в Тбилиси').locator('.author__name').innerText().catch(() => ''))
  ok('6.9', 'B: автор плана A = новое имя', authB === NEW1, authB)
  ok('6.10', 'B: подзаголовок «Вместе» с новым именем A', norm(await pB.locator('.large-header__sub').innerText()).includes(NEW1))
  await toastGone(pA)
  // Вторая смена — B в это время на «Вместе» (автор плана меняется вживую)
  const NEW2 = 'Бекзат-2'
  await openName(pA)
  await nameInput.fill(NEW2)
  await submit(pA)
  await waitToast(pA, 'Имя сохранено')
  await sheetClosed(pA)
  const rtName2 = await waitFor(async () => norm(await card(pB, 'Ужин в Тбилиси').locator('.author__name').innerText()) === NEW2, 10000)
  await shot(pB, 'B-together-author-renamed')
  ok('6.11', 'B на «Вместе»: автор плана сменил имя вживую', rtName2 >= 0, `${rtName2} мс`)
  await toastGone(pA)
  // Офлайн при сохранении имени
  await openName(pA)
  await nameInput.fill('Офлайн-имя')
  await A.ctx.setOffline(true)
  await submit(pA)
  const tN = await anyToastText(pA)
  await shot(pA, 'A-offline-name')
  ok('9.5', 'Офлайн при сохранении имени → тост «Нет связи…», шторка открыта, текст на месте', /Нет связи/.test(tN) && (await sheet(pA).isVisible()) && (await nameInput.inputValue()) === 'Офлайн-имя', norm(tN))
  await A.ctx.setOffline(false)
  await sleep(1000)
  await toastGone(pA)
  await sheet(pA).locator('.sheet__header button').first().click() // «Отмена»
  await sheetClosed(pA).catch(() => {})
  ok('9.6', 'После отмены офлайн-правки имя в БД прежнее', profileRow(uidA)?.display_name === NEW2)

  /* ---------------- 6b. Аватар ---------------- */
  await goTab(pB, 'Профиль')
  ok('6.12', 'Кнопка аватара без фото: «Добавить фото»', (await pA.locator('.avatar-edit__btn').getAttribute('aria-label')) === 'Добавить фото')
  await pA.locator('.avatar-edit__btn').click()
  await pA.locator('.action-sheet').waitFor()
  await sleep(300)
  await shot(pA, 'A-avatar-menu-empty')
  await checkScreen(pA, 'A: меню «Фото профиля» (без фото)')
  ok('6.13', 'Меню без фото: только «Выбрать фото» (+ Отмена)', (await pA.locator('.action-sheet').getByRole('button', { name: 'Удалить фото' }).count()) === 0)
  await pA.locator('.action-sheet').getByRole('button', { name: 'Отмена' }).click()
  await sleep(300)
  const tAv = Date.now()
  await pickAvatar(pA, photo1)
  const avOk = await waitToast(pA, 'Фото обновлено', 30000).then(() => true).catch(() => false)
  await imgLoaded(myAvatarImg(pA))
  await shot(pA, 'A-avatar-set')
  const nat = await myAvatarImg(pA).evaluate((i) => `${i.naturalWidth}×${i.naturalHeight}`).catch(() => '-')
  ok('6.14', 'Аватар загружен: тост «Фото обновлено», 512×512', avOk && nat === '512×512', `${nat}, ${Date.now() - tAv} мс`)
  const objs1 = avatarObjects(uidA) ?? []
  const pr1 = profileRow(uidA)
  ok('6.15', `Storage: 1 файл <uidA>/avatar/…, ≤ 100 KB, совпадает с avatar_path`, objs1.length === 1 && objs1[0].size <= 100 * 1024 && pr1?.avatar_path === objs1[0].name, objs1.map((o) => `${o.name.replace(uidA, '<uidA>')} ${Math.round(o.size / 1024)} KB ${o.mime}`).join('; '))
  const rtAv = await waitFor(async () => (await partnerRow(pB).locator('.avatar img').evaluate((i) => i.complete && i.naturalWidth).catch(() => 0)) > 0, 15000)
  await shot(pB, 'B-sees-A-avatar')
  ok('6.16', 'B видит аватар A без перезагрузки (Профиль → «Вместе с»)', rtAv >= 0, `${rtAv} мс`)
  await goTab(pB, 'Вместе')
  const avOnCard = await waitFor(async () => (await card(pB, 'Ужин в Тбилиси').locator('.author .avatar img').count()) > 0, 8000)
  const avPair = await pB.locator('.avatar-pair img').count()
  await shot(pB, 'B-together-A-avatar')
  ok('6.17', 'B на «Вместе»: аватар A у автора плана и в паре в шапке', avOnCard >= 0 && avPair >= 1)
  await toastGone(pA)
  ok('6.18', 'После фото кнопка — «Сменить фото»', (await pA.locator('.avatar-edit__btn').getAttribute('aria-label')) === 'Сменить фото')
  // Замена
  const oldName = objs1[0]?.name
  await pickAvatar(pA, photo2)
  await waitToast(pA, 'Фото обновлено', 30000).catch(() => {})
  await sleep(1500)
  const objs2 = avatarObjects(uidA) ?? []
  const pr2 = profileRow(uidA)
  ok('6.19', 'Замена фото: старый файл удалён, остался 1 новый = avatar_path', objs2.length === 1 && objs2[0].name !== oldName && pr2?.avatar_path === objs2[0].name, `${objs2.length} файл(ов)`)
  await toastGone(pA)
  // Офлайн при смене аватара
  await A.ctx.setOffline(true)
  await pickAvatar(pA, photo1)
  const tA = await anyToastText(pA, 30000)
  await shot(pA, 'A-offline-avatar')
  await A.ctx.setOffline(false)
  await sleep(1500)
  const objs3 = avatarObjects(uidA) ?? []
  ok('9.7', 'Офлайн при смене аватара → «Нет связи. Фото не сохранилось.», старое фото на месте, сирот нет', /Нет связи/.test(tA) && objs3.length === 1 && profileRow(uidA)?.avatar_path === objs2[0]?.name, `${norm(tA)}; файлов ${objs3.length}`)
  await toastGone(pA)
  // Удаление
  await pA.locator('.avatar-edit__btn').click()
  await pA.locator('.action-sheet').waitFor()
  await sleep(300)
  await shot(pA, 'A-avatar-menu-with-photo')
  await checkScreen(pA, 'A: меню «Фото профиля» (с фото)')
  await pA.locator('.action-sheet').getByRole('button', { name: 'Удалить фото' }).click()
  const avDel = await waitToast(pA, 'Фото удалено', 10000).then(() => true).catch(() => false)
  await sleep(1500)
  const initialTxt = norm(await pA.locator('.profile-head .avatar--lg').innerText())
  const objs4 = avatarObjects(uidA) ?? []
  await shot(pA, 'A-avatar-deleted')
  ok('6.20', '«Удалить фото» → инициал «Б», avatar_path=null, файлов 0', avDel && initialTxt === 'Б' && (await myAvatarImg(pA).count()) === 0 && profileRow(uidA)?.avatar_path == null && objs4.length === 0, `инициал «${initialTxt}», файлов ${objs4.length}`)
  const rtAvDel = await waitFor(async () => (await card(pB, 'Ужин в Тбилиси').locator('.author .avatar img').count()) === 0, 10000)
  ok('6.21', 'B: аватар A сменился на инициал без перезагрузки', rtAvDel >= 0)
  await toastGone(pA)

  /* ---------------- 8b. Профиль: ошибка/загрузка ---------------- */
  {
    await pA.route('**/rest/v1/profiles**', (r) => r.abort())
    await pA.reload()
    const e = await waitFor(async () => (await pA.getByRole('button', { name: /Повтор/ }).count()) > 0, 15000)
    await shot(pA, 'A-profile-error')
    ok('8.3', 'Профиль: ошибка загрузки — «Повторить»', e >= 0, norm(await pA.locator('main').innerText().catch(() => '')).slice(0, 120))
    await checkScreen(pA, 'A: Профиль — ошибка')
    await pA.unroute('**/rest/v1/profiles**')
    await pA.route('**/rest/v1/profiles**', async (r) => { await sleep(2500); await r.continue().catch(() => {}) })
    await pA.reload()
    const sk = await pA.locator('[aria-busy=true]').first().waitFor({ timeout: 5000 }).then(() => true).catch(() => false)
    await shot(pA, 'A-profile-loading')
    ok('8.4', 'Профиль: скелетон загрузки', sk)
    await pA.unroute('**/rest/v1/profiles**')
    await pA.locator('.profile-name').waitFor({ timeout: 15000 }).catch(() => {})
  }
  await goTab(pB, 'Профиль')
  await checkScreen(pB, 'B: Профиль')

  /* ---------------- 7. Шапка поездки при safe-top 47 px ---------------- */
  {
    const tr = await rest(tokA.token, 'POST', '/rest/v1/trips', { country: 'Грузия', city: HEADER_CITY, status: 'plan' }, { Prefer: 'return=representation' })
    headerTripId = tr.json?.[0]?.id
    const places = Array.from({ length: 14 }, (_, i) => ({ trip_id: headerTripId, title: `Место-шапка ${i + 1}`, category: 'food', note: 'Длинная заметка для высоты карточки' }))
    await rest(tokA.token, 'POST', '/rest/v1/places', places)
    await pA.goto(`${BASE}#/trips/${headerTripId}`)
    await pA.locator('.hero__city', { hasText: HEADER_CITY }).waitFor({ timeout: 15000 })
    await pA.locator('[aria-busy=true]').first().waitFor({ state: 'detached', timeout: 15000 }).catch(() => {})
    await pA.addStyleTag({ content: ':root { --safe-top: 47px !important; }' })
    await sleep(300)
    const measure = () => pA.evaluate(() => {
      const r = {}
      for (const [k, sel] of [['back', 'Назад к поездкам'], ['more', 'Действия с поездкой']]) {
        const el = document.querySelector(`button[aria-label="${sel}"]`)
        const b = el.getBoundingClientRect()
        const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
        r[k] = { top: Math.round(b.top), left: Math.round(b.left), w: Math.round(b.width), h: Math.round(b.height), hit: !!t && (t === el || el.contains(t)) }
      }
      const sc = document.querySelector('.screen')
      r.scroll = sc ? Math.round(sc.scrollTop) : -1
      r.max = sc ? sc.scrollHeight - sc.clientHeight : -1
      return r
    })
    const m0 = await measure()
    await shot(pA, 'A-trip-header-safe47-top')
    ok('7.1', 'safe-top 47: «‹» и «…» ниже 47 px, ≥44×44, кликабельны', m0.back.top >= 47 && m0.more.top >= 47 && m0.back.hit && m0.more.hit && m0.back.w >= 44 && m0.back.h >= 44, JSON.stringify({ back: m0.back, more: m0.more }))
    await pA.evaluate(() => { const sc = document.querySelector('.screen'); sc.scrollTop = sc.scrollHeight })
    await sleep(400)
    const m1 = await measure()
    await shot(pA, 'A-trip-header-safe47-scrolled')
    ok('7.2', 'При прокрутке списка мест кнопки на месте и кликабельны', m1.scroll > 300 && m1.back.top === m0.back.top && m1.more.top === m0.more.top && m1.back.hit && m1.more.hit, `scroll ${m1.scroll}/${m1.max}, top ${m0.back.top}→${m1.back.top}`)
    await pA.getByRole('button', { name: 'Действия с поездкой' }).click()
    const menu = await pA.locator('.action-sheet').waitFor({ timeout: 4000 }).then(() => true).catch(() => false)
    ok('7.3', '«…» после прокрутки открывает меню поездки', menu)
    if (menu) { await pA.locator('.action-sheet').getByRole('button', { name: 'Отмена' }).click(); await sleep(300) }
    await pA.getByRole('button', { name: 'Назад к поездкам' }).click()
    ok('7.4', '«‹» после прокрутки → список «Поездки»', await pA.getByRole('heading', { name: 'Поездки' }).waitFor({ timeout: 8000 }).then(() => true).catch(() => false))
    // Без эмуляции (safe-top 0): кнопки не под краем. reload — чтобы снять внедрённый стиль.
    await pA.goto(`${BASE}#/trips/${headerTripId}`)
    await pA.reload()
    await pA.locator('.hero__city', { hasText: HEADER_CITY }).waitFor({ timeout: 15000 })
    const m2 = await measure()
    ok('7.5', 'safe-top 0: кнопки с отступом ≥ 8 px сверху', m2.back.top >= 8 && m2.back.hit, `top ${m2.back.top}`)
  }

  /* ---------------- Сессия после «перезапуска» ---------------- */
  {
    const ctx2 = await browser.newContext({ ...iphone, storageState: await B.ctx.storageState() })
    const p2 = await ctx2.newPage()
    await p2.goto(`${BASE}#/together?tab=done`)
    const t = await waitFor(async () => (await p2.getByRole('heading', { name: 'Вместе' }).isVisible()) && (await segBtn(p2, 'Сделали').getAttribute('aria-pressed')) === 'true', 15000)
    ok('1.11', 'Сессия B переживает перезапуск, #/together?tab=done открывается на «Сделали»', t >= 0)
    await ctx2.close()
  }

  /* ---------------- 8. Итоги usability ---------------- */
  const allSmall = usabilityReport.flatMap((u) => u.small.map((s) => `${u.screen}: ${s}`))
  const allFonts = usabilityReport.flatMap((u) => u.fonts.map((s) => `${u.screen}: ${s}`))
  const allH = usabilityReport.filter((u) => u.hScroll).map((u) => `${u.screen} (${u.scrollW}px)`)
  const allLatin = usabilityReport.filter((u) => u.latin.length).map((u) => `${u.screen}: ${u.latin.join(', ')}`)
  ok('8.5', `Тап-зоны ≥ 44×44 (${usabilityReport.length} экранов)`, allSmall.length === 0, allSmall.join(' ; '))
  ok('8.6', 'Поля ввода ≥ 16 px', allFonts.length === 0, allFonts.join(' ; '))
  ok('8.7', 'Нет горизонтального скролла', allH.length === 0, allH.join(' ; '))
  ok('8.8', 'Нет латиницы в интерфейсе (кроме e-mail и «Cowishly»)', allLatin.length === 0, allLatin.join(' ; '))
  ok('8.9', '<html lang="ru">', usabilityReport.every((u) => u.lang === 'ru'))
  for (const L of [A.log, B.log]) {
    ok(`8.10${L.who}`, `${L.who}: нет pageerror`, L.pageErrors.length === 0, L.pageErrors.join(' ; '))
    const ce = L.consoleErrors.filter((e) => !/Failed to load resource|network connection was lost|Internet connection appears to be offline|Load failed|access control checks|net::|save bucket|bucket status|save name|avatar|profiles:|Сеть|TypeError: Load failed/i.test(e))
    note(`${L.who}: console.error всего ${L.consoleErrors.length}, без сетевых/офлайн: ${ce.length}`)
    if (ce.length) note(ce.slice(0, 10).join('\n    '))
  }
} catch (e) {
  console.error('ОШИБКА ТЕСТА:', e)
  for (const x of [A, B]) if (x) await shot(x.page, `crash-${x.log.who}`).catch(() => {})
  results.push({ id: 'X', name: 'Тест упал', status: 'FAIL', extra: String(e).split('\n')[0] })
} finally {
  await cleanup(tokA.token, uidA, USERS.A.name).catch(() => {})
  await cleanup(tokB.token, uidB, USERS.B.name).catch(() => {})
  await browser.close()
  const prof = sql(`select display_name, avatar_path from public.profiles order by display_name`)
  const left = sql(`select (select count(*) from public.bucket_items) as plans, (select count(*) from storage.objects where bucket_id='photos' and name like '%/avatar/%') as avatars, (select count(*) from public.trips where city='${HEADER_CITY}') as trips`)
  note(`после очистки: профили ${JSON.stringify(prof)}, остатки ${JSON.stringify(left)}`)
  const pass = results.filter((r) => r.status === 'PASS').length
  console.log(`\nИТОГО: ${pass} PASS / ${results.length - pass} FAIL`)
  fs.writeFileSync(path.join(SHOTS, 'results.json'), JSON.stringify({ results, usability: usabilityReport.map(({ text, ...u }) => u) }, null, 2))
  process.exit(results.some((r) => r.status === 'FAIL') ? 1 : 0)
}
