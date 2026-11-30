// Generates narration (local Kokoro TTS) and the HyperFrames composition (index.html).
import { execFileSync, execSync } from 'node:child_process'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import ffprobe from 'ffprobe-static'

mkdirSync('assets/vo', { recursive: true })
for (const [pkg, file] of [['eb-garamond', 'eb-garamond-latin-400-normal'], ['figtree', 'figtree-latin-400-normal'], ['figtree', 'figtree-latin-600-normal']])
  copyFileSync(`node_modules/@fontsource/${pkg}/files/${file}.woff2`, `assets/${file}.woff2`)
copyFileSync('node_modules/gsap/dist/gsap.min.js', 'assets/gsap.min.js')

const img = (name, cls) => `<img class="a ${cls}" src="assets/${name}.png" alt="">`
const split = (kicker, title, extra, visual) =>
  `<div class="col"><span class="a badge">${kicker}</span><h2 class="a">${title}</h2>${extra}</div><div class="vis">${visual}</div>`

// [dark?, narration, markup]
const scenes = [
  [1, "India's one million ASHA workers carry maternal care door to door. Then comes the paperwork.",
    `<div class="mid"><span class="a badge lav">Healthcare Access</span><h1 class="a">One million ASHA workers.</h1><h1 class="a fog">One form at a time.</h1></div>`],
  [0, 'Real speech is messy. People correct themselves mid sentence, and plain voice typing keeps both numbers.',
    `<div class="mid"><span class="a badge">The problem</span><h1 class="a quote">“Weight <span class="old">54 kg<i></i></span>,<br>nahi <mark>55 kg</mark> hai.”</h1><p class="a">Plain dictation records both. The register needs one.</p></div>`],
  [1, 'ASHA Flow turns that spoken note into a structured register entry.',
    split('ASHA-Flow', 'Speak the visit. The register writes itself.', '', img('home', 'shot wide'))],
  [0, 'This Hinglish note is loaded from a built in demo scenario. It has a filler, and a self correction.',
    split('1 · Capture', 'Mic, typing, or keyboard dictation', '<p class="a">Hindi · Tamil · English</p>', img('note', 'shot tall'))],
  [0, 'The corrected weight, fifty five kilos, is kept, and the card shows exactly what changed.',
    split('2 · Backtrack', 'The correction wins', img('pill', 'zoom'), img('card-hi', 'shot tall'))],
  [1, 'Haemoglobin nine point two is under ten, so moderate anaemia is flagged at once, with the next action.',
    `<div class="mid"><span class="a badge lav">3 · Triage</span><h1 class="a">Risk, flagged as you finish.</h1>${img('alert', 'band')}</div>`],
  [0, 'Before saving, the app reads a short summary back, so the worker can check it by ear.',
    split('4 · Read-back', 'Verify without proofreading', '', img('readback', 'shot wide'))],
  [0, 'One tap confirms. The record joins the local register, ready to export as a C S V file.',
    split('5 · Register', 'Confirm, sync, export', '<p class="a">SQLite · CSV download</p>', img('register', 'shot tall'))],
  [0, 'Now in Tanglish. Blood pressure one forty over ninety raises a critical alert, and the weight correction is resolved.',
    split('Tanglish', '“62 kg illa 64 kg”', img('pill-ta', 'zoom'), img('card-ta', 'shot tall'))],
  [1, 'The parser and triage are rule based. One docker compose command starts everything, with no A P I keys.',
    `<div class="mid"><span class="a badge lav">Architecture</span><div class="flow">${['Voice or text', 'Rule-based parser', 'Triage rules', 'SQLite + CSV'].map((s) => `<b class="a">${s}</b>`).join('<em class="a">→</em>')}</div><code class="a">docker compose up --build</code><p class="a">No API keys. Live browser speech recognition may need internet.</p></div>`],
  [1, 'ASHA Flow. Speak the visit. Built by team eight bit.',
    `<div class="mid"><h1 class="a">ASHA-Flow</h1><h2 class="a">Speak the visit.</h2><span class="a badge lav">Team 8-BIT · Build for Bharat · Round 2</span><p class="a fog">Prototype with fictional data. Not a medical device. Synthetic narration.</p></div>`],
]

let t = 0
const timed = scenes.map(([dark, say, html], i) => {
  const wav = `assets/vo/${i}.wav`
  writeFileSync(`assets/vo/${i}.txt`, say.replaceAll('ASHA', 'Aasha'))
  execSync(`npx --no-install hyperframes tts assets/vo/${i}.txt -v bf_emma -s 0.98 -o ${wav}`, { stdio: 'pipe' })
  const vo = Number(execFileSync(ffprobe.path, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]).toString())
  const scene = { i, dark, say, html, start: t, dur: +(vo + 1.3).toFixed(2), vo: +vo.toFixed(2) }
  t = +(t + scene.dur).toFixed(2)
  return scene
})

