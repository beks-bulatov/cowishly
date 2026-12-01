// Шторка формы на iPhone (WebKit, iPhone 13): кнопка «Добавить» в шапке видна и нажимается,
// низ шторки совпадает с низом приложения, тело прокручивается до конца — в т.ч. при «клавиатуре»
// и сдвинутой странице (фейковый visualViewport). Env: BASE_URL, QA_USER_A_EMAIL/PASSWORD, PLAYWRIGHT_DIR.
import { createRequire } from 'node:module'
const require = createRequire(process.env.PLAYWRIGHT_DIR.replace(/\/?$/, '/') + 'x.js')
const { webkit, devices } = require('playwright')
const b = await webkit.launch(); const c = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' })
await c.addInitScript(() => {
  const et = new EventTarget(); let kb = 0, top = 0
  const vv = { get height() { return innerHeight - kb }, get width() { return innerWidth }, get offsetTop() { return 0 }, get pageTop() { return top }, offsetLeft: 0, pageLeft: 0, scale: 1,
    addEventListener: et.addEventListener.bind(et), removeEventListener: et.removeEventListener.bind(et) }
  Object.defineProperty(window, 'visualViewport', { get() { return vv } })
  window.__kb = (px) => { kb = px; et.dispatchEvent(new Event('resize')) }
  window.__scroll = (px) => { top = px; et.dispatchEvent(new Event('scroll')) }
})
const p = await c.newPage(); let fails = 0
const ok = (name, cond, extra = '') => { console.log(cond ? 'PASS' : 'FAIL', name, extra); if (!cond) fails++ }
await p.goto(process.env.BASE_URL + '#/login')
await p.getByLabel('Эл. почта').fill(process.env.QA_USER_A_EMAIL); await p.getByLabel('Пароль', { exact: true }).fill(process.env.QA_USER_A_PASSWORD)
await p.getByRole('button', { name: 'Войти' }).click(); await p.waitForURL(/wishlists/); await p.waitForTimeout(1500)
await p.locator('.fab').click(); await p.waitForSelector('section.sheet'); await p.waitForTimeout(400)
const head = p.locator('section.sheet .sheet__header button[type=submit]')
const hit = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.height >= 44 && !!t && (el === t || el.contains(t)) })
const check = async (label) => {
  ok(`${label}: «Добавить» в шапке видна и нажимается`, await hit(head))
  const r = await p.evaluate(() => { const s = document.querySelector('section.sheet').getBoundingClientRect(); const a = document.querySelector('.app').getBoundingClientRect(); return { s: Math.round(s.bottom), a: Math.round(a.bottom) } })
  ok(`${label}: низ шторки = низ приложения`, r.s === r.a, `${r.s} / ${r.a}`)
}
ok('В шторке нет футера с кнопкой', (await p.locator('section.sheet .sheet__footer').count()) === 0)
await check('без клавиатуры')
await p.locator('section.sheet').getByLabel('Название').focus()
await p.evaluate(() => window.__kb(340)); await p.waitForTimeout(300); await check('клавиатура')
await p.evaluate(() => { window.__kb(0); window.__scroll(300) }); await p.waitForTimeout(300); await check('после клавиатуры, страница сдвинута')
// Тело прокручивается до самого низа: последний элемент формы видим
const lastVisible = await p.evaluate(() => { const body = document.querySelector('section.sheet .sheet__body'); body.scrollTop = body.scrollHeight; const last = body.querySelector('form')?.lastElementChild ?? body.lastElementChild; const r = last.getBoundingClientRect(); return r.bottom <= window.innerHeight })
ok('Тело шторки прокручивается до последнего поля', lastVisible)
console.log(`ИТОГО: ${fails ? 'FAIL ' + fails : 'все PASS'}`)
await b.close(); process.exit(fails ? 1 : 0)
