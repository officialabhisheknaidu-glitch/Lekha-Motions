'use strict'
const $ = (s) => document.querySelector(s)
const all = (s) => [...document.querySelectorAll(s)]
const icon = (id) => '<svg class="icon" aria-hidden="true"><use href="#' + id + '"/></svg>'
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const editor = $('.bar .btn').href
function choose(selector, index) {
  all(selector + ' button').forEach((el, i) => el.setAttribute('aria-pressed', i === index))
}
function bind(selector, handler) {
  all(selector + ' button').forEach(
    (el, i) =>
      (el.onclick = () => {
        choose(selector, i)
        handler(i)
      }),
  )
}

const menu = $('#menu')
function menuState(open) {
  menu.setAttribute('aria-expanded', open)
  menu.innerHTML = icon(open ? 'close' : 'menuIcon')
  $('#navigation').classList.toggle('open', open)
}
menu.onclick = () => menuState(menu.getAttribute('aria-expanded') !== 'true')
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#navigation').classList.contains('open')) {
    menuState(false)
    menu.focus()
  }
})
document.addEventListener('click', (e) => {
  if (!e.composedPath().includes(menu)) menuState(false)
  const link = e.target.closest('a[href^="https://"]')
  if (!link || link.closest('#leave')) return
  e.preventDefault()
  $('#leave a').href = link.href
  $('#leave').showModal()
})
$('#leave a').onclick = $('#leave button').onclick = () => $('#leave').close()
all('dialog').forEach(
  (dialog) =>
    (dialog.onclick = (e) => {
      if (e.target !== dialog) return
      const r = dialog.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dialog.close()
    }),
)

// These short, silent title sequences use still photography and timed type.
const scenes = [
  [
    'studio',
    'English',
    'en',
    'Podcast clips',
    'Find your',
    'voice.',
    'Podcast host speaking into a microphone',
  ],
  ['day', 'Hindi', 'hi', 'Personal brands', 'अपनी धुन', 'में जियो', 'Woman smiling in the sun'],
  ['ramen', 'Japanese', 'ja', 'Food reels', '最高の', '一杯', 'Chopsticks lifting ramen'],
  ['street', 'French', 'fr', 'City guides', 'Paris ou', 'Tokyo ?', 'Neon street in Tokyo'],
  ['music', 'Portuguese', 'pt', 'Campaigns', 'Sinta o', 'ritmo.', 'Musician in sunglasses'],
  ['track', 'English', 'en', 'Fitness shorts', 'PUSH YOUR', 'LIMITS', 'Runner on a track'],
  ['lake', 'Spanish', 'es', 'Travel vlogs', 'Un viaje', 'sin fin.', 'Hiker by a mountain lake'],
]
const encore = [
  ['Tell your', 'story.'],
  ['दिल से', 'बोलो'],
  ['いただき', 'ます'],
  ['Sous les', 'néons.'],
  ['Viva a', 'música.'],
  ['KEEP', 'MOVING'],
  ['Sigue', 'viajando.'],
]
let focus = 0,
  running = !reduced.matches,
  visible = true,
  elapsed = 0,
  last = 0,
  frame
