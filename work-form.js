;(() => {
  'use strict'

  const views = ['views', 'likes', 'reach']
  const byFormat = format => /анимац|animation|моушн|motion/i.test(format) ? 'animation' :
    /shorts|reels|тикток|tiktok|вертик/i.test(format) ? 'vertical' : 'horizontal'

  function seconds(input) {
    const raw = input.trim()
    if (!raw) return 0
    if (/^\d+(?::[0-5]?\d){1,2}$/.test(raw)) {
      return raw.split(':').reduce((n, part) => n * 60 + Number(part), 0)
    }
    const parts = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i)
    return parts ? 3600 * Number(parts[1] || 0) + 60 * Number(parts[2] || 0) + Number(parts[3] || 0) : NaN
  }
  const clock = n => !n ? '' : Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')

  function youtube(input) {
    const raw = input.trim()
    const valid = /^[\w-]{11}$/
    if (valid.test(raw)) return { id: raw, start: 0 }
    try {
      const url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw)
      if (url.username || url.password || url.port) return
      const host = url.hostname.replace(/^www\./, '')
      const path = url.pathname.replace(/\/$/, '')
      let id = ''
      if (host === 'youtu.be') id = path.slice(1)
      if (['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host)) {
        id = path === '/watch' ? url.searchParams.get('v') || '' :
          path.match(/^\/(?:shorts|embed|live)\/([\w-]+)$/)?.[1] || ''
      }
      if (!valid.test(id)) return
      const t = url.searchParams.get('t') || url.searchParams.get('start') || new URLSearchParams(url.hash.slice(1)).get('t')
      return { id, start: seconds(t || ''), short: path.startsWith('/shorts/') }
    } catch { return }
  }

  // Сохраняем весь кадр даже у широкоформатной работы.
  function poster(source, portrait) {
    const canvas = document.createElement('canvas')
    canvas.width = portrait ? 720 : 1280
    canvas.height = portrait ? 1280 : 720
    const ctx = canvas.getContext('2d')
    const w = source.videoWidth || source.naturalWidth
    const h = source.videoHeight || source.naturalHeight
    if (!ctx || !w || !h) throw Error('Кадр пока недоступен. Выбери другой кадр или загрузи картинку.')
    const k = Math.min(canvas.width / w, canvas.height / h)
    ctx.fillStyle = '#101011'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(source, (canvas.width - w * k) / 2, (canvas.height - h * k) / 2, w * k, h * k)
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (blob?.type !== 'image/webp') reject(Error('Браузер не смог создать обложку WebP. Попробуй Chrome или Edge.'))
        else if (blob.size > 6 * 1024 ** 2) reject(Error('Обложка больше 6 МБ. Выбери другое изображение.'))
        else resolve(blob)
      }, 'image/webp', .9)
    })
  }

  const template = document.createElement('template')
  template.innerHTML = `<form class="wf-form" autocomplete="off" novalidate>
    <fieldset class="wf-fields">
      <legend class="wf-sr">Данные работы</legend>
      <div class="wf-switch" role="group" aria-label="Источник видео">
        <label><input class="wf-sr" type="radio" name="source" value="youtube"><span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M22.4 6.8c-.2-1.2-1.2-2-2.4-2.2a66 66 0 0 0-16 0c-1.2.2-2.2 1-2.4 2.2a31 31 0 0 0 0 10.4c.2 1.2 1.2 2 2.4 2.2a66 66 0 0 0 16 0c1.2-.2 2.2-1 2.4-2.2a31 31 0 0 0 0-10.4ZM10 8v8l6-4Z"/></svg>
          YouTube</span></label>
        <label><input class="wf-sr" type="radio" name="source" value="mp4"><span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/></svg>
          Файл MP4</span></label>
      </div>
      <div class="wf-link">
        <label>Ссылка на YouTube или ID<input name="youtubeId" placeholder="youtube.com/watch?v=…" spellcheck="false" autocapitalize="off" inputmode="url" required></label>
        <p class="wf-help wf-link-note" aria-live="polite"></p>
      </div>
      <div class="wf-movie" hidden>
        <label class="wf-upload"><input type="file" name="video" accept="video/mp4,.mp4" class="wf-sr">
          <strong>Выбрать MP4</strong>
          <span class="wf-filename">До 1 ГБ</span>
        </label>
        <video playsinline controls muted preload="metadata" hidden></video>
        <p class="wf-help wf-video-note" aria-live="polite"></p>
      </div>
      <div class="wf-art">
        <div class="wf-thumb">
          <img alt="Обложка работы" referrerpolicy="no-referrer" hidden>
          <svg width="25" height="25" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" fill="none" aria-hidden="true">
            <rect x="2.5" y="3" width="19" height="18" rx="3"/><circle cx="8" cy="8.5" r="2"/><path d="m3 18 5-4 3 2 5-6 5 6"/>
          </svg>
        </div>
        <div class="wf-cover-buttons">
          <label class="wf-btn"><input type="file" name="cover" accept="image/jpeg,image/png,image/webp" class="wf-sr">Своя обложка</label>
          <button type="button" class="wf-btn wf-frame" hidden>Взять кадр</button>
          <button type="button" class="wf-reset" hidden>Вернуть обложку</button>
          <small class="wf-help wf-art-note" aria-live="polite"></small>
        </div>
      </div>
      <label>Название работы<input name="title" placeholder="Как называется видео?" required maxlength="250"></label>
      <div class="wf-pair">
        <label>Раздел<select name="section">
          <option value="commercial">Для заказчиков</option>
          <option value="personal">Личное творчество</option>
        </select></label>
        <label>Заказчик<select name="client"><option value="">Без папки</option></select></label>
      </div>
      <div class="wf-pair">
        <label>Галерея<select name="gallery">
          <option value="vertical">Вертикальные видео</option>
          <option value="horizontal">Горизонтальные видео</option>
          <option value="animation">Анимации</option>
        </select></label>
        <label>Формат<input name="format" list="wf-formats" required maxlength="80"></label>
        <datalist id="wf-formats">
          <option>YouTube Shorts</option><option>Полноформатный</option><option>Анимация</option>
          <option>Reels</option><option>Реклама</option><option>Клип</option>
        </datalist>
      </div>
      <div class="wf-pair">
        <label>Начало фрагмента<input name="start" type="text" placeholder="0:00" aria-describedby="wf-time-help"></label>
        <label>Длительность, сек.<input name="duration" type="number" step="1" min="1" inputmode="numeric" placeholder="Необязательно"></label>
        <p class="wf-help" id="wf-time-help">Укажи минуту и секунду, если монтировал только часть выпуска.</p>
      </div>
      <div class="wf-pair wf-dates">
        <label>Дата публикации<input name="publishedAt" type="date" min="1000-01-01" max="9999-12-31"></label>
        <label>Год<input name="year" type="number" required min="1000" max="9999" step="1" inputmode="numeric"></label>
      </div>
      <details class="wf-metrics">
        <summary>Статистика</summary>
        <div class="wf-counts">
          <label>Просмотры<input name="views" type="number" inputmode="numeric" min="0" step="1" placeholder="—"></label>
          <label>Лайки<input name="likes" type="number" inputmode="numeric" min="0" step="1" placeholder="—"></label>
          <label>Охваты<input name="reach" type="number" inputmode="numeric" min="0" step="1" placeholder="—"></label>
        </div>
        <label>Дата замера<input name="statsDate" type="date" min="1000-01-01" max="9999-12-31"></label>
        <p class="wf-help">Неизвестные показатели оставь пустыми.</p>
      </details>
      <label>Метка «Новое»<select name="fresh">
        <option value="auto">По дате публикации</option>
        <option value="yes">Всегда показывать</option>
        <option value="no">Не показывать</option>
      </select></label>
      <label class="wf-hide"><input name="hidden" type="checkbox">Скрыть работу от посетителей</label>
      <button type="button" class="wf-delete" hidden>Удалить работу</button>
    </fieldset>
    <div class="wf-bottom">
      <p class="wf-error" role="alert"></p>
      <div class="wf-actions">
        <button type="button" class="wf-btn wf-cancel">Отмена</button>
        <button type="submit" class="wf-btn wf-save">Сохранить</button>
      </div>
    </div>
  </form>`

  window.mountWorkForm = (host, {item, section, clients, assetUrl, onSave, onDelete, onCancel, onDirty}) => {
    host.replaceChildren(template.content.cloneNode(true))
    const form = host.querySelector('.wf-form')
    const find = sel => form.querySelector(sel)
    const f = form.elements
    const data = item || {}
    const existingMP4 = !!(data.file || data.videoKey)
    const isYT = () => f.source.value === 'youtube'
    const video = find('video'), thumb = find('.wf-thumb img'), error = find('.wf-error')
    const frame = find('.wf-frame'), remove = find('.wf-delete'), reset = find('.wf-reset')
    const save = find('.wf-save'), cancel = find('.wf-cancel')
    const note = find('.wf-link-note'), videoNote = find('.wf-video-note')
    const maxMB = window.catalogue?.mode === 'cloud' ? window.portfolioCloud.maxMB : 1024
    find('.wf-filename').textContent = maxMB === 1024 ? 'До 1 ГБ' : 'До ' + maxMB + ' МБ'
    const uploads = {youtube: null, mp4: null}
    const durations = {youtube: '', mp4: ''}
    let active = existingMP4 ? 'mp4' : 'youtube'
    let movie, movieUrl, ignoreCover = false, autoTitle = '', manualFormat = !!item, manualGallery = !!item
    let fetching, timer, pendingArt = false, disposed = false, saving = false

    f.source.value = active
    f.section.value = section || 'commercial'
    for (const name of new Set([...clients, data.client].filter(Boolean))) f.client.add(new Option(name, name))
    f.client.value = data.client || ''
    f.youtubeId.value = data.youtubeId ? 'https://youtu.be/' + data.youtubeId + (data.start ? '?t=' + data.start : '') : ''
    f.start.value = clock(data.start)
    f.format.value = data.format || 'Полноформатный'
    f.gallery.value = data.gallery || byFormat(f.format.value)
    f.year.value = data.year || new Date().getFullYear()
    f.fresh.value = data.fresh == null ? 'auto' : data.fresh ? 'yes' : 'no'
    f.hidden.checked = !!data.hidden
    for (const key of ['title', 'duration', 'publishedAt', 'statsDate', ...views]) f[key].value = data[key] ?? ''
    remove.hidden = !item || !onDelete

    function dirty() {
      error.textContent = ''
      onDirty?.()
    }
    form.addEventListener('input', dirty)
    function previewItem() {
      const next = {...data, gallery: f.gallery.value}
      if (isYT()) {
        next.youtubeId = youtube(f.youtubeId.value)?.id
        if (next.youtubeId !== data.youtubeId) delete next.youtubeFrame
        delete next.file
        delete next.videoKey
        if (ignoreCover || next.youtubeId !== data.youtubeId) delete next.coverKey
      } else {
        delete next.youtubeId
        delete next.youtubeFrame
        if (!existingMP4 || movie) {
          delete next.file
          delete next.videoKey
          delete next.coverKey
        }
      }
      delete next.start
      return next
    }
    function showArtwork() {
      const next = previewItem(), selected = uploads[active]
      const url = selected?.url || ((next.youtubeId || next.file || next.videoKey) && assetUrl(next, 'webp'))
      thumb.parentNode.classList.toggle('wf-portrait', f.gallery.value === 'vertical')
      if (url) {
        thumb.hidden = false
        if (thumb.getAttribute('src') !== url) thumb.src = url
      } else {
        thumb.removeAttribute('src')
        thumb.hidden = true
      }
      reset.hidden = !selected && !(isYT() && next.coverKey)
      reset.textContent = isYT() && !selected ? 'Взять с YouTube' : 'Вернуть обложку'
      find('.wf-art-note').textContent = selected ? 'Обложка выбрана' :
        !url && !isYT() ? 'Можно взять кадр из видео' : !url ? 'JPG, PNG или WebP' : ''
    }
    thumb.onerror = () => {
      thumb.hidden = true
      find('.wf-art-note').textContent = 'Превью недоступно'
    }
    function clearImage(source) {
      if (uploads[source]) URL.revokeObjectURL(uploads[source].url)
      uploads[source] = null
    }
    function chooseDefaults(gallery) {
      if (!manualGallery) f.gallery.value = gallery
      if (!manualFormat) f.format.value = {vertical:'YouTube Shorts', horizontal:'Полноформатный', animation:'Анимация'}[f.gallery.value]
    }
    function setFormat() {
      manualFormat = !!f.format.value
      if (manualFormat && !manualGallery) f.gallery.value = byFormat(f.format.value)
      showArtwork()
    }
    f.format.oninput = setFormat
    f.gallery.onchange = () => {
      manualGallery = true
      chooseDefaults(f.gallery.value)
      showArtwork()
    }
    f.publishedAt.onchange = () => {
      if (f.publishedAt.value) f.year.value = f.publishedAt.value.split('-')[0]
    }
    function showClient() {
      f.client.parentElement.hidden = f.client.disabled = f.section.value === 'personal'
    }
    f.section.onchange = showClient

    // В запрос на YouTube попадает только проверенный идентификатор ролика.
    function stopLookup() {
      clearTimeout(timer)
      fetching?.abort()
      note.textContent = ''
    }
    function fetchTitle(id) {
      if (f.title.value.trim()) return
      const request = new AbortController()
      fetching = request
      note.textContent = 'Получаю название…'
      timer = setTimeout(async () => {
        const timeout = setTimeout(() => request.abort(), 5000)
        const url = 'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id)
        try {
          const response = await fetch(url, {signal: request.signal, credentials:'omit', referrerPolicy:'no-referrer'})
          if (!response.ok) return
          const {title} = await response.json()
          if (!disposed && !request.signal.aborted && !f.title.value && typeof title === 'string') {
            f.title.value = autoTitle = title.slice(0, 250)
          }
        } catch { /* Название можно указать вручную. */ }
        finally {
          clearTimeout(timeout)
          if (!disposed && fetching === request && isYT()) note.textContent = f.title.value ? '' : 'Введи название вручную.'
        }
      }, 350)
    }
    f.youtubeId.oninput = () => {
      stopLookup()
      const link = youtube(f.youtubeId.value)
      if (f.title.value === autoTitle) f.title.value = ''
      if (link) {
        f.start.value = clock(link.start)
        if (link.short !== undefined) chooseDefaults(link.short ? 'vertical' : 'horizontal')
        fetchTitle(link.id)
      }
      showArtwork()
    }
    f.title.oninput = () => { autoTitle = ''; stopLookup() }
    function showSource() {
      const yt = isYT()
      if (active !== f.source.value) {
        stopLookup()
        durations[active] = f.duration.value
        active = f.source.value
        f.duration.value = durations[active]
      }
      find('.wf-link').hidden = f.youtubeId.disabled = !yt
      find('.wf-movie').hidden = frame.hidden = yt
      f.start.parentNode.hidden = f.start.disabled = find('#wf-time-help').hidden = !yt
      f.duration.required = !yt
      f.duration.readOnly = !yt && !!movie
      if (yt) video.pause()
      if (!yt && existingMP4 && !video.src) {
        video.crossOrigin = 'anonymous'
        video.src = assetUrl(data, 'mp4')
        video.hidden = false
      }
      if (!yt && video.src) find('.wf-upload strong').textContent = 'Заменить MP4'
      frame.disabled = video.readyState < 2 || video.seeking
      showArtwork()
    }
    for (const radio of f.source) radio.onchange = showSource

    function lock(value) {
      save.disabled = cancel.disabled = find('.wf-fields').disabled = value
      form.setAttribute('aria-busy', String(value))
    }
    async function chooseImage(source) {
      if (pendingArt || saving || disposed) return
      pendingArt = true
      lock(true)
      const path = f.source.value
      const fileUrl = source instanceof File ? URL.createObjectURL(source) : null
      try {
        if (fileUrl) {
          if (!/^image\/(?:jpeg|png|webp)$/.test(source.type)) throw Error('Выбери картинку JPG, PNG или WebP.')
          const image = new Image()
          image.src = fileUrl
          await image.decode()
          source = image
        }
        const blob = await poster(source, f.gallery.value === 'vertical')
        if (disposed) return
        clearImage(path)
        uploads[path] = {blob, url: URL.createObjectURL(blob)}
        dirty()
        showArtwork()
      } catch (e) {
        error.textContent = e instanceof DOMException ? 'Не удалось создать обложку. Попробуй другое изображение.' : e.message
      } finally {
        if (fileUrl) URL.revokeObjectURL(fileUrl)
        pendingArt = false
        lock(false)
      }
    }
    f.cover.onchange = () => {
      const file = f.cover.files[0]
      f.cover.value = ''
      if (file) chooseImage(file)
    }
    reset.onclick = () => {
      if (uploads[active]) clearImage(active)
      else ignoreCover = true
      dirty()
      showArtwork()
    }
    f.video.onchange = () => {
      const file = f.video.files[0]
      f.video.value = ''
      if (!file) return
      if (!/\.mp4$/i.test(file.name) || !file.size) { error.textContent = 'Выбери непустой файл MP4.'; return }
      if (file.size > maxMB * 1024 ** 2) { error.textContent = 'Файл больше ' + maxMB + ' МБ. Сожми видео или добавь ссылку YouTube.'; return }
      if (movieUrl) URL.revokeObjectURL(movieUrl)
      movie = file
      clearImage('mp4')
      movieUrl = URL.createObjectURL(file)
      f.duration.value = ''
      if (!f.title.value || f.title.value === autoTitle) f.title.value = autoTitle = file.name.slice(0, -4).slice(0, 250)
      find('.wf-filename').textContent = file.name
      videoNote.textContent = 'Открываю видео…'
      video.hidden = false
      video.preload = 'auto'
      video.src = movieUrl
      showSource()
    }
    video.onloadedmetadata = () => {
      if (!movie || !video.videoWidth || !Number.isFinite(video.duration)) return
      durations.mp4 = Math.max(1, Math.round(video.duration))
      if (!isYT()) {
        f.duration.value = durations.mp4
        chooseDefaults(video.videoHeight > video.videoWidth ? 'vertical' : 'horizontal')
        showArtwork()
      }
      video.currentTime = Math.min(1, video.duration / 5)
    }
    video.onloadeddata = video.onseeked = () => {
      frame.disabled = video.seeking || video.readyState < 2
      videoNote.textContent = 'Останови видео на нужном кадре для обложки.'
    }
    video.onseeking = () => { frame.disabled = true }
    video.onerror = () => {
      frame.disabled = true
      videoNote.textContent = 'Не удалось открыть видео. Проверь файл и кодек MP4.'
    }
    frame.onclick = () => { video.pause(); chooseImage(video) }

    function invalid(field, message) {
      const details = field.closest('details')
      if (details) details.open = true
      field.focus()
      field.scrollIntoView({block:'center', behavior:'instant'})
      error.textContent = message
    }
    async function commit(task) {
      if (saving || pendingArt || disposed) return
      saving = true
      lock(true)
      video.pause()
      error.textContent = ''
      save.textContent = 'Сохраняю…'
      try { await task() }
      catch (e) { error.textContent = e.message || 'Не удалось сохранить. Попробуй ещё раз.' }
      finally {
        saving = false
        lock(false)
        save.textContent = 'Сохранить'
      }
    }
    form.onsubmit = event => {
      event.preventDefault()
      if (saving || pendingArt || disposed) return
      const next = previewItem()
      const yt = isYT()
      if (yt && !next.youtubeId) return invalid(f.youtubeId, 'Укажи ссылку на отдельный ролик YouTube или его ID из 11 символов.')
      if (!yt && !movie && !existingMP4) return invalid(f.video, 'Выбери видео в формате MP4.')
      if (!yt && movie && (video.error || !video.videoWidth || !f.duration.value)) return invalid(f.video, 'Дождись загрузки видео или выбери другой MP4.')
      for (const key of ['title', 'format']) {
        next[key] = f[key].value.trim()
        if (!next[key] || next[key].length > f[key].maxLength) return invalid(f[key], 'Проверь поле «' + f[key].parentElement.firstChild.data + '».')
      }
      next.client = f.section.value === 'personal' ? '' : f.client.value
      for (const key of ['year', 'duration', ...views]) {
        const field = f[key]
        next[key] = field.value === '' ? null : field.valueAsNumber
        if (!field.validity.valid || (next[key] !== null && !Number.isSafeInteger(next[key]))) {
          return invalid(field, key === 'year' ? 'Укажи год четырьмя цифрами.' : 'Укажи целое число в поле «' + field.parentElement.firstChild.data + '».')
        }
      }
      for (const key of ['publishedAt', 'statsDate']) {
        if (!f[key].validity.valid) return invalid(f[key], 'Проверь дату.')
        if (f[key].value) next[key] = f[key].value
        else delete next[key]
      }
      if (yt) {
        const from = seconds(f.start.value)
        if (!Number.isSafeInteger(from)) return invalid(f.start, 'Укажи начало в секундах или в формате 7:47.')
        if (next.duration && from >= next.duration) return invalid(f.start, 'Начало фрагмента должно быть раньше конца видео.')
        if (from) next.start = from
      }
      next.fresh = f.fresh.value === 'auto' ? null : f.fresh.value === 'yes'
      next.hidden = f.hidden.checked
      const upload = yt ? null : movie || null
      let cover = uploads[active]?.blob || null
      if (cover) delete next.coverKey
      commit(async () => {
        if (upload && !cover) {
          if (video.readyState < 2 || video.seeking) throw Error('Дождись загрузки кадра или выбери свою обложку.')
          cover = await poster(video, next.gallery === 'vertical')
        }
        if (!disposed) await onSave(next, f.section.value, {video: upload, cover})
      })
    }
    cancel.onclick = () => onCancel()
    remove.onclick = () => {
      if (confirm('Удалить «' + data.title + '» из портфолио?')) commit(onDelete)
    }
    showSource()
    showClient()
    return () => {
      disposed = true
      stopLookup()
      video.pause()
      video.removeAttribute('src')
      video.load()
      if (movieUrl) URL.revokeObjectURL(movieUrl)
      clearImage('youtube')
      clearImage('mp4')
    }
  }
})()
