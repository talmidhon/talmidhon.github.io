// בונה את האתר לתיקייה dist: node build.mjs
// דף של תוכנה נבנה מהרידמי, מהצילום ומהגרסה האחרונה שבמאגר שלה. תקלה באחת מהן עוצרת הכול, והאתר הקיים נשאר.
import fs from 'node:fs'
const OWNER = 'talmidhon', SITE = `https://${OWNER}.github.io`, OUT = 'dist'
const read = f => fs.readFileSync(f, 'utf8')
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const write = (f, data) => { fs.mkdirSync(`${OUT}/${f}`.replace(/\/[^/]*$/, ''), {recursive: true}); fs.writeFileSync(`${OUT}/${f}`, data) }

async function get(url, api) {
  const headers = api && process.env.GH_TOKEN ? {authorization: `Bearer ${process.env.GH_TOKEN}`} : {}
  if (api) headers.accept = 'application/vnd.github.raw+json'
  const answer = await fetch(url, {headers, signal: AbortSignal.timeout(30000)})
  if (!answer.ok) throw Error(`${answer.status} ${url}`)
  return answer
}

// Markdown של הרידמי, רק מה שיש בו: כותרות, רשימות, טבלאות, הדגשה, קוד וקישורים
function markdown(text, repo) {
  const inline = s => esc(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => `<a href="${/^(https?:|mailto:)/.test(url) ? url : `https://github.com/${OWNER}/${repo}/blob/main/${url}`}">${label}</a>`)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>')
  const out = []
  for (const block of text.split(/\n{2,}/).map(b => b.trim()).filter(Boolean)) {
    const lines = block.split('\n')
    if (/^## /.test(block)) out.push(`<h2>${inline(block.slice(3))}</h2>`)
    else if (/^(- |\d+\. )/.test(block)) {
      const items = lines.map(l => l.replace(/^(- |\d+\. )/, '')), steps = /^\d/.test(block)
      // כרטיסיות רק כשכל פריט נפתח בהדגשה, והיא נעשית כותרת
      const cards = items.every(i => i.startsWith('**')), item = i => cards ? inline(i).replace(/^<b>(.+?)[.,:]?<\/b>/, '<b class="t">$1</b>') : inline(i)
      const tag = steps ? 'ol' : 'ul'
      out.push(`<${tag}${cards ? ' class="cards"' : ''}>${items.map(i => `<li>${item(i)}</li>`).join('')}</${tag}>`)
    } else if (block.startsWith('|')) {
      const rows = lines.filter(l => !/^\|[-| :]+\|$/.test(l)).map(l => l.slice(1, -1).split('|').map(c => inline(c.trim())))
      out.push(`<div class="table"><table>${rows.map((r, i) => `<tr>${r.map(c => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</table></div>`)
    } else out.push(`<p>${inline(lines.join(' '))}</p>`)
  }
  return out.join('\n')
}

function readme(source, repo) {
  // הקוד גלוי, אבל זה לא "קוד פתוח". ברידמי בלי קישור לרישיון הקישור נוסף כאן.
  const text = source.replace(/\r/g, '').replace(/הקוד גלוי לעיון/g, 'הקוד [גלוי לעיון](LICENSE)').replace(/<details>[\s\S]*?<\/details>/g, '').replace(/^<\/?div[^>]*>$/gm, '')
  const pick = (what, pattern) => { const m = text.match(pattern); if (!m) throw Error(`${repo}: ברידמי חסר ${what}`); return m }
  const [, name] = pick('שם', /^# (.+)$/m), [, lead] = pick('משפט פתיחה', /^\*\*(.+)\*\*$/m), [, alt, shot] = pick('צילום', /!\[([^\]]*)\]\(([^)]+)\)/)
  const body = text.split(/\n{2,}/).map(b => b.trim())
    .filter(b => b && !/^# |^!\[|^### \[להורדה\]|^\[English\]|^פיתוח:/.test(b) && b !== `**${lead}**`).join('\n\n')
  return {name, lead, alt, shot, html: markdown(body, repo)}
}

const page = ({title, text, path, body, home, image}) => `<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(text)}"><link rel="canonical" href="${SITE}${path}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(text)}"><meta property="og:url" content="${SITE}${path}"><meta property="og:type" content="website"><meta property="og:locale" content="he_IL"><meta property="og:image" content="${SITE}${image ?? '/assets/share.png'}">
<link rel="icon" href="/assets/icons/talmidhon.svg"><link rel="preload" href="/assets/rubik.woff" as="font" type="font/woff" crossorigin><link rel="stylesheet" href="/style.css"></head><body>
<header${home ? ' class="top"' : ''}><div class="w"><a class="brand" href="/"><img src="/assets/icons/talmidhon.svg" alt=""><b>תלמידהון</b></a><a href="/#apps">עבודות</a><a href="/#contact">יצירת קשר</a></div></header>
<main>${body}</main>
<footer>${read('src/links.html').trim()}<a href="/" lang="en">talmidhon</a> · <a href="/privacy/">פרטיות</a></footer>${home ? '<script src="/home.js"></script>' : ''}</body></html>
`

const apps = await Promise.all(JSON.parse(read('apps.json')).map(async app => {
  const raw = `https://raw.githubusercontent.com/${OWNER}/${app.repo}/main/`
  const [text, release] = await Promise.all([get(`https://api.github.com/repos/${OWNER}/${app.repo}/readme`, true).then(r => r.text()), get(`https://api.github.com/repos/${OWNER}/${app.repo}/releases/latest`, true).then(r => r.json())])
  const info = readme(text, app.repo)
  if (/GPL|\bMIT\b|קוד פתוח|הקוד (ה)?פתוח/.test(info.html)) throw Error(`${app.repo}: ברידמי עדיין כתוב הרישיון הישן`)
  if (!release.assets?.length) throw Error(`${app.repo}: אין קובץ להורדה`)
  return {...app, ...info, version: release.tag_name.replace(/^v/, ''), file: release.assets[0].name, picture: Buffer.from(await (await get(raw + info.shot)).arrayBuffer())}
}))

fs.rmSync(OUT, {recursive: true, force: true})
fs.cpSync('src/assets', `${OUT}/assets`, {recursive: true})
// הדפים של מייל לפלאפון עוברים כמות שהם, באותן כתובות
fs.cpSync('mail-to-phone', `${OUT}/mail-to-phone`, {recursive: true})
write('style.css', read('src/style.css')); write('home.js', read('src/home.js')); write('.nojekyll', '')

const cards = apps.map(a => `<li><a class="card" href="/${a.slug}/"><img src="/assets/icons/${a.slug}.svg" alt=""><h3>${esc(a.name)}</h3><p>${esc(a.text)}</p></a></li>`).join('')
const about = 'מערכות למוסדות, לגמ"חים ולעסקים. בעברית מלאה, פשוטות להפעלה, וגם למחשבים בלי אינטרנט.'
write('index.html', page({title: 'תלמידהון - תוכנה שנבנית סביב העבודה שלכם', text: about, path: '/', home: true, body: read('src/home.html').replace('{{book}}', () => read('src/book.svg')).replace('{{cards}}', () => cards)}))
for (const a of apps) {
  write(`${a.slug}/screenshot.png`, a.picture)
  write(`${a.slug}/index.html`, page({title: `${a.name} - תלמידהון`, text: `${a.lead} ${a.text}`, path: `/${a.slug}/`, image: `/${a.slug}/screenshot.png`, body: `<div class="app"><div class="w"><img class="icon" src="/assets/icons/${a.slug}.svg" alt=""><h1>${esc(a.name)}</h1><p class="lead">${esc(a.lead)}</p><a class="btn" href="https://github.com/${OWNER}/${a.repo}/releases/latest/download/${a.file}">להורדה</a><p class="meta"><span>גרסה ${a.version}</span><a href="https://github.com/${OWNER}/${a.repo}">הקוד ב-GitHub</a></p><img class="shot" src="screenshot.png" alt="${esc(a.alt)}" width="1600" height="1000"></div></div>
<div class="prose">${a.html}<div class="more"><h2>צריכים תוכנה למוסד, לגמ"ח או לעסק?</h2><a class="btn" href="/#contact">ספרו לי מה אתם צריכים</a></div></div>`}))
}
write('privacy/index.html', page({title: 'פרטיות - תלמידהון', text: 'איזה מידע נשמר באתר של תלמידהון.', path: '/privacy/', body: read('src/privacy.html')}))
write('404.html', page({title: 'הדף לא נמצא - תלמידהון', text: 'הדף לא נמצא', path: '/', body: '<div class="app"><div class="w"><h1>הדף לא נמצא</h1><p class="lead">ייתכן שהכתובת השתנתה.</p><a class="btn" href="/">לדף הבית</a></div></div>'}))
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', ...apps.map(a => `/${a.slug}/`), '/privacy/'].map(p => `<url><loc>${SITE}${p}</loc></url>`).join('')}</urlset>\n`)
console.log(apps.map(a => `${a.name} ${a.version} ${a.file}`).join('\n'))