const reel = $('.reels')
const cards = scenes.map(([id, lang, code, kind, a, b, alt], i) => {
  const el = document.createElement('button')
  el.className = 'reel ' + id
  const image = i === 0 ? reel.querySelector('.studio img') : new Image(576, 800)
  image.alt = alt
  if (i !== 0) image.fetchPriority = 'low'
  el.innerHTML =
    '<span class="sr purpose"></span><span class="tag">' +
    icon('world') +
    lang +
    '</span><span class="line" lang="' +
    code +
    '"><strong>' +
    a +
    '</strong><em>' +
    b +
    '</em></span><span class="clock">' +
    icon('play') +
    '<span></span></span>'
  el.querySelector('.purpose').after(image)
  if (i === 0) reel.replaceChildren(el)
  else reel.append(el)
  el.onclick = () => {
    if (i === focus) running = !running
    else {
      focus = i
      elapsed = 0
      running = !reduced.matches
    }
    updateReel()
  }
  return el
})
function setCue(i, second) {
  const el = cards[i]
  if (el.dataset.cue === String(second)) return
  el.dataset.cue = second
  const [a, b] = second ? encore[i] : scenes[i].slice(4, 6)
  const line = el.querySelector('.line')
  line.firstChild.textContent = a
  line.lastChild.textContent = b
  if (!reduced.matches && i === focus && running) {
    for (const [j, part] of [...line.children].entries()) {
      part.animate(
        [
          { opacity: 0.25, translate: '0 .15em', scale: '.85' },
          { opacity: 1, translate: '0 0', scale: 1 },
        ],
        { duration: 285, delay: j * 130, easing: 'cubic-bezier(.16,.85,.24,1)', fill: 'backwards' },
      )
    }
  }
}
function tick(now) {
  elapsed = (elapsed + Math.min(75, now - last)) % 4600
  last = now
  const el = cards[focus]
  el.style.setProperty('--played', elapsed / 46 + '%')
  setCue(focus, elapsed > 2600)
  frame = requestAnimationFrame(tick)
}
function sync() {
  cancelAnimationFrame(frame)
  if (running && visible && !document.hidden && !$('dialog[open]')) {
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
}
function updateReel() {
  cards.forEach((el, i) => {
    const offset = ((i - focus + 10) % 7) - 3
    const active = offset === 0
    el.style.setProperty('--offset', offset)
    el.style.setProperty('--distance', Math.abs(offset))
    el.dataset.place = Math.abs(offset)
    el.tabIndex = active ? 0 : -1
    el.inert = Math.abs(offset) > 2
    const image = el.querySelector('img')
    if (!el.inert && !image.hasAttribute('src')) image.src = 'assets/' + scenes[i][0] + '.webp'
    setCue(i, active && elapsed > 2600)
    el.style.setProperty('--played', active ? elapsed / 46 + '%' : '0%')
    el.querySelector('use[href="#play"], use[href="#pause"]').setAttribute(
      'href',
      active && running ? '#pause' : '#play',
    )
    el.querySelector('.purpose').textContent = (active && running ? 'Pause' : 'Play') + ' caption sample. ' + scenes[i][3] + '. ' 
  })
  $('#scene').textContent = scenes[focus][3]
  sync()
}
function move(by) {
  focus = (focus + by + scenes.length) % scenes.length
  elapsed = 0
  updateReel()
}
$('.next').onclick = () => move(1)
$('.prev').onclick = () => move(-1)
reel.onkeydown = (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
  move(e.key === 'ArrowRight' ? 1 : -1)
  cards[focus].focus({ preventScroll: true })
}
let startX
reel.addEventListener('touchstart', (e) => (startX = e.touches[0].clientX), { passive: true })
reel.addEventListener(
  'touchend',
  (e) => {
    const dx = e.changedTouches[0].clientX - startX
    if (Math.abs(dx) > 48) move(dx > 0 ? -1 : 1)
  },
  { passive: true },
)
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  sync()
}).observe(reel)
reduced.onchange = () => {
  running = !reduced.matches
  updateReel()
}
updateReel()

// Keep film art out of the initial network queue.
const posters = new IntersectionObserver(entries => {
  for (const {isIntersecting,target} of entries) {
    if (!isIntersecting) continue
    target[target.tagName === 'VIDEO' ? 'poster' : 'src'] = target.dataset.poster
    posters.unobserve(target)
  }
}, {rootMargin:'220px'})
all('[data-poster]').forEach(el => posters.observe(el))

const samples = {
  en: ['English', 'A new day begins', 'The sun is rising', 'Take a deep breath'],
  hi: ['हिन्दी', 'एक नया दिन शुरू होता है', 'सूरज उग रहा है', 'गहरी साँस लो'],
  es: ['Español', 'Empieza un nuevo día', 'Sale el sol', 'Respira hondo'],
  ar: ['العربية', 'يبدأ يوم جديد', 'تشرق الشمس', 'خذ نفسًا عميقًا'],
  ta: ['தமிழ்', 'புதிய நாள் தொடங்குகிறது', 'சூரியன் உதிக்கிறது', 'ஆழமாக மூச்சு விடுங்கள்'],
  te: ['తెలుగు', 'కొత్త రోజు మొదలవుతోంది', 'సూర్యుడు ఉదయిస్తున్నాడు', 'లోతుగా శ్వాస తీసుకోండి'],
  ja: ['日本語', '新しい日が始まる', '太陽が昇る', '深呼吸して'],
  bn: ['বাংলা', 'নতুন দিন শুরু হয়', 'সূর্য উঠছে', 'গভীর শ্বাস নিন'],
}
const language = $('#language'),
  caption = $('#caption'),
  clip = $('#clip'),
  seek = $('#seek')
for (const [code, [name]] of Object.entries(samples)) {
  language.add(new Option(name, code))
  language.lastChild.lang = code
  $('.langs').insertAdjacentHTML('beforeend', '<button lang="' + code + '">' + name + '</button>')
}
function translate(i) {
  const code = Object.keys(samples)[i]
  $('#phrase').lang = code
  $('#phrase').dir = code === 'ar' ? 'rtl' : 'ltr'
  $('#phrase').textContent = samples[code][1]
}
bind('.langs', translate)
$('.langs button:nth-child(2)').click()
const presets = [
  ['Display', 'pop', '#ffca32'],
  ['Body', 'rise', '#8effbf'],
  ['SerifFace', 'still', '#ffe5cd'],
  ['Mono', 'pop', '#7defff'],
]
let treatment = 0,
  lineKey = '',
  word = -1
