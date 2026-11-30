// Renders the README banner and architecture diagram in the project design system.
// Usage: node docs/art.mjs   (needs `npm ci` in video/)
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const puppeteer = createRequire(new URL('../video/package.json', import.meta.url))('puppeteer-core')
const font = (pkg, w) => `data:font/woff2;base64,${readFileSync(new URL(`../video/node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`, import.meta.url)).toString('base64')}`
const css = `<style>
@font-face{font-family:G;src:url(${font('eb-garamond', 400)})}@font-face{font-family:F;src:url(${font('figtree', 400)})}@font-face{font-family:F;font-weight:600;src:url(${font('figtree', 600)})}
*{margin:0;padding:0;box-sizing:border-box}body{width:1600px;font:24px/1.3 F;color:#1a1a1a;background:#ffffeb}
.wrap{border:2px solid #1a1a1a;border-radius:48px;padding:64px;background:#ffffeb}
h1{font:400 150px/.85 G;letter-spacing:-4.5px}h2{font:400 64px/1 G;letter-spacing:-1.9px}h3{font:400 40px/1.05 G}.fog{color:#8a8a80}
.badge{display:inline-block;background:#034f46;color:#ffffeb;border-radius:999px;padding:10px 26px;font-weight:600;font-size:20px}
.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:56px}
.wave{display:flex;gap:8px;align-items:center;border:2px solid #1a1a1a;border-radius:999px;padding:0 30px;height:76px}.wave i{width:6px;border-radius:6px;background:#1a1a1a}
.u{position:relative;display:inline-block}.u svg{position:absolute;left:0;bottom:-16px;width:100%;height:24px;fill:none;stroke:#f0d7ff;stroke-width:7;stroke-linecap:round}
.row{display:flex;align-items:stretch;gap:18px;margin-top:36px}.box{flex:1;border:2px solid #1a1a1a;border-radius:32px;padding:28px;display:flex;flex-direction:column;gap:12px}
.lav{background:#f0d7ff}.ink{background:#1a1a1a;color:#ffffeb}.teal{background:#034f46;color:#ffffeb}em{align-self:center;font:normal 36px F}
.zone{border-radius:48px;background:#1a1a1a;color:#ffffeb;padding:40px;margin-top:36px}.zone .box{border-color:#ffffeb}.zone .row{margin-top:24px}
</style>`
const flow = (items) => `<div class="row">${items.map(([cls, h, p]) => `<div class="box ${cls}"><h3>${h}</h3><p>${p}</p></div>`).join('<em>→</em>')}</div>`
const art = {
  banner: `<div class="wrap"><div class="top"><span class="badge">Healthcare Access · Build for Bharat</span><span class="wave">${[16, 30, 44, 24, 38, 20, 12].map((h) => `<i style="height:${h}px"></i>`).join('')}</span></div>
    <h1>ASHA-Flow</h1><h2 style="margin-top:36px">Speak the <span class="u">visit<svg viewBox="0 0 300 20" preserveAspectRatio="none"><path d="M3 13C45 3 70 18 115 10S190 5 220 12s55 2 77-5"/></svg></span>. <span class="fog">The register writes itself.</span></h2></div>`,
  architecture: `<div class="wrap"><h2>From spoken note to register row</h2>
    <span class="badge" style="margin-top:32px">Browser · React</span>
    ${flow([['lav', 'Capture', 'Mic (Web Speech), typing or keyboard dictation'], ['', 'Review', 'Health card, correction pills, risk flags'], ['', 'Read back', 'SpeechSynthesis in hi-IN, ta-IN or en-IN'], ['lav', 'Confirm', 'The worker saves the record']])}
    <div class="zone"><span class="badge">API · FastAPI behind nginx /api</span>
    ${flow([['', 'parser.py', 'Fillers, backtracks, field extraction, range checks'], ['', 'triage.py', 'Hb and BP rules, read-back text'], ['teal', 'database.py', 'SQLite volume, CSV export']])}</div></div>`,
}
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const page = await browser.newPage()
await page.setViewport({ width: 1600, height: 200, deviceScaleFactor: 1 })
for (const [name, body] of Object.entries(art)) {
  await page.setContent(css + body)
  await page.evaluate(() => document.fonts.ready)
  await (await page.$('body')).screenshot({ path: fileURLToPath(new URL(`images/${name}.png`, import.meta.url)) })
}
await browser.close()
