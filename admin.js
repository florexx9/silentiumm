'use strict'
;(() => {
  const panel = document.createElement('dialog')
  panel.id = 'studio'
  panel.setAttribute('aria-labelledby','studio-title')
  panel.innerHTML = `<div class="st-head">
    <button id="studio-back" type="button" aria-label="Назад" hidden>${icon('left')}</button>
    <div><small id="studio-label"></small><h2 id="studio-title"></h2></div>
    <button id="studio-close" type="button" aria-label="Закрыть редактор">${icon('close')}</button>
  </div><div id="studio-body"></div><div id="studio-status" role="status" hidden></div>`
  document.body.append(panel)
  const host = panel.querySelector('#studio-body')
  const launch = document.createElement('button')
  launch.id='studio-launch'
  launch.title='Редактировать портфолио'
  launch.setAttribute('aria-label',launch.title)
  const glyphs={
    pencil:'M15 5l4 4M4 20l5-1L21 7a2.8 2.8 0 0 0-4-4L5 15z',
    plus:'M4 12h16M12 4v16', up:'M6 15l6-6 6 6', down:'M6 9l6 6 6-6',
    exit:'M10 4H4v16h6M10 12h11m-5-5 5 5-5 5',
    search:'M16 16l5 5M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0',
    off:'M3 3l18 18M10 5q7-2 12 7l-3 4M6 7l-4 5q5 9 14 6M10 10a3 3 0 0 0 4 4',
  }
  const glyph=k=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[k]}"/></svg>`
  launch.innerHTML=glyph('pencil')+'<span>Редактировать портфолио</span>'
  const actions={works:'Работы',clients:'Заказчики',profile:'Профиль'}
  const sections=['commercial','personal']
  let tab='works', search='', filter='all', dirty=false, busy=false, cleanup, inline=false, timer
  const get=()=>catalogue.data
  const draft=()=>structuredClone(get())
  const list=d=>sections.flatMap(s=>d[s])
  function arranged(s) {
    const d=get()
    if(d.manualOrder) return d[s]
    return [...mix(d[s].filter(w=>!w.hidden)),...d[s].filter(w=>w.hidden)]
  }
  const grouped=(d,id)=>sections.find(s=>d[s].some(x=>x.id===id))
  const back=$('#studio-back')
  const status=$('#studio-status')
  const local=catalogue.mode==='local'
  const note=message=>{status.hidden=!message; status.textContent=message||''}
  function toast(message) {
    clearTimeout(timer)
    const el=$('#studio-toast')||document.createElement('div')
    el.id='studio-toast'
    el.setAttribute('role','status')
    el.textContent=message
    if(panel.open) panel.append(el)
    else document.body.append(el)
    timer=setTimeout(()=>el.remove(),2300)
  }
  function allowChange() {
    return !busy && (!dirty || confirm('Выйти без сохранения изменений?'))
  }
  function clear() {
    cleanup?.()
    cleanup=null
    dirty=false
    note('')
    host.scrollTop=0
    host.replaceChildren()
    $('#studio-toast')?.remove()
  }
  function close() {
    if(!allowChange()) return
    clear()
    panel.close()
    inline=false
  }
  $('#studio-close').onclick=close
  panel.oncancel=e=>{e.preventDefault();close()}
  window.addEventListener('beforeunload',event=>{
    if(dirty||busy) {event.preventDefault();event.returnValue=true}
  })
  function show(title, sub=false) {
    clear()
    $('#studio-label').textContent=catalogue.owner ? local?'Локальная версия':'Управление сайтом' : 'Silentiumm'
    $('#studio-title').textContent=title
    back.hidden=!sub || inline
    if(!panel.open) panel.showModal()
  }
  function returnToList() {
    if (inline) close()
    else if(allowChange()) dashboard()
  }
  back.onclick=returnToList
  function lock(value){
    busy=value
    host.inert=value
    back.disabled=$('#studio-close').disabled=value
    if(!value) note('')
  }
  function error(e) {
    const target=host.querySelector('[data-error]')
    if (target) {target.textContent=e.message;target.scrollIntoView({block:'nearest'})}
    else note(e.message)
  }
  async function save(next,target,blobs,redirect,scroll=0) {
    if(busy) return
    lock(true)
    try { await catalogue.save(next,target,blobs,note) }
    finally { lock(false) }
    dirty=false
    if (redirect) history.replaceState(history.state,'',location.pathname+redirect)
    redrawPortfolio()
    if(inline) close()
    else { dashboard(); host.scrollTop=scroll }
    toast(local?'Сохранено на этом компьютере':'Изменения опубликованы')
  }
  function ready() {
    window.studioEditing=true
    launch.onclick=()=>{inline=false;dashboard()}
    document.body.append(launch)
    redrawPortfolio()
  }
  function login() {
    show('Вход владельца')
    if (catalogue.mode!=='cloud') {
      host.innerHTML='<div class="st-card"><p>Для локального входа открой <b>admin.cmd</b> в папке сайта на своём компьютере.</p><p data-error></p></div>'
      host.querySelector('[data-error]').textContent=catalogue.error
      return
    }
    host.innerHTML=`<form class="st-form" id="studio-login">
      <label>Электронная почта<input type="email" name="email" autocomplete="username" required></label>
      <label>Пароль<input type="password" name="password" autocomplete="current-password" required></label>
      <p data-error role="alert"></p>
      <button class="st-primary" type="submit">Войти</button></form>`
    host.querySelector('form').onsubmit=async e=>{
      e.preventDefault()
      const fields=e.currentTarget.elements
      lock(true);note('Проверяю доступ…')
      try {
        await catalogue.login(fields.email.value.trim(),fields.password.value)
        ready()
        dashboard()
      } catch(err) { error(err) }
      finally { lock(false) }
    }
  }

  window.openStudio=()=> catalogue.owner ? launch.click() : login()
  window.studioPencil=(kind,key)=>{
    const label=kind==='client'?'Редактировать папку '+key:'Редактировать работу'
    return `<button type="button" class="st-pencil" title="${text(label)}" aria-label="${text(label)}" data-pencil="${kind}" data-key="${text(key)}">${glyph('pencil')}</button>`
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-pencil]')
    if(!button || !catalogue.owner) return
    inline=true
    if(button.dataset.pencil==='client') folder(button.dataset.key)
    else work(button.dataset.key)
  })
  function dashboard() {
    if(!catalogue.owner) return
    show('Портфолио')
    host.innerHTML=`<div class="st-nav">${Object.entries(actions).map(([id,t])=>
      `<button data-tab="${id}" aria-pressed="${tab===id}">${t}</button>`).join('')}</div>
      <div id="st-content"></div>
      <div class="st-footer"><button data-action="preview">${icon('views')}${window.studioEditing?'Вид посетителя':'Показать карандаши'}</button>
      <button data-action="logout">${glyph('exit')}Выйти</button></div>`
    const content=$('#st-content')
    if(tab==='works') library(content)
    if(tab==='clients') folders(content)
    if(tab==='profile') profile(content)
  }
  function library(content) {
    const model=get()
    const hidden=list(model).filter(x=>x.hidden).length
    content.innerHTML=`<button class="st-primary" data-action="add-work">${glyph('plus')}Добавить работу</button>
    <div class="st-find">${glyph('search')}<input type="search" id="studio-search" placeholder="Поиск по названию или заказчику" aria-label="Поиск работ"></div>
    <div class="st-toolbar">
    <select id="studio-filter" aria-label="Выбрать раздел">
      <option value="all">Все работы · ${list(model).length}</option>
      <option value="commercial">Для заказчиков · ${model.commercial.length}</option>
      <option value="personal">Личные · ${model.personal.length}</option>
      <option value="hidden">Скрытые · ${hidden}</option>
    </select>
    <button data-action="order" title="Ручной порядок действует внутри разделов. Стрелки сразу меняют порядок.">${model.manualOrder?'Вернуть автопорядок':'Упорядочить вручную'}</button>
    </div>
    <div id="studio-works"></div>`
    const field=$('#studio-search')
    field.value=search
    field.oninput=()=>{search=field.value;works()}
    const select=$('#studio-filter')
    select.value=filter
    select.onchange=()=>{filter=select.value;works()}
    works()
  }
  function works(){
    const model=get()
    const shown=sections.flatMap(s=> {
      if(sections.includes(filter) && filter!==s) return []
      const ordered=arranged(s)
      return ordered.filter(w=> (filter!=='hidden'||w.hidden) &&
        [w.client,w.title,w.format].join(' ').toLowerCase().includes(search.trim().toLowerCase())).map(w=>{
          const i=ordered.indexOf(w)
          const status=w.hidden?'Скрыто':w.client || (s==='personal'?'Личное':w.format)
          const move=(dir,disabled)=>`<button data-move="${dir}" aria-label="${dir==='up'?'Поднять':'Опустить'}" ${disabled?'disabled':''}>${glyph(dir)}</button>`
          return `<article class="st-work${w.hidden?' st-muted':''}" data-id="${text(w.id)}">
            <button data-edit-work title="Редактировать">
            <img src="${text(poster(w))}" alt="" loading="lazy" class="${isShort(w)?'st-short':''}">
            <span><strong>${text(w.title)}</strong><small>${text(status)} · ${w.youtubeId?'YouTube':'MP4'}</small></span></button>
            <button data-hide-work title="${w.hidden?'Показать':'Скрыть'}" aria-label="${w.hidden?'Показать':'Скрыть'}">${w.hidden?glyph('off'):icon('views')}</button>
            <div class="st-order">${move('up',i===0)}${move('down',i===model[s].length-1)}</div></article>`
        })
    })
    $('#studio-works').innerHTML=shown.join('')||'<p class="st-empty">Нет подходящих работ</p>'
  }
  function folders(content) {
    const model=get()
    content.innerHTML=`<button class="st-primary" data-action="add-client">${glyph('plus')}Создать папку</button>
    <div class="st-clients">${model.clientNames.map(name=>{
      const count=model.commercial.filter(w=>w.client===name).length
      return `<button data-edit-folder="${text(name)}">${icon('folder')}<span><strong>${text(name)}</strong>
        <small>${count} видео${model.roles[name]?.length?' · '+text(model.roles[name].join(' · ')):''}</small></span>${glyph('pencil')}</button>`
    }).join('')}</div>`
  }
  function work(id) {
    const model=get()
    const s=grouped(model,id)||'commercial'
    const original=model[s].find(w=>w.id===id)
    show(original?'Редактировать работу':'Добавить работу',true)
    cleanup=window.mountWorkForm(host,{
      item:original?structuredClone(original):null,section:s,clients:model.clientNames,
      assetUrl:(item,ext)=>ext==='mp4'?media(item,ext):poster(item),
      onDirty:()=>dirty=true,onCancel:returnToList,
      onDelete:original ? async()=>{
        const next=draft()
        next[s]=next[s].filter(w=>w.id!==id)
        await save(next)
      } : null,
      onSave:async (item,section,files)=>{
        if(item.youtubeId && list(model).some(w=>w.youtubeId===item.youtubeId && w.id!==id && (w.start||0)===(item.start||0))) throw Error('Этот ролик уже есть в портфолио.')
        const next=draft()
        item.id=id||crypto.randomUUID()
        if(original && section===s) next[s][model[s].indexOf(original)]=item
        else {
          if(original) next[s]=next[s].filter(w=>w.id!==id)
          next[section].unshift(item)
        }
        search=''
        filter='all'
        await save(next,item,files)
      }
    })
  }
  function input(k,label,value='',attrs='') {
    return `<label>${label}<input name="${k}" value="${text(value||'')}" ${attrs}></label>`
  }
  function area(k,label,value='') {
    return `<label>${label}<textarea name="${k}" rows="5" maxlength="5000">${text(value||'')}</textarea></label>`
  }
  function editForm(parent,id,fields,submit) {
    const form=document.createElement('form')
    form.className='st-form'
    form.id=id
    form.innerHTML=fields+'<p data-error role="alert"></p><div class="st-bottom"><button class="st-primary" type="submit">Сохранить</button><button type="button" data-action="cancel">Отмена</button></div>'
    form.oninput=()=>dirty=true
    form.onsubmit=async e=>{
      e.preventDefault()
      const fields=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]))
      try { await submit(fields) } catch(err) { error(err) }
    }
    parent.append(form)
  }
  function folder(old) {
    const model=get()
    show(old?'Редактировать папку':'Новая папка',true)
    const fields = input('client','Заказчик',old,'required maxlength="95"')+
       input('project','Подпись к проекту',old&&model.projectNames[old],'maxlength="220"')+
       input('roles','Мои роли через запятую',old&&model.roles[old]?.join(', '),'maxlength="230" placeholder="Режиссёр монтажа, сценарист"')+
       area('description','Описание работы',old&&model.descriptions[old])+
       (old?'<button type="button" class="st-delete" data-action="delete-folder">Удалить папку</button>':'')
    const change=async ({client,project,roles,description},remove=false)=>{
      const next=draft()
      if(!remove) {
        if(!client || Object.hasOwn(Object.prototype,client)) throw Error('Укажи другое название папки.')
        if(model.clientNames.some(n=>n!==old && n.toLowerCase()===client.toLowerCase())) throw Error('Такой заказчик уже есть.')
      }
      if(old) {
        next.clientNames.splice(next.clientNames.indexOf(old),1,...(remove?[]:[client]))
        for(const k of ['roles','projectNames','descriptions']) delete next[k][old]
        for (const w of list(next)) if(w.client===old) w.client=remove?'':client
      } else next.clientNames.push(client)
      if(!remove){
        next.roles[client]=[...new Set(roles.split(',').map(r=>r.trim()).filter(Boolean))]
        next.descriptions[client]=description
        next.projectNames[client]=project
      }
      const active=old && (location.hash==='#client/'+encodeURIComponent(old) || new URLSearchParams(location.search).get('client')===old)
      await save(next,null,null,active ? remove?'#portfolio':'#client/'+encodeURIComponent(client) : '')
    }
    editForm(host,'studio-folder',fields,change)
    const del=host.querySelector('.st-delete')
    if(del) del.onclick=async()=>{
      if(!confirm('Удалить папку «'+old+'» и её описание? Видео останутся в общих галереях без заказчика.')) return
      try{await change({},true)}catch(e){error(e)}
    }
  }
  function profile(content) {
    const d=get()
    editForm(content,'studio-profile',
      input('name','Имя или псевдоним',d.name,'required maxlength="60"')+
      input('alias','Подпись под именем',d.alias,'maxlength="95"')+
      area('bio','О себе в окне «Связаться»',d.bio)+
      input('telegram','Telegram',d.telegram,'required maxlength="33" placeholder="@username"')+
      input('email','Контактная почта',d.email,'type="email" required maxlength="200"')+
      '<small>Смена контактов не меняет адрес для входа.</small>',
      async fields=>{
        if(!fields.name) throw Error('Заполни имя.')
        if(!/^@?[a-zA-Z0-9_]{3,32}$/.test(fields.telegram)) throw Error('Укажи ник в Telegram, например @bethesilent.')
        fields.telegram='@'+fields.telegram.replace(/^@/,'')
        await save({...draft(),...fields})
      })
  }
  host.addEventListener('click',async e=>{
    const b=e.target.closest('button')
    if(!b || busy || !catalogue.owner) return
    const a=b.dataset.action, id=b.closest('[data-id]')?.dataset.id
    try {
      if(b.dataset.tab && allowChange()) {tab=b.dataset.tab;dashboard()}
      if(a==='cancel') {if(tab==='profile' && !inline) {if(allowChange()) {tab='works';dashboard()}} else returnToList()}
      if(a==='preview' && allowChange()){
        dirty=false
        window.studioEditing=!window.studioEditing
        close()
        redrawPortfolio()
      }
      if(a==='logout' && allowChange()){
        lock(true)
        try {await catalogue.logout();dirty=false;history.replaceState(null,'',location.pathname+'#portfolio');location.reload()}
        finally {lock(false)}
      }
      if(a==='add-work') work()
      if(b.hasAttribute('data-edit-work')) work(id)
      if(a==='add-client') folder()
      if(b.hasAttribute('data-edit-folder')) folder(b.dataset.editFolder)
      if(a==='order') {
        const next=draft()
        if(!next.manualOrder) for(const s of sections) next[s]=arranged(s)
        next.manualOrder=!next.manualOrder
        await save(next)
      }
      if(b.hasAttribute('data-hide-work') || b.dataset.move) {
        const next=draft()
        if(b.dataset.move && !next.manualOrder) for(const s of sections) next[s]=arranged(s)
        const entries=next[grouped(next,id)]
        const index=entries.findIndex(w=>w.id===id)
        if(b.dataset.move) {
          const pos=index+(b.dataset.move==='up'?-1:1)
          if(!entries[pos]) return
          entries.splice(pos,0,...entries.splice(index,1))
          next.manualOrder=true
        } else entries[index].hidden=!entries[index].hidden
        await save(next,null,null,null,host.scrollTop)
      }
    } catch(err) {error(err)}
  })
  if(catalogue.owner) ready()
})()