writeFileSync('index.html', `<!doctype html>
<html lang="en"><head><meta charset="UTF-8">
<script src="assets/gsap.min.js"></script>
<style>
@font-face{font-family:G;src:url(assets/eb-garamond-latin-400-normal.woff2)}
@font-face{font-family:F;src:url(assets/figtree-latin-400-normal.woff2)}
@font-face{font-family:F;font-weight:600;src:url(assets/figtree-latin-600-normal.woff2)}
*{margin:0;padding:0;box-sizing:border-box}
body,#root{width:1920px;height:1080px;overflow:hidden;background:#ffffeb;font-family:F}
.scene{position:absolute;inset:0;display:flex;align-items:center;gap:80px;padding:80px 120px 170px;background:#ffffeb;color:#1a1a1a}
.scene.dark{background:#1a1a1a;color:#ffffeb}
h1{font:400 128px/.95 G;letter-spacing:-4px} h2{font:400 88px/1 G;letter-spacing:-2.5px} p{font-size:38px;line-height:1.3}
.col,.mid{display:flex;flex-direction:column;align-items:flex-start;gap:40px}
.col{width:700px;flex:none} .mid{width:100%} .vis{flex:1;display:flex;justify-content:center;align-items:center;height:100%}
.badge{background:#034f46;color:#ffffeb;border-radius:999px;padding:12px 32px;font:600 30px F}
.lav{background:#f0d7ff;color:#1a1a1a} .fog{color:#8a8a80}
.shot{border-radius:40px;max-width:100%} .tall{max-height:830px} .wide{width:100%;border:2px solid #1a1a1a}
.zoom{width:620px} .band{width:1400px;border-radius:32px}
.quote{line-height:1.35} .old{display:inline-block;margin-left:24px;position:relative;color:#8a8a80} .old i{position:absolute;left:0;top:55%;width:100%;height:8px;background:#1a1a1a;transform-origin:left}
mark{background:#f0d7ff;border-radius:20px;padding:0 20px}
.flow{display:flex;align-items:center;gap:24px} .flow b{border:2px solid #ffffeb;border-radius:32px;padding:36px 32px;font:600 36px F} .flow em{font:normal 48px F}
code{font:600 48px Consolas,monospace;background:#034f46;border-radius:12px;padding:24px 40px}
.cap{position:absolute;left:120px;right:120px;bottom:48px;border:2px solid #1a1a1a;border-radius:999px;background:#ffffeb;color:#1a1a1a;padding:22px 40px;font-size:30px;text-align:center}
</style></head><body>
<div id="root" data-composition-id="root" data-start="0" data-duration="${t}" data-width="1920" data-height="1080">
${timed.map((s) => `<div id="s${s.i}" class="clip scene${s.dark ? ' dark' : ''}" data-start="${s.start}" data-duration="${s.dur}" data-track-index="0">${s.html}<div class="cap">${s.say.replace('A P I', 'API').replace('C S V', 'CSV').replace('ASHA Flow', 'ASHA-Flow')}</div></div>
<audio id="v${s.i}" src="assets/vo/${s.i}.wav" data-start="${(s.start + 0.4).toFixed(2)}" data-duration="${s.vo}" data-track-index="1" data-volume="1"></audio>`).join('\n')}
</div>
<script>
const tl = gsap.timeline({ paused: true });
${JSON.stringify(timed.map(({ i, start, dur }) => ({ i, start, dur })))}.forEach(({ i, start, dur }) => {
  const q = (s) => document.querySelectorAll('#s' + i + ' ' + s);
  tl.fromTo(q('.a'), { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: .6, stagger: .14, ease: 'power3.out' }, start + .1);
  if (q('.vis img').length) tl.fromTo(q('.vis'), { scale: .97 }, { scale: 1.03, duration: dur, ease: 'none' }, start);
  if (q('.zoom, .band').length) tl.fromTo(q('.zoom, .band'), { scale: .7 }, { scale: 1, duration: .8, ease: 'back.out(1.8)' }, start + 1.1);
  if (q('.old i').length) {
    tl.fromTo(q('.old i'), { scaleX: 0 }, { scaleX: 1, duration: .5 }, start + 2.4);
    tl.fromTo(q('mark'), { scale: .9 }, { scale: 1.08, duration: .5, ease: 'back.out(2)' }, start + 3);
  }
});
window.__timelines = window.__timelines || {};
window.__timelines.root = tl;
</script></body></html>
`)
console.log(`index.html written: ${scenes.length} scenes, ${t.toFixed(1)}s`)
