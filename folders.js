'use strict'

window.clientFolders = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let origin = null

  function folderArt(entries, color) {
    const covers = entries.slice(0, 3).map((item, i) => {
      // У широкого превью 16:9 нет чёрных полос на верхнем крае папки.
      const cover = item.youtubeId && !item.coverKey && !isShort(item) ? ytImage(item, 'mqdefault') : poster(item)
      return `<img class="cf-print cf-print-${i}" src="${cover}" alt="" draggable="false">`
    }).join('')
    return `<span class="cf-art cf-tone-${color}" aria-hidden="true">
      <svg class="cf-back" viewBox="0 0 400 240" preserveAspectRatio="none">
        <path d="M1 22Q1 1 23 1H136Q148 1 157 12L171 27Q178 35 191 35H377Q399 35 399 57V215Q399 239 375 239H25Q1 239 1 215Z"/>
      </svg>
      <span class="cf-photos" data-size="${Math.min(3, entries.length)}">${covers}</span>
      <span class="cf-sleeve">
        <img src="public/mark.svg" alt="" draggable="false">
        <span>${entries.length} видео</span>
      </span>
    </span>`
  }

  function colorFor(name) {
    if (rolesFor(name).length > 1) return 'slate'
    return clients.indexOf(name) % 2 === 1 ? 'frost' : 'orange'
  }

  function render(container, entries, openFolder) {
    const groups = new Map(clients.map(name => [name, []]))
    for (const item of entries) {
      if (!item.client) continue
      if (!groups.has(item.client)) groups.set(item.client, [])
      groups.get(item.client).push(item)
    }
    const shelf = document.createElement('div')
    shelf.className = 'cf-shelf'
    for (const [name, videos] of groups) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'cf-folder'
      const roles = rolesFor(name)
      const credits = roles.length ? ', ' + roles.join(', ') : ''
      button.setAttribute('aria-label', `Открыть папку ${name}, ${videos.length} видео${credits}`)
      button.innerHTML = folderArt(portfolio.manualOrder ? videos : videos.sort(byPublication), colorFor(name)) +
        `<span class="cf-label">${text(name)}${icon('external')}</span>` +
        (roles.length ? `<span class="cf-credits">${text(roles.join(' · '))}</span>` : '')
      button.onclick = () => {
        origin = { name, bounds: button.querySelector('.cf-art').getBoundingClientRect() }
        openFolder(name)
      }
      const edit = pencil('client', name)
      if (edit) {
        const wrapper = document.createElement('div')
        wrapper.className = 'studio-folder-wrap'
        wrapper.append(button)
        wrapper.insertAdjacentHTML('beforeend', edit)
        shelf.append(wrapper)
      } else shelf.append(button)
    }
    container.replaceChildren(shelf)
  }

  function viewCount(entries) {
    const counts = entries.map(item => item.views).filter(Number.isFinite)
    const total = counts.reduce((sum, n) => sum + n, 0)
    const label = { one: 'просмотр', few: 'просмотра', many: 'просмотров' }
    const plural = new Intl.PluralRules('ru').select(total)
    const n = counts.length ? total.toLocaleString('ru-RU') : '—'
    return `<span class="cf-views">${icon('views')}<strong>${n}</strong> ${label[plural]}</span>`
  }

  function tile(item, index) {
    const portrait = isShort(item)
    const duration = item.duration ? `<span class="cf-runtime">${time(item.duration)}</span>` : ''
    return `<article class="cf-work">
      <button type="button" class="cf-watch" aria-label="Смотреть ${text(item.title)}">
        <span class="cf-image${portrait ? ' cf-portrait' : ''}">
          <img alt="" src="${poster(item)}" loading="lazy" draggable="false">
          ${newBadge(item)}
          <span class="cf-play">${icon('play')}</span>
          ${duration}
        </span>
        <span class="cf-title">${text(item.title)}</span>
      </button>
      ${badge(item, index)}
      ${pencil('work', item.id)}
    </article>`
  }

  function unfold(panel, start) {
    if (reduced.matches || !panel.isConnected) return
    const art = panel.querySelector('.cf-art')
    const end = art.getBoundingClientRect()
    if (!end.width) return
    const easing = 'cubic-bezier(.17,.8,.21,1)'
    if (start?.width) {
      const x = (start.left - end.left) / siteScale, y = (start.top - end.top) / siteScale
      art.animate([
        { transform: `translate(${x}px,${y}px) scale(${start.width / end.width})` },
        { transform: 'none' },
      ], { duration: 690, easing })
      art.querySelector('.cf-sleeve').animate([
        { transform: 'rotateX(-12deg)' },
        { transform: 'rotateX(-42deg)', offset: .37 },
        { transform: 'rotateX(-12deg)' },
      ], { duration: 850, easing: 'ease-in-out' })
    }
    panel.querySelector('.cf-info').animate(
      [{ opacity: 0, translate: '0 20px' }, { opacity: 1, translate: 'none' }],
      { duration: 470, delay: start ? 180 : 0, fill: 'backwards', easing })
    for (const [i, work] of [...panel.querySelectorAll('.cf-work')].slice(0, 12).entries()) {
      const bounds = work.getBoundingClientRect()
      if (bounds.top > innerHeight + 60) break
      const x = (end.left + end.width / 2 - bounds.left - bounds.width / 2) / siteScale
      const y = (end.top + end.height / 3 - bounds.top - bounds.height / 2) / siteScale
      const from = start ? `translate(${x}px,${y}px) scale(.3) rotate(-8deg)` : 'translateY(25px)'
      work.animate([
        { opacity: 0, transform: from }, { opacity: 1, offset: .44 },
        { opacity: 1, transform: 'none' },
      ], { duration: start ? 670 : 420, delay: (start ? 220 : 0) + i * 36, fill: 'backwards', easing })
    }
  }

  function detail(container, name, entries, back) {
    const start = origin?.name === name ? origin.bounds : null
    origin = null
    const description = portfolio.descriptions?.[name] || ''
    const roles = rolesFor(name)
    const credits = roles.length ? `<div class="cf-roles">
      <h2>${icon('clapper')}${roles.length === 1 ? 'Моя роль' : 'Мои роли'}</h2>
      <ul>${roles.map(role => `<li>${text(role)}</li>`).join('')}</ul>
    </div>` : ''
    const project = portfolio.projectNames?.[name] || [...new Set(entries.map(item => item.format).filter(Boolean))].join(' · ')
    const panel = document.createElement('div')
    panel.className = 'cf-detail'
    panel.innerHTML = `<aside class="cf-aside">
      <div class="cf-info">
        <button type="button" class="cf-back-link">${icon('left')}Все заказчики</button>
        <span class="cf-kicker">Заказчик ${pencil('client', name)}</span>
        <h1 style="--name-length:${Math.max(1,Array.from(name).length)}">${text(name)}</h1>
        <p class="cf-project">${text(project)}</p>
        ${viewCount(entries)}
      </div>
      ${folderArt(entries, colorFor(name))}
      ${credits}
      <p class="cf-description">${text(description)}</p>
    </aside>
    <div class="cf-grid">${entries.map(tile).join('')}</div>`
    container.replaceChildren(panel)
    panel.querySelector('.cf-back-link').onclick = () => back()
    panel.querySelectorAll('.cf-watch').forEach((button, index) => {
      button.onclick = () => openVideo(index)
    })
    requestAnimationFrame(() => unfold(panel, start))
  }

  return { render, detail }
})()