// Keep multi-line sample text clear of both control bars, including at 320px.
function fitCaption() {
  if (caption.hidden) return
  caption.style.fontSize = $('#size').value + 'cqw'
  const height = caption.parentElement.clientHeight
  const edge = Math.min(Number($('#position').value), 100 - Number($('#position').value))
  const available = 2 * ((height * edge) / 100 - 66)
  for (let n = 0; n < 10 && caption.offsetHeight > available; n++) {
    caption.style.fontSize = parseFloat(caption.style.fontSize) - 0.5 + 'cqw'
  }
}
new ResizeObserver(fitCaption).observe($('.phone'))
document.fonts.addEventListener('loadingdone', fitCaption)
function paint(t) {
  const code = language.value
  const unit = (clip.duration || 11.07) / 3
  const index = Math.min(2, Math.floor(t / unit))
  if (lineKey !== code + index) {
    lineKey = code + index
    word = -1
    caption.lang = code
    caption.dir = code === 'ar' ? 'rtl' : 'ltr'
    const sentence = samples[code][index + 1]
    const words =
      code === 'ja' ? sentence.match(/新しい|日が|始まる|太陽が|昇る|深呼吸|して/g) : sentence.split(' ')
    caption.innerHTML = words.map((w) => '<span>' + w + '</span>').join(code === 'ja' ? '' : ' ')
  }
  if (word === -1) fitCaption()
  const parts = [...caption.children]
  const current = Math.min(parts.length - 1, Math.floor((t / unit - index) * parts.length))
  if (current !== word) {
    parts.forEach((el, i) => el.classList.toggle('hot', i === current))
    word = current
  }
  seek.value = t
  $('#time').value = '0:' + String(Math.floor(t)).padStart(2, '0')
}
function applyStyle() {
  caption.dataset.look = treatment
  caption.dataset.motion = $('#motion').value
  caption.classList.toggle('plain', !$('#emphasis').checked)
  caption.style.setProperty('--face', $('#font').value)
  caption.style.setProperty('--accent', $('#accent').value)
  caption.style.color = $('#color').value
  caption.style.fontSize = $('#size').value + 'cqw'
  caption.style.top = $('#position').value + '%'
  caption.hidden = false
  $('#compare').setAttribute('aria-pressed', false)
  $('#compare').textContent = 'Show original'
  paint(Number(seek.value))
  fitCaption()
}
bind('.presets', (i) => {
  treatment = i
  const [font, motion, accent] = presets[i]
  $('#font').value = font
  $('#motion').value = motion
  $('#accent').value = accent
  $('#color').value = '#ffffff'
  $('#emphasis').checked = true
  applyStyle()
})
all('.panel input, .panel select').forEach((el) => (el.oninput = applyStyle))
$('#compare').onclick = () => {
  caption.hidden = !caption.hidden
  $('#compare').setAttribute('aria-pressed', caption.hidden)
  $('#compare').textContent = caption.hidden ? 'Show captions' : 'Show original'
  fitCaption()
}
$('#reset').onclick = () => {
  language.value = 'en'
  $('#size').value = '10'
  $('#position').value = '67'
  $('.presets button').click()
}
$('#reset').click()
let sampleFrame
function syncSample() {
  paint(clip.currentTime)
  if (!clip.paused) sampleFrame = requestAnimationFrame(syncSample)
}
function sampleState() {
  $('#playClip').innerHTML = icon(clip.paused ? 'play' : 'pause')
  $('#playClip').setAttribute('aria-label', clip.paused ? 'Play sample' : 'Pause sample')
  cancelAnimationFrame(sampleFrame)
  syncSample()
}
clip.onplay = clip.onpause = sampleState
clip.onloadedmetadata = () => {
  seek.max = clip.duration - 0.06
}
seek.oninput = () => {
  const t = Number(seek.value)
  clip.currentTime = t
  paint(t)
}
$('#playClip').onclick = () => (clip.paused ? clip.play() : clip.pause())
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) clip.pause()
}).observe(clip)
document.onvisibilitychange = () => {
  if (document.hidden) clip.pause()
  sync()
}

// The chapter positions refer to the two bundled October editor films.
const steps = [
  [
    'Upload',
    'Choose a short video and a caption output language. A teacher might start with one lesson, or an agency with a client’s product clip.',
    0,
    1.5,
  ],
  [
    'Generate',
    'AI turns speech into timed captions. Review the transcript and correct any words or timings before styling.',
    1,
    1.8,
  ],
  [
    'Customize',
    'Pick a template, then move one word, change its color or make it bigger. Play the sequence to check the rhythm.',
    1,
    7.8,
  ],
  [
    'Export',
    'Render a captioned MP4 for Reels or YouTube Shorts, or take SRT, WebVTT or plain text into your next edit.',
    0,
    15.2,
  ],
]
let chapter = 0
$('#steps').innerHTML = steps
  .map(([name], i) => '<button><span>0' + (i + 1) + '</span>' + name + '</button>')
  .join('')
