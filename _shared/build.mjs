import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const tools = JSON.parse(readFileSync(join(root, '_shared/tools.json'), 'utf8'))

const CATS = { money: 'Money and countries', nature: 'Weather and nature', food: 'Food and drink', travel: 'Travel and energy', words: 'Words and books', media: 'Film, music and sport', web: 'Web and code', work: 'Work and marketing' }
const STATES = { key: 'Needs your key', sample: 'Sample data', down: 'Not working now' }
const CHROMA = { money: 0.1, nature: 0.09, food: 0.15, travel: 0.05, words: 0.14, media: 0.12, web: 0.15, work: 0.07 }
const OWN_LETTERING = {
  '20-random-quote-generator': ['serif', 'mono'], '36-rhyme-finder': ['hand'], '56-beer-pairing-tool': ['display'],
  '75-movie-showtimes-aggregator': ['marquee'], '79-comic-book-release-tracker': ['display', 'comic'], '81-lorem-ipsum-alternative': [],
}
const SERIFS = ['Faustina', 'Epunda Slab', 'Manuale', 'Piazzolla', 'Source Serif 4', 'Roboto Serif']
const FIXED_WIDTH = ['40-vehicle-vin-decoder', '82-password-strength-checker']
const NEEDS_GAP = ['06', '13', '19', '40', '47', '58', '66', '67', '70', '77', '80', '90']
const BIG_TYPE = ['20-random-quote-generator', '73-lyrics-display-tool', '81-lorem-ipsum-alternative']

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const round = (n, p = 3) => String(+n.toFixed(p))

function srgbToOklch(r, g, b) {
  const [R, G, B] = [r, g, b].map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [L, Math.hypot(a, bb), (Math.atan2(bb, a) * 180 / Math.PI + 360) % 360]
}

function parse(text) {
  let m = text.match(/^#([0-9a-f]{3,8})$/i)
  if (m) {
    const h = m[1].length < 6 ? [...m[1]].map(c => c + c).join('') : m[1]
    const n = i => parseInt(h.slice(i, i + 2), 16) / 255
    return [...srgbToOklch(n(0), n(2), n(4)), h.length === 8 ? round(n(6)) : null]
  }
  m = text.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.%]+))?\s*\)$/)
  if (m) return [...srgbToOklch(m[1] / 255, m[2] / 255, m[3] / 255), m[4] ?? null]
  m = text.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?(?:\s*\/\s*([\d.%]+))?\s*\)$/)
  if (m) return [m[2] ? m[1] / 100 : +m[1], +m[3], +m[4], m[5] ?? null]
  return null
}

const COLOUR = /#[0-9a-f]{3,8}\b|rgba?\([^()]*\)|oklch\([^()]*\)/gi
const ACCENT = /^--(color-)?(accent|primary|brand|cta|link|action)(-|$)/
const MEANING = /danger|error|bad|success|ok\b|warn|pos\b|neg\b|good|fair|poor|gain|loss|\bup\b|down|sev|crit|risk|aqi|uv|cat-|chart|series|status|severe|live|mag-|score|cell-|heat|-hm-|band|grade|correct|excellent|easy|moderate|type-|pub-|macro|wine|metal|sun|cork|wood|cabinet|pin|photo|spine|country|-[sc]\d$|arc-|sky|yellow|orange|amber|cmyk|logo|-high|-low|ticket-red|win$|cover|tile|seg-|star|note-|magnet|highlight|--av-|avatar|day-|--st-|zone|board|marquee|lcd|needle|dial|knob|plate|claret|digit|bulb|flap|sign|climbing|poster-ink|ridge|tab$|cap-|new|term-/
const near = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b)) < 22

