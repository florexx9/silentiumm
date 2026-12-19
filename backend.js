'use strict'
// Страница никогда не определяет права владельца самостоятельно.
window.catalogue = (() => {
  const local = location.hostname === '127.0.0.1' || location.hostname === 'localhost'
  const disk = location.protocol === 'file:'
  const config = window.portfolioCloud
  const files = new Map()
  const keyPattern = /^[a-f0-9-]{36}\.(webp|mp4)$/
  const sections = ['commercial','personal']
  let client, bucket, revision, owner = false, data
  let mode = disk ? 'static' : local ? 'local' : 'cloud'
  let loginError = ''

  function install(snapshot) {
    if (!snapshot?.catalog || !sections.every(s => Array.isArray(snapshot.catalog[s]))) {
      throw Error('Каталог ещё не загружен. Попробуйте позже.')
    }
    owner = snapshot.owner === true
    revision = snapshot.revision
    data = structuredClone(snapshot.catalog)
    data.clientNames = [...new Set([...(data.clientNames || []), ...data.commercial.map(item => item.client)].filter(Boolean))]
    for (const section of sections) {
      data[section].forEach((item, index) => {
        if (!item.id) item.id = owner ? crypto.randomUUID() : section + index
      })
    }
    Object.assign(portfolio, data)
    for (const s of sections) portfolio[s] = data[s].filter(item => !item.hidden)
  }

  async function localCall(path, body, method) {
    const res = await fetch('api/' + path, {method: method || (body ? 'POST' : 'GET'),
      headers: body ? {'Content-Type':'application/json'} : {},
      cache:'no-store', body:body ? JSON.stringify(body) : undefined})
    if (res.status === 404 && path === 'catalog') {
      mode = 'static'
      return {owner:false,revision:0,catalog:portfolio}
    }
    const result = await res.json()
    if (!res.ok) throw Error(result.error || 'Не удалось сохранить изменения.')
    return result
  }

  function rpcError(error) {
    if (error.code === 'PT409' || error.code === 'PT400') return Error(error.message)
    if (['PT403','42501','PGRST301','PGRST303'].includes(error.code)) return Error('Доступ закрыт. Войдите заново как владелец.')
    return Error('Нет ответа от каталога. Проверьте соединение и обновите страницу.')
  }
  async function rpc(name, payload) {
    const {data, error} = await client.rpc(name, payload)
    if (error) throw rpcError(error)
    return data
  }

  async function sign() {
    if (!bucket) return
    const keys = [...new Set(sections.flatMap(s=>data[s].flatMap(w=>[w.coverKey,w.videoKey])).filter(k=>keyPattern.test(k)))]
    for (let n=0; n < keys.length; n+=100) {
      const result = await bucket.createSignedUrls(keys.slice(n,n+100), 3600)
      for (const entry of result.data || []) {
        if (entry.signedUrl && new URL(entry.signedUrl).origin === config.url)
          files.set(entry.path,entry.signedUrl)
      }
    }
  }
  function asset(key) {
    if (!keyPattern.test(key)) return ''
    return mode === 'local' ? 'api/media/' + key : files.get(key) || ''
  }
  function script(src) {
    return new Promise((resolve,reject) => {
      const el = document.createElement('script')
      el.src = src
      el.onload = resolve
      el.onerror = () => reject(Error('Не удалось загрузить сайт. Обновите страницу.'))
      document.head.append(el)
    })
  }
  async function start() {
    let token
    if (location.hash.startsWith('#owner=')) {
      if (mode === 'local') token = location.hash.slice(7)
      history.replaceState(null,'',location.pathname+'#admin')
    }
    if (mode === 'cloud') {
      if (!config.publishableKey?.startsWith('sb_publishable_') || !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.url)) throw Error('Проверьте настройки каталога.')
      await script('vendor.js')
      client = window.portfolioSDK.createClient(config.url,config.publishableKey,{auth:{
        detectSessionInUrl:false, persistSession:window.top===window.self,
        storage:window.top===window.self ? sessionStorage : undefined, autoRefreshToken:true
      }})
      bucket = client.storage.from('portfolio-media')
      install(await rpc('portfolio_read',{}))
      await sign()
      setInterval(()=>sign().catch(()=>{}), 2700000)
    } else if (mode === 'local') {
      if (token) {
        try {install(await localCall('login',{token})); return}
        catch (e) {loginError=e.message}
      }
      install(await localCall('catalog'))
    } else install({owner:false, revision:0, catalog:portfolio})
  }

  async function login(email, password) {
    if (!client || window.top!==window.self) throw Error('Для входа открой сайт в отдельной вкладке.')
    const {error} = await client.auth.signInWithPassword({email,password})
    if (error) throw Error(error.status===429 ? 'Слишком много попыток. Попробуй позже.' : 'Проверь почту и пароль.')
    const result = await rpc('portfolio_read',{})
    if (!result?.owner) {
      await logout()
      throw Error('Для этой учётной записи редактирование закрыто.')
    }
    install(result)
    await sign()
  }
  async function logout() {
    if (client) {
      const {error} = await client.auth.signOut({scope:'local'})
      if (error) throw Error('Не удалось завершить сеанс. Проверь соединение.')
    } else if (mode==='local') await localCall('logout',{})
    owner=false
    files.clear()
  }
  async function upload(blob, ext, progress) {
    const type = ext === 'mp4' ? 'video/mp4' : 'image/webp'
    if (mode==='local') {
      return new Promise((resolve,reject)=>{
        const req = new XMLHttpRequest()
        req.open('POST','api/upload')
        req.responseType = 'json'
        req.setRequestHeader('Content-Type',type)
        req.upload.onprogress = e => { if(e.lengthComputable) progress(e.loaded/e.total) }
        req.onload = () => req.status===200 && req.response?.key ? resolve(req.response.key) : reject(Error(req.response?.error || 'Загрузка не удалась.'))
        req.onerror = () => reject(Error('Нет связи с локальным сервером.'))
        req.send(blob)
      })
    }
    if (blob.size > config.maxMB * 1024 ** 2) throw Error('Для загрузки на сайт нужен файл до '+config.maxMB+' МБ. Сожми видео или вставь ссылку YouTube.')
    const name=crypto.randomUUID()+'.'+ext
    if (blob.size <= 6*1024**2) {
      const {error}=await bucket.upload(name,blob,{contentType:type,upsert:false})
      if(error) throw Error('Не удалось загрузить файл. Проверь доступ и размер файла.')
    } else {
      const session = (await client.auth.getSession()).data.session
      if (!session) throw Error('Сеанс завершён. Войди снова.')
      await new Promise((resolve,reject)=>{
        const upload = new window.portfolioSDK.Upload(blob,{
          endpoint:config.url.replace('.supabase.co','.storage.supabase.co')+'/storage/v1/upload/resumable',
          chunkSize:6*1024**2, retryDelays:[0,2000,5000,10000],
          uploadDataDuringCreation:true, storeFingerprintForResuming:false,
          headers:{authorization:'Bearer '+session.access_token,apikey:config.publishableKey,'x-upsert':'false'},
          metadata:{bucketName:'portfolio-media',objectName:name,contentType:type,cacheControl:'3600'},
          onProgress:(sent,total)=>progress(sent/total), onSuccess:resolve,
          onError:()=>reject(Error('Не удалось загрузить видео. Проверь размер файла и подключение.'))
        })
        upload.start()
      })
    }
    return name
  }
  async function save(next,target,uploads,progress) {
    if (!owner || mode==='static') throw Error('Нет прав на изменение каталога.')
    const staged = []
    try {
      for (const [field,ext] of [['video','mp4'],['cover','webp']]) {
        if (!uploads?.[field]) continue
        const title=ext==='mp4'?'Загрузка видео':'Загрузка обложки'
        progress(title+'…')
        const key=await upload(uploads[field],ext,ratio=>progress(title+' · '+Math.round(ratio*100)+'%'))
        staged.push(key)
        target[field+'Key']=key
      }
    } catch (e) {
      await Promise.allSettled(staged.map(key=>bucket?bucket.remove([key]):localCall('media/'+key,null,'DELETE')))
      throw e
    }
    progress('Сохранение…')
    const payload={expected_revision:revision,document:next}
    const result=client?await rpc('portfolio_save',payload):await localCall('save',payload)
    install(result)
    if (staged.length) await sign().catch(()=>{})
  }
  return {start,login,logout,save,script,asset,get error(){return loginError},get mode(){return mode},
    get owner(){return owner},get data(){return data},get revision(){return revision}}
})()
