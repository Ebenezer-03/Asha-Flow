// Drives the running app (UI smoke test) and captures the screenshots used in the video.
import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'

const URL = process.env.APP_URL ?? 'http://localhost:3100'
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
})
const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await page.evaluateOnNewDocument(() => {
  window.spoken = []
  speechSynthesis.speak = (u) => window.spoken.push(`${u.lang}|${u.text}`)
})
await page.setViewport({ width: 1280, height: 860, deviceScaleFactor: 3 })
await page.goto(URL, { waitUntil: 'networkidle0' })

const click = (label) => page.locator(`::-p-xpath(//button[contains(., "${label}")])`).click()
const body = () => page.evaluate(() => document.body.innerText)
const shot = async (name, selector) =>
  (await page.waitForSelector(selector)).screenshot({ path: `assets/${name}.png` })
const card = 'section[aria-live="polite"]'

await page.screenshot({ path: 'assets/home.png' })
await shot('capture', 'main section.card')

await click('Hinglish')
await page.waitForSelector(card)
let text = await body()
for (const s of ['54 kg', '55 kg', 'Moderate Anemia', 'Sunita Devi']) assert.ok(text.includes(s), s)
assert.match((await page.evaluate(() => window.spoken)).at(-1), /^hi-IN\|Sunita Devi, Ward 4\. Wajan 55 kilo/)
await shot('note', 'main section.card')
await shot('card-hi', card)
await shot('pill', `${card} dd + .pill`)
await shot('alert', `${card} li`)
await shot('readback', 'section.bg-vast-ink')
await click('Confirm')
await page.waitForFunction(() => document.body.innerText.includes('saved to the register'))
await shot('register', 'main > div:last-child section')

await click('Tanglish')
await page.waitForFunction(() => document.body.innerText.includes('Gestational Hypertension'))
assert.ok((await body()).includes('62 kg'))
await shot('card-ta', card)
await shot('pill-ta', `${card} dd + .pill`)
await shot('alert-ta', `${card} li`)

await click('English · Routine')
await page.waitForFunction(() => document.body.innerText.includes('Routine ANC follow-up'))

const csv = await page.evaluate(() => fetch('/api/records/export').then((r) => r.text()))
assert.ok(csv.includes('Sunita Devi'))
await page.reload({ waitUntil: 'networkidle0' })
assert.ok((await body()).includes('Sunita Devi'), 'record persists after reload')

await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2, isMobile: true })
await click('Hinglish')
await page.waitForSelector(card)
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
assert.ok(overflow <= 0, `mobile overflow ${overflow}px`)
await page.screenshot({ path: 'assets/mobile.png' })

assert.deepEqual(errors, [])
await browser.close()
console.log('UI smoke test passed; screenshots in assets/')
