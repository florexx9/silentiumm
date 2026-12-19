'use strict'

const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const motionOff = matchMedia('(prefers-reduced-motion: reduce)')
const siteScale = Number(getComputedStyle(document.documentElement).getPropertyValue('--site-scale')) || 1
const icons = {
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l3.5 2"/>',
  clapper: '<path d="M3 10h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10l-1-4 18-4 1 4ZM7 5l3 3m3-4 3 3M3 14h18m-14-4-2 4m8-4-2 4m8-4-2 4"/>',
  folder: '<path d="M2 7V5a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Zm0 2h20"/>',
  sun: '<circle cx="12" cy="12" r="4.3"/><path d="M12 1v2.6M12 20.4V23M1 12h2.6m16.8 0H23M4.2 4.2 6 6m12 12 1.8 1.8M4.2 19.8 6 18M18 6l1.8-1.8"/>',
  moon: '<path d="M20.8 14.6A9.2 9.2 0 0 1 9.4 3.2a9.2 9.2 0 1 0 11.4 11.4Z"/>',
  external: '<path d="M5 19 19 5M6 5h13v13" stroke-width="2"/>',
  play: '<path d="M5 3.1a1.8 1.8 0 0 1 2.7-1.5l14 8.8a1.9 1.9 0 0 1 0 3.2l-14 8.8A1.8 1.8 0 0 1 5 21Z"/>',
  left: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  right: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  chevron: '<path d="m5 9 7 7 7-7"/>',
  gallery: '<rect x="6.8" y="5" width="10.4" height="14" rx="1.7"/><path d="M3.3 6.5 1 7.4v9.2l2.3.9m17.4-11 2.3.9v9.2l-2.3.9"/>',
  list: '<path d="M7.5 5.5H22m-14.5 6.5H22M7.5 18.5H22M2 5.5h.8M2 12h.8M2 18.5h.8"/>',
  client: '<circle cx="12" cy="7.5" r="4.2"/><path d="M4 21v-1.4a6 6 0 0 1 6-5.3h4a6 6 0 0 1 6 5.3V21"/>',
  format: '<rect x="2" y="4.5" width="20" height="15" rx="3"/><path d="M8 4.5v15M2 10h6m-6 4h6"/>',
  views: '<path d="M1.3 12S5.1 4.7 12 4.7 22.7 12 22.7 12 18.9 19.3 12 19.3 1.3 12 1.3 12Z"/><circle cx="12" cy="12" r="3.2"/>',
  likes: '<path d="M12 21S1.8 15 1.8 8.5A5.4 5.4 0 0 1 12 6.1a5.4 5.4 0 0 1 10.2 2.4C22.2 15 12 21 12 21Z"/>',
  reach: '<circle cx="9" cy="7.6" r="3.6"/><path d="M2 20.5V19c0-3.1 3.2-5 7-5s7 1.9 7 5v1.5M15.5 4c4.5.4 4.5 6.8 0 7.1M18 14.5c2.4.6 4 2.3 4 4.5v1.5"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  telegram: '<path d="M21.5 3.4 2 11.1l6.4 2.4L18 7l-7.3 8.1 7.5 5.5z" fill="currentColor" stroke-width="1.2"/>',
  mail: '<rect x="2" y="4.5" width="20" height="15" rx="3"/><path d="m3 6 9 7 9-7"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M15.5 5V4.8a2 2 0 0 0-2-2H5A2 2 0 0 0 3 5v8.5a2 2 0 0 0 2 2"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
}
const icon = name => `<svg class="icon i-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
const text = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const pad = number => String(number).padStart(2, '0')
const time = seconds => pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60)
const media = (item, ext) => {
  const key = ext === 'mp4' ? item.videoKey : item.coverKey
  if (key) return catalogue.asset(key) || (ext === 'mp4' ? '' : 'public/mark.svg')
  return 'public/media/' + encodeURIComponent(item.file) + '.' + ext
}
const groupOf = item => item.gallery || (/анимац|animation|моушн|motion/i.test(item.format) ? 'animation' :
  /shorts|reels|тикток|tiktok|вертик/i.test(item.format) ? 'vertical' : 'horizontal')
const isShort = item => groupOf(item) === 'vertical'
const ytImage = (item, name) => 'https://i.ytimg.com/vi/' + encodeURIComponent(item.youtubeId) + '/' + name + '.jpg'
function poster(item) {
  if (item.coverKey || !item.youtubeId) return media(item, 'webp')
  if (!isShort(item)) return ytImage(item, 'hqdefault')
  const frame = [1,2,3].includes(item.youtubeFrame) ? 'oar' + item.youtubeFrame : 'oardefault'
  return ytImage(item, frame)
}
function rolesFor(client) {
  const roles = client && portfolio.roles?.[client]
  return Array.isArray(roles) ? roles : []
}
function roleLine(item) {
  const roles = rolesFor(item.client)
  return roles.length ? `<em class="work-roles" title="${roles.length === 1 ? 'Моя роль' : 'Мои роли'}">${icon('clapper')}${text(roles.join(' · '))}</em>` : ''
}
const startFor = item => item.youtubeId && Number.isSafeInteger(item.start) && item.start > 0 ? item.start : 0
function partLine(item) {
  const start = startFor(item)
  return start ? `<em class="work-part">${icon('clock')}Мой фрагмент с ${time(start)}</em>` : ''
}
function meta(item) {
  return newBadge(item) + [item.client, item.format, item.year].filter(Boolean)
    .map(val => `<span>${text(val)}</span>`).join('') + roleLine(item) + partLine(item)
}
const wrap = (index, length = items.length) => ((index % length) + length) % length
const clamp = (n, low, high) => Math.min(high, Math.max(low, n))
const player = $('#player')
const video = $('video')
const contact = $('#contact-dialog')

let section = 'commercial'
let view = 'gallery'
let items = []
let page = 'home'
let homeView = 'spiral'
let reel = null
let queue = [], cursor = 0, syncPlayer = null
let clients = portfolio.clientNames
const filtersFor = () => ({client:'', format:''})
const selections = {
  commercial: filtersFor(), personal: filtersFor(),
}
const selected = () => selections[section]
const playing = () => queue[cursor]

function recoverCover(event) {
  const img = event.target
  if (!(img instanceof HTMLImageElement) || !img.src.startsWith('https://i.ytimg.com/')) return
  // Иногда YouTube отдаёт заглушку 120×90, которую браузер считает загруженной.
  if (event.type === 'load' && (img.naturalWidth !== 120 || img.naturalHeight !== 90)) return
  event.stopPropagation()
  if (img.src.endsWith('/oardefault.jpg')) img.src = img.src.replace('oardefault.jpg', 'oar3.jpg')
  else if (/\/(oar[123]|mqdefault)\.jpg$/.test(img.src)) img.src = img.src.replace(/[^/]+$/, 'hqdefault.jpg')
  else {
    img.src = 'public/mark.svg'
    img.classList.add('offline-cover')
  }
}
document.addEventListener('error', recoverCover, true)
document.addEventListener('load', recoverCover, true)

$$('[data-icon]').forEach(node => { node.outerHTML = icon(node.dataset.icon) })
function showProfile() {
$('#name').textContent = portfolio.name
$('#bio').hidden = !portfolio.bio
$('#bio').textContent = portfolio.bio || ''
$('#alias').textContent = portfolio.alias
document.title = portfolio.name + ' — видеопортфолио'
$('#telegram').href = 'https://t.me/' + encodeURIComponent(portfolio.telegram.replace(/^@/, ''))
$('#email').href = 'mailto:' + portfolio.email
for (const key of ['email', 'telegram']) $('#' + key + ' span').textContent = portfolio[key]
}
showProfile()

function themeButton() {
  const dark = document.documentElement.dataset.theme === 'dark'
  $('#theme').innerHTML = icon(dark ? 'sun' : 'moon')
  $('#theme').title = dark ? 'Включить светлую тему' : 'Включить тёмную тему'
  $('#theme').setAttribute('aria-label', $('#theme').title)
  $('meta[name="theme-color"]').content = dark ? '#101011' : '#f5f5f1'
}
$('#theme').onclick = () => {
  const root = document.documentElement
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.setItem('silentiumm-theme', root.dataset.theme) } catch {}
  themeButton()
}
themeButton()

const metrics = { views: 'Просмотры', likes: 'Лайки', reach: 'Охваты' }
function number(n, short) {
  if (n == null) return '—'
  if (short && n >= 10000) {
    const millions = n >= 1e6
    return (n / (millions ? 1e6 : 1e3)).toLocaleString('ru', { maximumFractionDigits: 1 }) + (millions ? ' млн' : ' тыс.')
  }
  return n.toLocaleString('ru')
}

function badge(item, i) {
  const labels = Object.keys(metrics).map(k => metrics[k] + ' ' + number(item[k])).join(', ')
  return `<button class="stats-btn" data-stats="${i}" title="Просмотры, лайки и охваты" aria-label="Статистика. ${labels}" aria-controls="stats-popup" aria-expanded="false">` +
    Object.keys(metrics).map(k => `<span>${icon(k)}${number(item[k], true)}</span>`).join('') + '</button>'
}
function breakdown(item) {
  const note = item.statsDate ? 'Данные на ' + item.statsDate.split('-').reverse().join('.') : ''
  return Object.entries(metrics).map(([k, label]) =>
    `<div class="metric">${icon(k)}<span>${label}</span><strong>${number(item[k])}</strong></div>`
  ).join('') + (note ? '<p class="stats-date">' + text(note) + '</p>' : '')
}

function closePopups() {
  $$('.popup').forEach(p => { p.hidden = true })
  $$('[aria-expanded=true]').forEach(btn => btn.setAttribute('aria-expanded', false))
}
function showStats(btn) {
  const wasOpen = btn.getAttribute('aria-expanded') === 'true'
  closePopups()
  if (wasOpen) return
  const panel = $('#stats-popup')
  btn.setAttribute('aria-expanded', true)
  panel.innerHTML = breakdown(items[btn.dataset.stats])
  panel.hidden = false
  const box = btn.getBoundingClientRect()
  const width = panel.offsetWidth * siteScale, height = panel.offsetHeight * siteScale
  const left = clamp(box.x + (box.width - width)/2, 8, innerWidth - width - 8)
  const top = box.top > height + 20 ? box.top - height - 10 : box.bottom + 10
  panel.style.left = left / siteScale + 'px'
  panel.style.top = clamp(top, 8, innerHeight - height - 8) / siteScale + 'px'
}

const filters = {client: ['Заказчик', 'Все заказчики'], format: ['Формат', 'Все форматы']}
const matches = (item, key) => !selected()[key] || item[key] === selected()[key]
function renderFilters() {
  $('#client-filter').hidden = section === 'personal'
  for (const [k, [title, all]] of Object.entries(filters)) {
    const btn = $('[data-filter="' + k + '"]')
    const key = selected()[k]
    const other = k === 'format' ? 'client' : 'format'
    btn.classList.toggle('applied', Boolean(key))
    btn.setAttribute('aria-label', title + (key ? ', ' + key : ''))
    btn.innerHTML = icon(k) + '<span>' + text(key || title) + '</span>' + icon('chevron')
    const options = ['', ...new Set(portfolio[section].map(item => item[k]).filter(Boolean))]
    const panel = $('#' + k + '-options')
    panel.replaceChildren()
    for (const option of options) {
      const row = document.createElement('button')
      row.textContent = option || all
      row.setAttribute('aria-pressed', String(key === option))
      row.disabled = option && !portfolio[section].some(item => item[k] === option && matches(item, other))
      row.onclick = () => {
        selected()[k] = option
        renderPortfolio(true)
        btn.focus({ preventScroll: true })
      }
      panel.append(row)
    }
    btn.onclick = () => {
      const opening = panel.hidden
      closePopups()
      if (opening) {
        btn.setAttribute('aria-expanded','true')
        panel.hidden = false
        const room = innerWidth - btn.getBoundingClientRect().left - 12
        panel.style.left = Math.min(0, room / siteScale - panel.offsetWidth) + 'px'
      }
    }
  }
}


// У каждой секции собственные позиция ленты, счётчик и управление.
let decks = []
const positions = new Map()
function makeDeck(elRoot, indexes, group, catalogue) {
  const within = selector => elRoot.querySelector(selector)
  const items = indexes.map(i => catalogue[i])
  const wrap = i => (i % items.length + items.length) % items.length
  const key = [section, selected().client, selected().format, group].join('|')
  let index = positions.get(key) || 0
  elRoot.className = 'deck' + (group === 'vertical' ? ' shorts' : '')
  elRoot.innerHTML = `<div class="stage"></div>
    <div class="details"><div class="caption" aria-live="polite"></div><div class="stats"></div></div>
    <div class="paging" ${items.length < 2 ? 'hidden' : ''}>
      <button class="round previous" aria-label="Предыдущая работа">${icon('left')}</button>
      <div class="position"><span class="current"></span><div class="scale"></div><span class="count">${pad(items.length)}</span></div>
      <button class="round next" aria-label="Следующая работа">${icon('right')}</button>
    </div>`
  const stage = within('.stage'), gallery = elRoot
  const sync = i => goTo(target + i - index)
  const tickCount = Math.min(11, items.length)
  for (let t = 0; t < tickCount; t++) {
    const n = Math.round(t * (items.length - 1) / Math.max(1, tickCount - 1))
    const b = document.createElement('button')
    b.setAttribute('aria-label', 'Перейти к работе ' + items[n].title)
    b.onclick = () => {
      let d = n - index
      if (Math.abs(d) > items.length / 2) d -= Math.sign(d) * items.length
      goTo(target + d)
    }
    within('.scale').append(b)
  }

  // Проекция ленты. Соседние обложки следуют одной траектории и меняют
  // перспективу непрерывно, в том числе при медленном перетаскивании.
  let position = index
  let target = index
  let animation = 0
  let frames = new Map()
  let drag = null
  let geometry
  let tilt = 0, tiltGoal = 0, tiltFrame = 0
  
  // Концы ленты реагируют на движение мыши. Центральный кадр остаётся неподвижным.
  function tiltRibbon(value) {
    tiltGoal = value
    if (tiltFrame || motionOff.matches) return
    const ease = () => {
      tilt += (tiltGoal - tilt) * .12
      const settled = Math.abs(tilt - tiltGoal) < .004
      if (settled) tilt = tiltGoal
      for (const [slot, frame] of frames) project(frame, slot - position)
      tiltFrame = settled ? 0 : requestAnimationFrame(ease)
    }
    tiltFrame = requestAnimationFrame(ease)
  }
  stage.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && !drag && items.length > 2) tiltRibbon((e.clientX / innerWidth - .5) * 2)
  })
  stage.addEventListener('pointerleave', () => tiltRibbon(0))
  
  function measure() {
    const w = stage.clientWidth * siteScale, h = stage.clientHeight
    const vertical = group === 'vertical'
    const gap = clamp(w * .012, 10, 28)
    // У анимаций оставляем весь кадр 16:9 на узком экране.
    const half = Math.min(h * (vertical ? 9 / 32 : 8 / 9), w * (group === 'animation' ? .47 : .39)) + gap / 2
    const wing = Math.max(.93 * h, (w / 2 - half) * (items.length <= 4 ? 2 : items.length <= 6 ? 1.34 : items.length === 7 ? 1.15 : 1))
    const air = 54
    const bend = items.length === 2 ? 0 : clamp(.57 + (air - 50) / (h * .36), .2, 1)
    const shift = Math.min(wing * .527, w * .9 - 2 * half)
    // Расстояние от центра, смещение по высоте и относительная высота кадра.
    const portrait = vertical && items.length >= 5
    geometry = { h, gap, shift, vertical, edges: [
      [half, 0, 1],
      [half + wing * (portrait ? .41 : .527), -.115 * bend, .79],
      [half + wing * (portrait ? .765 : .855), -.296 * bend, .63],
      [half + wing * 1.105, -.49 * bend, .505],
      [half + wing * 1.32, -.62 * bend, .39],
      [half + wing * 1.5, -.71 * bend, .32],
    ]}
  }
  
  function edge(step) {
    const { edges } = geometry
    const distance = Math.abs(step)
    if (distance < .5) return [step * edges[0][0] * 2, 0, 1]
    const n = Math.min(edges.length - 2, Math.floor(distance - .5))
    const a = edges[n], b = edges[n+1]
    const v = a.map((value, i) => value + (b[i] - value) * (distance - .5 - n))
    v[0] *= Math.sign(step)
    v[1] += Math.sign(step) * Math.min(distance - .5, 3) * tilt * .035
    // На широких экранах крайние обложки остаются ниже заголовка и стрелок.
    v[1] = Math.max(v[1], v[2]/2 - .545)
    return v
  }
  
  function project(frame, step) {
    const { h, gap } = geometry
    const [left, dyL, hl] = edge(step - .5)
    const [right, dyR, hr] = edge(step + .5)
    // Для пары показываем обе работы целиком, не повторяя их по краям.
    const pairOffset = items.length === 2 ? (position - .5) * geometry.shift : 0
    const x = left + gap / 2 + pairOffset, X = right - gap / 2 + pairOffset
    const y = (.5 + dyL - hl / 2) * h, Y = (.5 + dyR - hr / 2) * h
    const ratio = hl / hr
    const depth = Math.abs(step)
    // В короткой ленте крайняя обложка переходит на другую сторону без дубля.
    if (items.length % 2 && items.length > 1 && items.length < 9) {
      frame.style.opacity = clamp(items.length / 2 + .5 - depth, 0, 1)
    }
    const width = geometry.vertical ? Math.max(h * .5625, 2 * (X - x) / (hl + hr)) :
      Math.max(X - x, h * (.98 - Math.min(3, depth) * .145))
    frame.style.width = width + 'px'
    // Проективное преобразование прямоугольника по высотам его вертикальных сторон.
    frame.style.transform = `matrix3d(${(X*ratio-x)/width},${(Y*ratio-y)/width},0,${(ratio-1)/width},0,${hl},0,0,0,0,1,0,${x},${y},0,1)`
    frame.style.setProperty('--shade', Math.min(.57, depth * .135))
    frame.style.setProperty('--featured', Math.max(0, 1 - depth * 2.4))
  }
  
  function draw() {
    if (!elRoot.isConnected || !items.length || !geometry?.h) return
    const distance = items.length > 1 ? Math.min(4, Math.ceil(items.length / 2)) : 0
    const middle = Math.round(position)
    for (const [slot, frame] of frames) {
      if (Math.abs(slot - middle) > distance) {
        frame.remove()
        frames.delete(slot)
      }
    }
    const first = items.length === 2 ? 0 : middle - distance
    const last = items.length === 2 ? 1 : middle + distance
    for (let slot = first; slot <= last; slot++) {
      const item = items[wrap(slot)]
      let frame = frames.get(slot)
      if (!frame) {
        frame = document.createElement('button')
        frame.className = 'frame'
        frame.dataset.slot = slot
        frame.innerHTML = `<img src="${poster(item)}" alt="" draggable="false"><span class="play">${icon('play')}</span>` +
          (item.duration ? `<span class="duration">${time(item.duration)}</span>` : '')
        frame.onclick = () => {
          if (slot === target) openVideo(indexes[index], indexes, sync)
          else goTo(slot)
        }
        frames.set(slot, frame)
        stage.append(frame)
      }
      const current = slot === target
      const hidden = !current && Math.abs(slot - middle) > Math.floor(items.length / 2)
      if (frame.tabIndex !== (current ? 0 : -1) || !frame.hasAttribute('aria-label')) {
        frame.tabIndex = current ? 0 : -1
        frame.setAttribute('aria-label', (current ? 'Смотреть ' : 'Выбрать ') + item.title)
      }
      if (frame.getAttribute('aria-hidden') !== String(hidden)) frame.setAttribute('aria-hidden', hidden)
      project(frame, slot - position)
    }
  }
  
  function caption() {
    const item = items[index]
    if (!item) return
    const el = within('.caption')
    
    el.classList.toggle('long-title', isShort(item) || item.title.length > 22)
    el.innerHTML = `<h1>${text(item.title)}</h1><p class="meta">${meta(item)}</p>`
    const btn = within('.stats')
    btn.innerHTML = badge(item, indexes[index]) + pencil('work', item.id)
    if (!motionOff.matches) within('.details').animate([{opacity: .3, translate: '0 6px'}, {opacity: 1, translate: 'none'}], {duration: 320, easing: 'ease-out'})
    within('.current').textContent = pad(index + 1)
    const ticks = [...elRoot.querySelectorAll('.scale button')]
    const mark = Math.round(index * (ticks.length - 1) / Math.max(items.length - 1, 1))
    ticks.forEach((tick, i) => tick.setAttribute('aria-current', String(i === mark)))
  }
  
  function goTo(slot) {
    if (items.length < 2) return
    closePopups()
    cancelAnimationFrame(animation)
    const start = position
    const followFocus = stage.contains(document.activeElement) && document.activeElement.matches(':focus-visible')
    target = items.length === 2 ? wrap(slot) : slot
    index = wrap(target)
    positions.set(key, index)
    caption()
    if (view === 'gallery') measure()
    
    const t0 = performance.now()
    const duration = motionOff.matches || player.open ? 0 : 510 + Math.min(Math.abs(target - start), 4) * 55
    const step = now => {
      const t = duration ? clamp((now - t0) / duration, 0, 1) : 1
      position = start + (target - start) * (1 - (1 - t) ** 4)
      draw()
      if (t < 1) animation = requestAnimationFrame(step)
      else if (followFocus && !player.open) frames.get(target)?.focus({ preventScroll: true })
    }
    step(t0)
  }
  
  // После быстрого свайпа мобильный браузер иногда пропускает следующий click.
  // Отличаем короткое касание обложки от перемещения и жеста масштабирования.
  let tap = null
  stage.addEventListener('touchstart', e => {
    const frame = e.target.closest('.frame')
    tap = e.touches.length === 1 && frame ? { frame, start: e.timeStamp } : null
  }, { passive: true })
  stage.addEventListener('touchend', e => {
    if (tap && !e.touches.length && e.cancelable && e.timeStamp - tap.start < 550) {
      e.preventDefault()
      tap.frame.click()
    }
    tap = null
  }, { passive: false })
  stage.addEventListener('touchcancel', () => { tap = null })
  gallery.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('.stats-btn, .paging')) return
    drag = { id: e.pointerId, x: e.clientX, start: position, moved: false }
  })
  gallery.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return
    const dx = drag.x - e.clientX
    if (!drag.moved && Math.abs(dx) < 6) return
    tap = null
    if (items.length < 2) return
    if (!drag.moved) {
      closePopups()
      drag.moved = true
      cancelAnimationFrame(animation)
      gallery.setPointerCapture(e.pointerId)
      gallery.classList.add('dragging')
    }
    const move = dx / clamp(geometry.h * 1.15, 185, 460)
    position = items.length === 2 ? clamp(drag.start + move, 0, 1) : drag.start + move
    draw()
  })
  function stopDrag(e) {
    if (!drag || drag.id !== e.pointerId) return
    if (drag.moved) {
      const delta = position - drag.start
      const skip = Math.abs(delta) > .16 && Math.abs(delta) < .5
      goTo(skip ? Math.round(drag.start) + Math.sign(delta) : Math.round(position))
      gallery.classList.remove('dragging')
    }
    drag = null
  }
  gallery.addEventListener('pointerup', stopDrag)
  gallery.addEventListener('pointercancel', stopDrag)
  within('.previous').onclick = () => goTo(target - 1)
  within('.next').onclick = () => goTo(target + 1)
  const resize = new ResizeObserver(() => { measure(); draw() })
  resize.observe(stage)
  caption()
  measure()
  draw()
  return {
    el: elRoot,
    move: step => goTo(target + step),
    play: () => openVideo(indexes[index], indexes, sync),
    destroy() { resize.disconnect(); cancelAnimationFrame(animation); cancelAnimationFrame(tiltFrame) },
  }
}


const groups = [
  ['vertical', 'Вертикальные видео'],
  ['horizontal', 'Горизонтальные видео'],
  ['animation', 'Анимации'],
]
function byGallery(videos) {
  return groups.flatMap(([group]) => mix(videos.filter(item => groupOf(item) === group)))
}
function listRows(indexes) {
  return indexes.map((i, order) => {
    const item = items[i]
    return `<article class="row${isShort(item) ? ' short-row' : ''}">
      <button class="row-open" data-play="${i}" aria-label="Смотреть ${text(item.title)}">
        <span class="row-number">${pad(order+1)}</span>
        <img src="${poster(item)}" alt="" loading="lazy">
        <span><strong>${text(item.title)}</strong><span class="meta">${meta(item)}</span></span>
      </button>
      ${badge(item, i)}
      ${pencil('work', item.id)}
      <button class="round" data-play="${i}" aria-label="Воспроизвести ${text(item.title)}">${icon('play')}</button>
    </article>`
  }).join('')
}

function destroyDecks() {
  decks.forEach(deck => deck.destroy())
  decks = []
}

function renderPortfolio(showResults = false, focusGroup = '') {
  closePopups()
  destroyDecks()
  window.scrollTo(0, 0)
  const filtered = portfolio[section].filter(item => matches(item, 'client') && matches(item, 'format'))
  items = byGallery(filtered)
  renderFilters()
  $$('[data-view]').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.view === view))
  $$('[data-section]').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.section === section))
  $('#clients').hidden = section !== 'commercial' || !clients.length
  $('#empty').hidden = !!items.length
  $('#reset').hidden = !selected().client && !selected().format
  $('.filters').hidden = !portfolio[section].length
  $('.views').hidden = !portfolio[section].length
  const root = $('#collections')
  root.replaceChildren()
  if (items.length) for (const [group, title] of groups) {
    const indexes = items.flatMap((item,i) => groupOf(item) === group ? [i] : [])
    const container = document.createElement('section')
    container.dataset.group = group
    if (group === 'animation') container.id = 'animations'
    container.setAttribute('aria-label',title)
    container.className = 'collection' + (indexes.length ? '' : ' unused')
    container.innerHTML = `<h2>${title}<sup>${pad(indexes.length)}</sup></h2>`
    root.append(container)
    if (!indexes.length) {
      container.insertAdjacentHTML('beforeend','<p>Пока нет работ</p>')
    } else if (view === 'gallery') {
      const area = document.createElement('div')
      container.append(area)
      decks.push(makeDeck(area, indexes, group, items))
    } else {
      container.insertAdjacentHTML('beforeend',`<div class="rows">${listRows(indexes)}</div>`)
    }
  }
  if (!$('#clients').hidden) {
    clientFolders.render($('#folders'), portfolio.commercial, name => {
      navigate('#client/' + encodeURIComponent(name))
    })
  }
  if (showResults) {
    const available = $$('#collections .collection:not(.unused)')
    const target = available.find(el => el.dataset.group === focusGroup) || available[0]
    target?.scrollIntoView({block:'start'})
  }
}

const publication = item => item.publishedAt || String(item.year || '')
const byPublication = (a, b) => publication(b).localeCompare(publication(a))
const autoLatest = () => new Set([...portfolio.commercial, ...portfolio.personal]
  .filter(item => item.publishedAt && item.fresh == null).sort(byPublication).slice(0, 3))
let latest = autoLatest()

// Начинаем с новинок. Если две подряд от одного заказчика,
// между ними ставим самую свежую работу другого.
function mix(videos) {
  if (portfolio.manualOrder) return [...videos]
  const pending = [...videos].sort(byPublication)
  const result = []
  while (pending.length && (result.length < 2 || latest.has(pending[0]))) {
    const next = result.length ? pending.findIndex(item => item.client !== result.at(-1).client) : 0
    result.push(...pending.splice(Math.max(0, next), 1))
  }
  const pools = new Map()
  for (const item of pending) {
    if (!pools.has(item.client)) pools.set(item.client, [])
    pools.get(item.client).push(item)
  }
  // Распределяем большие серии по ленте, сохраняя порядок работ каждого заказчика.
  const ranked = []
  for (const list of pools.values()) list.forEach((item, index) => {
    ranked.push({item, position: (index + 1) / (list.length + 1)})
  })
  ranked.sort((a,b) => a.position - b.position || byPublication(a.item, b.item))
  return result.concat(ranked.map(entry => entry.item))
}
let allVideos = mix([...portfolio.commercial, ...portfolio.personal])
function newBadge(item) {
  if (!(item.fresh ?? latest.has(item))) return ''
  if (!item.publishedAt) return '<span class="new-badge">Новое</span>'
  const date = text(item.publishedAt.split('-').reverse().join('.'))
  return `<time class="new-badge" datetime="${text(item.publishedAt)}" title="Опубликовано ${text(date)}">Новое</time>`
}
let homeIndex = 0
function reelCaption(i) {
  homeIndex = i
  const item = items[i]
  if (!item) return
  const client = item.client || (portfolio.personal.includes(item) ? 'Личное' : '')
  const tag = partLine(item) || roleLine(item) || `<span>${text(client ? item.format : item.year)}</span>`
  $('.reel-caption').innerHTML = `<div class="reel-tag">${newBadge(item)}<b>${text(client || item.format)}</b>${tag}</div>
    <div class="reel-title">${text(item.title)}${pencil('work', item.id)}</div>`
  $('.reel-count').innerHTML = `${pad(i + 1)} <span>/ &nbsp;${pad(items.length)}</span>`
}

function renderHome() {
  items = allVideos
  $('#home-list').hidden = homeView !== 'list'
  $('#reel').hidden = homeView === 'list'
  $('#home').classList.toggle('listing',homeView === 'list')
  $$('[data-home]').forEach(btn => btn.setAttribute('aria-pressed',btn.dataset.home === homeView))
  if (reel) { reel.destroy(); reel = null }
  $('#home-list').innerHTML = homeView === 'list' ? listRows(items.map((_,i)=>i)) : ''
  if (!items.length) {
    $('#home-list').hidden = false
    $('#home-list').textContent = 'Работ пока нет'
    $('#reel').hidden = true
    return
  }
  if (homeView === 'spiral') {
    reelCaption(homeIndex)
    reel = createSpiral($('#spiral'), items, homeIndex, reelCaption, i => {
      openVideo(i, null, next => reel?.select(next))
    })
  }
}

let returnScroll = 0
const home = $('#home'), work = $('#portfolio'), detail = $('#case')
history.scrollRestoration = 'manual'
function route() {
  if (location.hash === '#admin') {
    history.replaceState(null,'',location.pathname+'#portfolio')
    window.openStudio?.()
  }
  closePopups()
  if (player.open) player.close()
  if (contact.open) contact.close()
  const previous = page
  const fragment = location.hash.slice(1)
  let name = !fragment && new URLSearchParams(location.search).get('client')
  if (fragment.startsWith('client/')) {
    try { name = decodeURIComponent(fragment.slice(7)) } catch { name = '' }
  }
  const animations = fragment === 'animations'
  page = clients.includes(name) ? 'case' : (fragment === 'portfolio' || animations) ? 'portfolio' : 'home'
  if (previous === 'portfolio') returnScroll = scrollY
  if (reel) { reel.destroy(); reel = null }
  destroyDecks()
  $('#site').dataset.page = page
  home.hidden = $('#home-tabs').hidden = page !== 'home'
  work.hidden = $('#work-tabs').hidden = $('footer').hidden = page !== 'portfolio'
  detail.hidden = page !== 'case'
  $('#empty').hidden = true
  detail.replaceChildren()
  window.scrollTo(0,0)
  if (page === 'home') renderHome()
  if (page === 'portfolio') {
    work.classList.toggle('direct-animations', animations)
    if (animations) {
      section = 'commercial'
      selections.commercial = filtersFor()
    }
    renderPortfolio()
    if (previous === 'case') window.scrollTo(0,returnScroll)
    else if (animations) $('#animations')?.scrollIntoView({block:'start'})
  }
  if (page === 'case') {
    items = byGallery(portfolio.commercial.filter(item => item.client === name))
    section = 'commercial'
    clientFolders.detail(detail,name,items,()=> {
      if (history.state?.folder) history.back()
      else navigate('#portfolio')
    })
  }
  if (!motionOff.matches && page === 'portfolio' && previous !== 'case') {
    work.animate([{opacity:0,translate:'0 40px'},{opacity:1,translate:'0 0'}],{duration:540,easing:'cubic-bezier(.16,.76,.26,1)'})
  }
}
function navigate(hash) {
  history.pushState({folder:hash.startsWith('#client/')},'', location.pathname + hash)
  route()
}
window.addEventListener('popstate',route)
$$('a[href^="#"]').forEach(link => link.onclick = e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return
  e.preventDefault()
  navigate(link.hash)
})
$$('[data-home]').forEach(b=>b.onclick=()=>{
  if (homeView === b.dataset.home) return
  closePopups()
  homeView=b.dataset.home
  renderHome()
})
$$('[data-section]').forEach(b=>b.onclick=()=>{
  if (section !== b.dataset.section) { section=b.dataset.section; renderPortfolio() }
})
$$('[data-view]').forEach(b=>b.onclick=()=>{
  if (view === b.dataset.view) return
  const active = $$('#collections .collection').find(el => {
    const rect = el.getBoundingClientRect()
    return rect.top <= innerHeight / 2 && rect.bottom > innerHeight / 2
  })
  view = b.dataset.view
  renderPortfolio(true, active?.dataset.group)
})
$$('[data-direction]').forEach(b=>b.onclick=()=>reel?.move(Number(b.dataset.direction)))
$('#reset').onclick = () => { selections[section]=filtersFor(); renderPortfolio() }
window.addEventListener('resize',closePopups)
window.addEventListener('scroll',closePopups,{passive:true})
$('#home-list').addEventListener('scroll',closePopups,{passive:true})
function visibleDeck() {
  return decks.find(deck => {
    const r = deck.el.getBoundingClientRect()
    return r.top < innerHeight*.63 && r.bottom > innerHeight*.36
  })
}
let lastWheel = 0
document.addEventListener('wheel', e=>{
  if (e.ctrlKey || $('dialog[open]') || $('.popup:not([hidden])')) return
  const step = Math.abs(e.deltaX)>Math.abs(e.deltaY) ? e.deltaX : e.deltaY
  if (reel) { e.preventDefault(); reel.wheel(step * (e.deltaMode ? 30 : 1)) }
  else if (page === 'portfolio' && (e.shiftKey || Math.abs(e.deltaX)>Math.abs(e.deltaY))) {
    const deck = visibleDeck()
    if (!deck) return
    e.preventDefault()
    if (performance.now() - lastWheel > 260) { deck.move(Math.sign(step)); lastWheel=performance.now() }
  }
}, { passive:false })

function stopPlayback() {
  $('#youtube-screen').replaceChildren()
  if (video.hasAttribute('src')) {
    video.pause()
    video.removeAttribute('src')
    video.removeAttribute('poster')
    video.load()
  }
}

function playYouTube(item) {
  const id = encodeURIComponent(item.youtubeId)
  const start = startFor(item)
  const link = $('#youtube-link')
  link.querySelector('span').textContent = start ? 'Мой фрагмент на YouTube' : 'Смотреть на YouTube'
  link.href = 'https://www.youtube.com/' + (isShort(item) ? 'shorts/' : 'watch?v=') + id
  if (start) link.href += (isShort(item) ? '?' : '&') + 't=' + start + 's'
  const screen = $('#youtube-screen')
  screen.classList.toggle('portrait', isShort(item))
  // При открытии HTML с диска браузер не отправляет HTTP Referer для плеера.
  if (location.protocol === 'file:') {
    const external = link.cloneNode(false)
    external.removeAttribute('id')
    external.setAttribute('aria-label', link.textContent)
    external.innerHTML = `<img src="${poster(item)}" alt=""><span class="play">${icon('play')}</span>`
    screen.append(external)
    return
  }
  const frame = document.createElement('iframe')
  frame.title = item.title + ' — YouTube'
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; web-share; fullscreen'
  frame.allowFullscreen = true
  frame.referrerPolicy = 'strict-origin-when-cross-origin'
  frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0' +
    (start ? '&start=' + start : '')
  screen.append(frame)
}

function playActive() {
  const item = playing()
  stopPlayback()
  $('#player-title').textContent = item.title
  $('#player .meta').innerHTML = meta(item)
  $('#player-stats').innerHTML = breakdown(item)
  $('#player-prev').hidden = $('#player-next').hidden = queue.length < 2
  $('#video-error').hidden = true
  video.hidden = Boolean(item.youtubeId)
  $('#youtube-screen').hidden = $('#youtube-link').hidden = !item.youtubeId
  player.style.setProperty('--ambient', 'url("' + poster(item) + '")')
  if (item.youtubeId) return playYouTube(item)
  video.poster = poster(item)
  video.src = media(item, 'mp4')
  video.play().catch(() => { /* При запрете автозапуска остаётся нативная кнопка воспроизведения. */ })
}
video.onloadedmetadata = () => {
  if (video.videoHeight) video.style.setProperty('--ratio', video.videoWidth / video.videoHeight)
}
function openVideo(index, indexes, sync) {
  closePopups()
  queue = indexes ? indexes.map(i => items[i]) : items
  cursor = indexes ? indexes.indexOf(index) : index
  syncPlayer = sync
  player.showModal()
  playActive()
}
function stepVideo(delta) {
  if (queue.length < 2) return
  cursor = wrap(cursor + delta, queue.length)
  syncPlayer?.(cursor)
  playActive()
}
$('#player-prev').onclick = () => stepVideo(-1)
$('#player-next').onclick = () => stepVideo(1)
video.onerror = () => { if (video.hasAttribute('src')) $('#video-error').hidden = false }
player.addEventListener('close', stopPlayback)
$('#contacts').onclick = () => { closePopups(); contact.showModal() }
$$('dialog').forEach(dialog => {
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close() })
})
$$('[data-copy]').forEach(button => {
  button.onclick = async () => {
    const value = portfolio[button.dataset.copy]
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      const field = document.createElement('textarea')
      field.value = value
      contact.append(field)
      field.select()
      const copied = document.execCommand('copy')
      field.remove()
      if (!copied) { $('.copy-status').textContent = 'Скопируйте контакт вручную'; return }
    }
    button.innerHTML = icon('check')
    $('.copy-status').textContent = 'Скопировано'
    setTimeout(() => { button.innerHTML = icon('copy'); $('.copy-status').textContent = '' }, 1700)
  }
})
document.addEventListener('click', e => {
  const stats = e.target.closest('[data-stats]')
  const play = e.target.closest('[data-play]')
  if (stats) showStats(stats)
  else if (play) {
    const group = play.closest('[data-group]')?.dataset.group
    const indexes = group && items.flatMap((item,i) => groupOf(item)===group ? [i] : [])
    openVideo(Number(play.dataset.play), indexes)
  }
  else if (!e.target.closest('.filter, .popup')) closePopups()
})
document.addEventListener('keydown', e => {
  if (contact.open || $('#studio')?.open || e.ctrlKey || e.metaKey || e.altKey || document.fullscreenElement) return
  if (e.key === 'Escape' && !player.open) {
    const trigger = $('[aria-expanded=true]')
    if (trigger) { trigger.focus({ preventScroll:true }); closePopups() }
    else if (page === 'case') { if (history.state?.folder) history.back(); else navigate('#portfolio') }
    else if (page === 'portfolio') navigate('#home')
    return
  }
  if (e.target === video || $('.popup:not([hidden])')) return
  const direction = {ArrowLeft:-1, ArrowRight:1, ...(reel && {ArrowUp:-1,ArrowDown:1})}[e.key]
  const control = reel || visibleDeck()
  if (direction && (player.open || control)) {
    e.preventDefault()
    if (player.open) stepVideo(direction)
    else control.move(direction)
  } else if (e.code === 'Space' && !e.target.closest('button,a') && (control || player.open)) {
    e.preventDefault()
    if (!player.open) control.play()
    else if (playing().youtubeId) $('#youtube-screen').firstElementChild?.focus()
    else if (video.paused) video.play().catch(() => {})
    else video.pause()
  }
})
function pencil(type,key) {
  return catalogue.owner && window.studioEditing ? window.studioPencil(type,key) : ''
}
function redrawPortfolio() {
  const y=scrollY
  const active=items[homeIndex]?.id
  clients = portfolio.clientNames
  latest=autoLatest()
  allVideos=mix([...portfolio.commercial,...portfolio.personal])
  homeIndex=Math.max(0,allVideos.findIndex(w=>w.id===active))
  positions.clear()
  for (const s of ['commercial','personal']) {
    for (const k of Object.keys(selections[s])) {
      if (!portfolio[s].some(w=>w[k]===selections[s][k])) selections[s][k]=''
    }
  }
  showProfile()
  route()
  window.scrollTo(0,y)
}
route()