function tokens(css, tool) {
  const darkFirst = /\[data-theme="light"\]\s*\{\s*$/m.test(css)
  let dark = darkFirst, accentHue = null
  const lines = css.split('\n')
  const scan = from => {
    for (let i = from; i < lines.length && !(i > from && /^\s*:root|^\s*\[data-theme/.test(lines[i])); i++) {
      const m = lines[i].match(/(--[\w-]+)\s*:\s*([^;]+);/)
      if (m && /^--(color-)?(accent|primary|brand)$/.test(m[1])) { const c = parse(m[2].trim()); if (c && c[1] > 0.045) return c[2] }
    }
    return accentHue
  }
  return lines.map((line, i) => {
    if (/:root|\[data-theme/.test(line)) { dark = /data-theme/.test(line) ? /dark/.test(line) : darkFirst; accentHue = scan(i) }
    return line.replace(/(--[\w-]+)(\s*:\s*)([^;]+);/g, (all, name, gap, value) => {
      if (/^--font/.test(name)) {
        if ((OWN_LETTERING[tool.slug] || []).some(k => name.includes(k))) return all
        return `${name}${gap}var(${/mono/.test(name) && FIXED_WIDTH.includes(tool.slug) ? '--aa-mono' : '--aa-font'});`
      }
      if (/^--(radius|r-|r$)/.test(name)) {
        const px = value.trim().match(/^([\d.]+)(px|rem)$/)
        return px ? `${name}${gap}${Math.min(px[1] * (px[2] === 'rem' ? 16 : 1), /lg|xl/.test(name) ? 8 : 6)}px;` : all
      }
      if (/^--text/.test(name) && !BIG_TYPE.includes(tool.slug)) {
        return name + gap + value.replace(/([\d.]+)rem/g, (r, n) => `${round(Math.min(Math.max(+n, /xs/.test(name) ? 0.8125 : /sm/.test(name) ? 0.875 : 0.8125), 2.75), 4)}rem`) + ';'
      }
      return name + gap + value.replace(COLOUR, text => {
        const c = parse(text)
        if (!c) return text
        let [L, C, H, A] = c
        const alpha = A == null ? '' : ` / ${A}`
        const neutral = C < 0.045
        if (neutral) {
          if (!dark && L > 0.9 && A == null) L = 0.97 + (L - 0.9) * 0.3
          return `oklch(${round(L * 100, 1)}% ${round(Math.min(C, L > 0.93 && !dark ? 0.004 : 0.012))} var(--aa-h)${alpha})`
        }
        if (MEANING.test(name)) return text
        if (ACCENT.test(name) || (accentHue != null && near(H, accentHue))) {
          const cap = dark && tool.cat === 'travel' ? 0.14 : CHROMA[tool.cat]
          return `oklch(${round(L * 100, 1)}% ${round(Math.min(C, cap))} var(--aa-h)${alpha})`
        }
        return text
      }).replace(/^oklch\((\d+(?:\.\d+)?)%/, (t, L) => (!/(faint|muted|ink-3|dim|text-3)$/.test(name) || /receipt|player|code|board|flap|lcd|console|term|night|dark|sign|band|plate|stage|screen|-on-/.test(name) ? t : `oklch(${dark ? Math.max(+L, 66) : Math.min(+L, 52)}%`)) + ';'
    })
  }).join('\n')
}

const ROUND_THINGS = /toggle|switch|slider|track|thumb|knob|dot|bar|fill|progress|meter|led|lamp|swatch|ring|avatar|spin|handle|range|radio|pin|bead|line|scroll/i

function styles(css, tool) {
  const big = BIG_TYPE.includes(tool.slug)
  return css.replace(/([^{}]*)\{([^{}]*)\}/g, (all, selector, body) => {
    let b = body
    b = b.replace(/\s*text-transform:\s*uppercase;?/g, '').replace(/\s*font-variant(-caps)?:\s*(all-)?small-caps;?/g, '')
    b = b.replace(/\s*letter-spacing:\s*(0?\.\d+|[1-9][\d.]*)(em|px|rem);?/g, '')
    b = b.replace(/font-size:\s*([\d.]+)(px|rem)/g, (t, n, u) => (n * (u === 'rem' ? 16 : 1) < 12 ? `font-size: ${u === 'rem' ? '0.75rem' : '12px'}` : !big && u === 'rem' && n > 3 ? 'font-size: 3rem' : t))
    b = b.replace(/(?<!-)box-shadow:\s*[2-9]\d?px [2-9]\d?px 0 var\([^)]*\)(,\s*)?/g, (t, comma) => (comma ? 'box-shadow: ' : 'box-shadow: none'))
    b = b.replace(/(padding:\s*)(var\([^)]*\)|\S+) (?:8\d|9\d|1\d\d)px (var\([^)]*\)|\S+) (var\([^)]*\)|clamp\([^)]*\)|[^\s;]+)/g, '$1$2 $4 $3 $4')
    if (!/snippet|detail-grid/.test(selector)) b = b.replace(/\s*padding-right:\s*(?:8\d|9\d|1\d\d)px;?/g, '')
    if (!ROUND_THINGS.test(selector)) b = b.replace(/border-radius:\s*(\d+)px/g, (t, n) => (+n > 8 ? 'border-radius: var(--aa-radius)' : t))
    if (!/^\s*(html|body|html, body)\s*$/.test(selector.split('*/').pop())) b = b.replace(/(?<!- )\b100d?vh\b(?! - var\(--aa-head-h\))/g, '(100dvh - var(--aa-head-h))').replace(/(height:\s*)\(100dvh - var\(--aa-head-h\)\)/g, '$1calc(100dvh - var(--aa-head-h))')
    return `${selector}{${b}}`
  })
}

