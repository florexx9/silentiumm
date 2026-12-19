'use strict'
;(async () => {
  const loading=document.querySelector('#loading')
  try {
    await catalogue.start()
    const adminRequested=location.hash==='#admin'
    document.querySelector('#site').hidden=false
    await catalogue.script('app.js')
    let loaded
    async function studio() {
      loaded ||= Promise.all([catalogue.script('work-form.js'),catalogue.script('admin.js')])
      await loaded
    }
    if (window.top === window.self && (catalogue.owner || adminRequested)) {
      await studio()
      if (adminRequested) window.openStudio()
    }
    loading.remove()
    window.addEventListener('hashchange',async event=>{
      if (window.top===window.self && new URL(event.newURL).hash==='#admin' && !loaded) {
        await studio()
        window.openStudio()
      }
    })
  } catch {
    loading.innerHTML = '<p>Не удалось загрузить портфолио.</p><button type="button">Попробовать снова</button>'
    loading.querySelector('button').onclick=()=>location.reload()
  }
})()
