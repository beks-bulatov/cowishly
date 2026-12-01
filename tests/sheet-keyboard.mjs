// Имитация клавиатуры iOS (фейковый visualViewport): кнопка в футере шторки должна оставаться видимой.
// Запуск: см. tests/README.md (те же env, что для stage4: BASE_URL, QA_USER_A_*; SHOT — путь для скриншота).
import { webkit, devices } from 'playwright';
const b = await webkit.launch(); const c = await b.newContext({...devices['iPhone 13'], serviceWorkers:'block'});
// Фейковый visualViewport: управляем высотой из теста (имитация клавиатуры iOS)
await c.addInitScript(() => {
  const et = new EventTarget(); let kb = 0, top = 0;
  const vv = { get height(){return innerHeight - kb}, get width(){return innerWidth}, get offsetTop(){return 0}, get pageTop(){return top}, offsetLeft:0, pageLeft:0, scale:1,
    addEventListener: et.addEventListener.bind(et), removeEventListener: et.removeEventListener.bind(et) };
  Object.defineProperty(window, 'visualViewport', { get(){ return vv } });
  window.__scroll = (px) => { top = px; et.dispatchEvent(new Event('scroll')); };
  window.__kb = (px) => { kb = px; et.dispatchEvent(new Event('resize')); };
});
const p = await c.newPage();
await p.goto(process.env.BASE_URL + '#/login');
await p.getByLabel('Эл. почта').fill(process.env.QA_USER_A_EMAIL); await p.getByLabel('Пароль', {exact:true}).fill(process.env.QA_USER_A_PASSWORD);
await p.getByRole('button', {name:'Войти'}).click(); await p.waitForURL(/wishlists/); await p.waitForTimeout(1500);
await p.locator('.fab').click(); await p.waitForSelector('section.sheet'); await p.waitForTimeout(400);
const btn = p.locator('section.sheet .sheet__footer button').first();
const rep = async (label) => { const bb = await btn.boundingBox(); const vh = await p.evaluate(()=>visualViewport.height); console.log(label, 'кнопка низ =', Math.round(bb.y+bb.height), '| видимая высота =', vh, '|', bb.y+bb.height <= vh ? 'ВИДНА ✅' : 'ПОД КЛАВИАТУРОЙ ❌'); };
await rep('без клавиатуры:');
await p.locator('section.sheet').getByLabel('Название').focus();
await p.evaluate(() => window.__kb(340)); await p.waitForTimeout(400); await rep('клавиатура 340px:');
await p.screenshot({path: process.env.SHOT});
await p.evaluate(() => window.__kb(0)); await p.waitForTimeout(400); await rep('клавиатура скрыта:');
// iOS после закрытия клавиатуры часто оставляет страницу прокрученной (pageTop > 0)
await p.evaluate(() => window.__scroll(300)); await p.waitForTimeout(400);
{ const bb = await btn.boundingBox(); const vis = await btn.evaluate((el) => { const r = el.getBoundingClientRect(); const x = r.left + r.width/2, y = r.bottom - 4; const top = document.elementFromPoint(x, y); return !!top && (el === top || el.contains(top)); });
  console.log('после закрытия клавиатуры, страница сдвинута на 300px: низ кнопки =', Math.round(bb.y+bb.height), '|', vis ? 'ВИДНА И НАЖИМАЕТСЯ ✅' : 'ОБРЕЗАНА ❌'); }
await p.screenshot({path: process.env.SHOT.replace('.png','-scrolled.png')});
await b.close();