bind('#steps', (i) => {
  chapter = i
  $('#stepDescription').textContent = steps[i][1]
})
$('#steps button').click()
const cinema = $('#cinema'),
  film = $('#cinema video')
const films = [
  [
    'templates',
    'Caption templates',
    'Silent editor demo. A clip is uploaded, a template highlights words across languages, and the video is rendered.',
  ],
  [
    'word-placement',
    'Word placement',
    'Silent editor demo. The word “strategy” is moved, enlarged and colored, then played back across several writing systems.',
  ],
]
function screenFilm(i, at = 0) {
  clip.pause()
  const [id, title, description] = films[i]
  $('#filmTitle').textContent = title
  $('#description').textContent = description
  film.poster = 'assets/lekha-' + id + '-2026-10.jpg'
  film.src = 'assets/lekha-' + id + '-2026-10.mp4'
  cinema.showModal()
  sync()
  film.currentTime = at
  film.play().catch(() => {})
}
all('[data-film]').forEach((b) => (b.onclick = () => screenFilm(+b.dataset.film)))
$('#showStep').onclick = () => screenFilm(...steps[chapter].slice(2))
$('#cinema button').onclick = () => cinema.close()
cinema.onclose = () => {
  film.pause()
  film.removeAttribute('src')
  film.load()
  sync()
}
$('#leave').onclose = sync
new MutationObserver(() => {
  if ($('#leave').open) clip.pause()
  sync()
}).observe($('#leave'), { attributes: true, attributeFilter: ['open'] })

let yearly = true,
  usd = false
const names = ['Starter', 'Creator', 'Pro']
function prices() {
  const key = usd ? 'usd_cents' : 'inr_paise'
  const money = (n) =>
    new Intl.NumberFormat(usd ? 'en-US' : 'en-IN', {
      style: 'currency',
      currency: usd ? 'USD' : 'INR',
      minimumFractionDigits: usd ? 2 : 0,
    }).format(n / 100)
  const rows = names.map((name) => plans[name.toLowerCase() + (yearly ? '_yearly' : '')])
  $('#days').textContent = rows[0].days
  $('#savingNote').hidden = !yearly
  $('.plans').innerHTML = rows
    .map((p, i) => {
      const name = names[i]
      const discount = Math.round((1 - p[key] / (12 * plans[name.toLowerCase()][key])) * 100)
      return (
        '<article><h3>' +
        name +
        '</h3><div class="price">' +
        money(p[key]) +
        ' <small>/ ' +
        (yearly ? 'year' : 'month') +
        '</small></div>' +
        '<small>' +
        (yearly ? 'Save about ' + discount + '% yearly' : 'One-time payment') +
        '</small><ul><li>' +
        p.credits.toLocaleString('en-US') +
        ' video credits</li><li>' +
        (p.daily_limit ? p.daily_limit + ' exports per 24 hours' : 'No daily export cap') +
        '</li><li>Up to ' +
        (i ? '4K' : '1080p') +
        ' · ' +
        (i === 2 ? '60' : '30') +
        ' fps</li><li>' +
        (i ? 'Transcription & translation' : 'Transcription') +
        '</li><li>' +
        p.export_retention_hours +
        '-hour download link</li></ul><a href="' +
        editor +
        '" class="btn ' +
        (i === 1 ? 'gold' : 'border') +
        '">Explore ' +
        name +
        icon('out') +
        '</a></article>'
      )
    })
    .join('')
  const data = [plans.free, ...rows]
  const table = [
    ['Price', 'Free', ...rows.map((p) => money(p[key]))],
    ['Credits', ...data.map((p) => p.credits.toLocaleString('en-US'))],
    ['Exports / 24h', ...data.map((p) => p.daily_limit ?? 'No cap')],
    ['Max length', ...data.map((p) => p.max_video_seconds / 60 + ' min')],
    ['Resolution', '1080p', '1080p', '4K', '4K'],
    ['Max fps', '30', '30', '30', '60'],
    ['Translation', 'Check app', 'Check app', 'Included', 'Included'],
    ['Link life', ...data.map((p) => p.export_retention_hours + ' h')],
  ]
  $('tbody').innerHTML = table
    .map(
      ([k, ...values]) =>
        '<tr><th scope="row">' +
        k +
        '</th>' +
        values.map((v) => '<td>' + v + '</td>').join('') +
        '</tr>',
    )
    .join('')
}
bind('#period', (i) => {
  yearly = !!i
  prices()
})
bind('#currency', (i) => {
  usd = !!i
  prices()
})
prices()