const tag = t => (t.state ? `<span class="aa-state">${STATES[t.state]}</span>` : '')
const bar = t => `<aa-bar><a href="../00-homepage/index.html">All tools</a><a href="../00-homepage/index.html#${t.cat}">${CATS[t.cat]}</a><p>${esc(t.line)}</p><p>Data from <b>${esc(t.api)}</b></p>${t.note ? `<p>${t.state ? `<b>${STATES[t.state]}.</b> ` : ''}${esc(t.note)}</p>` : ''}</aa-bar>`
const head = (t, el) => `<${el} class="aa-head${NEEDS_GAP.includes(t.slug.split('-')[0]) ? ' aa-gap' : ''}"${t.left ? ` style="--aa-left: ${t.left}"` : ''}><h1>${esc(t.name)}</h1>${tag(t)}</${el}>`

const markup = html => html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, '')

function page(html, t) {
  let s = html
  s = s.replace(/<html[^>]*>/, m => `<html lang="en" data-cat="${t.cat}"${t.look === 'own' ? ` data-default-theme="${m.match(/data-default-theme="(\w+)"/)[1]}"` : ''}${t.font ? ` style="--aa-font: '${t.font}', ${SERIFS.includes(t.font) ? 'Georgia, serif' : 'system-ui, sans-serif'}"` : ''}>`)
  s = s.replace(/<title>[^<]*<\/title>/, `<title>${esc(t.name)}</title>`)
  s = s.replace(/\n?\s*<meta name="description"[^>]*>/, '').replace(/(<title>[^<]*<\/title>)/, `$1\n<meta name="description" content="${esc(t.line)}">`)
  if (!s.includes('rel="icon"')) s = s.replace('</title>', '</title>\n<link rel="icon" href="../_shared/icon.svg" type="image/svg+xml">')
  s = s.replace(/\n?<aa-bar>[\s\S]*?<\/aa-bar>/, '').replace(/\n?<(header|div) class="aa-head[^>]*>[\s\S]*?<\/\1>/, '').replace(/\n?<h1 class="aa-name">[^<]*<\/h1>/, '')
  if (t.look === 'own') {
    if (t.state && !s.includes('class="aa-state"')) throw Error(`${t.slug} has no place for its "${STATES[t.state]}" label`)
    if (!/<h1/.test(markup(s))) s = s.replace(s.includes('<main') ? /<main[^>]*>/ : /<body[^>]*>/, m => `${m}\n<h1 class="aa-name">${esc(t.name)}</h1>`)
    return s.replace(/<span class="aa-state">[^<]*<\/span>/, tag(t)).replace(/<body[^>]*>/, m => `${m}\n${bar(t)}`)
  }
  s = s.replace(/\n?[ \t]*<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>/g, '')
  s = s.replace(/<style>([\s\S]*?)<\/style>/, (_, css) => `<style>${styles(css, t)}</style>`)
  s = s.replace(/\n?<link rel="stylesheet" href="\.\.\/_shared\/family\.css">/, '').replace('</head>', '<link rel="stylesheet" href="../_shared/family.css">\n</head>')
  return s.replace(/<body[^>]*>/, m => `${m}\n${bar(t)}\n${head(t, /<header|role="banner"/.test(markup(s)) ? 'div' : 'header')}`)
}

const put = (file, next) => { const f = join(root, file), old = readFileSync(f, 'utf8'); if (old !== next) { writeFileSync(f, next); return 1 } return 0 }
let changed = 0
for (const t of tools) {
  if (t.look !== 'own') changed += put(`${t.slug}/tokens.css`, tokens(readFileSync(join(root, t.slug, 'tokens.css'), 'utf8'), t))
  changed += put(`${t.slug}/index.html`, page(readFileSync(join(root, t.slug, 'index.html'), 'utf8'), t))
}

const entry = t => `<li data-slug="${t.slug}" data-cat="${t.cat}" data-testid="app-card" data-words="${esc(t.words)}"><a href="../${t.slug}/index.html"><b>${esc(t.name)}</b><i aria-hidden="true"></i><span${t.state ? ' class="state"' : ''}>${t.state ? STATES[t.state].toLowerCase() : esc(t.api)}</span><small>${esc(t.line)}</small></a></li>`
const index = Object.entries(CATS).map(([cat, label]) => {
  const list = tools.filter(t => t.cat === cat).sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }))
  return `<section id="${cat}" data-cat="${cat}"><h2>${label}</h2><ul>\n${list.map(entry).join('\n')}\n</ul></section>`
}).join('\n')
const chips = Object.entries(CATS).map(([cat, label]) => `<button type="button" class="filter-btn" data-cat="${cat}" aria-pressed="false">${label}<span>${tools.filter(t => t.cat === cat).length}</span></button>`).join('\n')
const home = '00-homepage/index.html'
changed += put(home, readFileSync(join(root, home), 'utf8')
  .replace(/(<div id="chips"[^>]*>)[\s\S]*?(<\/div>)/, `$1\n${chips}\n$2`)
  .replace(/(<div id="grid"[^>]*>)[\s\S]*?(<\/div>)/, `$1\n${index}\n$2`))
console.log(`${changed} files written`)
