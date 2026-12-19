'use strict'

// Непрерывная винтовая лента. Каждая обложка состоит из полосок на
// изогнутой поверхности. Тот же контур используется для попадания мышью.
function createSpiral(host, entries, initial, describe, play) {
  const N = entries.length
  const wrapIndex = n => ((n % N) + N) % N
  const motion = !motionOff.matches
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  host.replaceChildren(canvas)
  const renderer = createRenderer(canvas)
  let W, H, bounds, unit, pixelRatio, cards = []
  let current = initial, goal = initial, speed = 0, lastTime = 0, raf = 0
  let drag = null, pointerX = 0, pointerY = 0, tiltX = 0, tiltY = 0
  let hover = -1, focused = initial, destroyed = false
  let lastWheel = -Infinity, wheelDistance = 0, wheelUsed = false
  const start = performance.now()
  const abort = new AbortController()
  const listen = (el, type, fn) => el.addEventListener(type, fn, {signal:abort.signal})
  const buttons = entries.map((item, index) => {
    const b = document.createElement('button')
    b.className = 'orbit-card' + (isShort(item) ? ' portrait' : '')
    b.setAttribute('aria-label','Смотреть ' + item.title)
    b.tabIndex = -1
    const cover = new Image()
    cover.alt = ''
    cover.draggable = false
    if (renderer && (item.youtubeId || item.coverKey)) cover.crossOrigin = 'anonymous'
    cover.onload = () => {
      if (destroyed) return
      if (renderer) {
        try {
          renderer.texture(index, cover)
          b.classList.remove('no-texture')
        } catch { b.classList.add('no-texture') }
      }
      schedule()
    }
    cover.src = poster(item)
    b.append(cover)
    b.insertAdjacentHTML('beforeend',`<span class="look">${icon('play')}Смотреть</span>`)
    b.onclick = () => {
      if (drag?.moved) return
      select(index)
      play(index)
    }
    listen(b,'pointerenter',e => {
      if (e.pointerType === 'mouse' && !drag && !speed && !document.querySelector('dialog[open]')) {
        hover = index
        schedule()
      }
    })
    listen(b,'pointerleave',()=>{ if (hover===index) { hover = -1; schedule() } })
    host.append(b)
    return { b, cover, growth:0 }
  })
  if (!renderer) host.classList.add('flat-renderer')
  else host.classList.remove('flat-renderer')
  function resize() {
    W = host.clientWidth
    H = host.clientHeight
    // Координаты сетки заданы до CSS zoom, а размеры окна и жесты — после.
    bounds = host.getBoundingClientRect()
    unit = Math.min(bounds.height, bounds.width*1.35)
    pixelRatio = Math.min(2, (window.devicePixelRatio || 1)*bounds.width/Math.max(1,W), 2600 / Math.max(1,W))
    canvas.width = Math.round(W * pixelRatio)
    canvas.height = Math.round(H * pixelRatio)
    schedule()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()

  // x и y заданы в долях высоты витрины. При z=1 обложка ближе всего.
  function geometry(slot, progress) {
    const d = current - slot
    const theta = d * 1.25 + tiltX*.14
    const s = Math.sin(theta), z = Math.cos(theta)
    const index = wrapIndex(slot)
    const entry = entries[index], ref = buttons[index]
    const depth = (1-z)*.5
    const scale = 1/(1+.5*depth) * (1+ref.growth*.052)
    const compact = W < H * .87
    const radius = compact ? .39 : .51
    // Удаление от зрителя уменьшает обе стороны кадра в одной пропорции.
    const portrait = isShort(entry)
    const aspect = portrait ? 9/16 : 16/9
    const height = portrait ? (compact ? .56 : .505) : .28
    const h = height * (1 - depth * (portrait ? .26 : .13))
    const w = h * aspect
    const turn = s * Math.min(1, Math.abs(d))
    const angle = Math.asin(turn * (portrait ? .28 : .46))
    const yaw = Math.cos(angle)
    const bank = turn * .105 + tiltY * .04 * depth - (1-progress) * .32
    const cosBank = Math.cos(bank), sinBank = Math.sin(bank)
    const wind = clamp(speed * .038, -.105, .105)
    const offsetX = radius * s * (1.11-depth*.26) + tiltX*.032*(1-z)
    const pitch = compact ? .158 : .113
    const lift = Math.sign(d)*.11*Math.max(0, Math.abs(d)-3.42)
    const offsetY = d * (pitch+.018*depth) + .022*s + lift - .017 + tiltY*(.022 + .048*z)
    const cols = []
    const straighten = (1-progress)*.18
    for (let n=0; n<=24; n++) {
      const t = n/24 - .5
      const u = t * w
      const curve = (.08*depth + .22*Math.abs(turn) + Math.abs(wind)) * (t*t - .09)
      const localZ = -u*Math.sin(angle) - curve*w
      const x = u*yaw - curve*w*Math.sin(angle)*.65
      const topBottom = [-1,1].map(side => {
        const v = side * h/2
        const localScale = scale * (1 + localZ * .45 + v * turn * .07)
        const drift = v * wind + straighten * t
        // Перспектива действует вокруг центра самой карточки, независимо от радиуса спирали.
        const xx = offsetX*scale + (x*cosBank - v*sinBank + drift) * localScale
        const yy = offsetY + (v*cosBank + x*sinBank + h*curve*.54 + wind*t*t + v*t*wind) * localScale
        const rise = (1-progress) * (.7 + (slot%3)*.10)
        return [W/2 + unit * (xx * (.77 + .23*progress) - rise*.16),
                H/2 + unit * (yy - rise)]
      })
      cols.push(topBottom)
    }
    return {slot,index,z,depth,cols,aspect,alpha:progress*clamp((.69-Math.abs(d)*pitch)/.11,0,1)}
  }

  function display(card, rank) {
    const {cols,index,aspect,depth,alpha} = card
    const {b,cover,growth} = buttons[index]
    const points = cols.map(c=>c[0]).concat(cols.map(c=>c[1]).reverse())
    const xs=points.map(p=>p[0]), ys=points.map(p=>p[1])
    const x = Math.min(...xs), y = Math.min(...ys)
    const w = Math.max(...xs) - x, h = Math.max(...ys) - y
    if (y>H || y+h<0 || x>W || x+w<0 || !alpha) { b.hidden = true; return }
    b.hidden = false
    b.style.zIndex = rank + 1
    const light = 1 - .30*depth + growth*.07
    if (renderer && !b.classList.contains('no-texture')) {
      b.style.width = w+'px'
      b.style.height = h+'px'
      b.style.transform = `translate3d(${x}px,${y}px,0)`
      b.style.clipPath = 'polygon(' + points.filter((_,i)=>i%2===0 || i===49 || i===25)
        .map(p => (p[0]-x).toFixed(1)+'px '+(p[1]-y).toFixed(1)+'px').join(',') + ')'
      renderer.draw(card,cover,W,H,light)
    } else {
      // Без WebGL сохраняем целый прямоугольник, включая углы обложки.
      const height = Math.min(h, w / aspect)
      const width = height * aspect
      const a = cols[0][0], c = cols.at(-1)[0]
      const angle = Math.atan2(c[1]-a[1], c[0]-a[0])
      b.style.width = width+'px'
      b.style.height = height+'px'
      b.style.transform = `translate3d(${x+(w-width)/2}px,${y+(h-height)/2}px,0) rotate(${angle}rad)`
      b.style.clipPath = 'none'
      cover.style.opacity = alpha
      cover.style.filter = `brightness(${light})`
    }
    b.classList.toggle('is-over', hover === index && !drag)
    b.tabIndex = index === focused ? 0 : -1
  }

  function animate(now) {
    raf = 0
    if (destroyed || !W || !H) return
    const dt = lastTime ? clamp((now-lastTime)/1000, .002, .033) : .016
    lastTime = now
    let changing = false
    if (!drag?.moved) {
      // Критически затухающая пружина остаётся плавной при смене направления.
      const k = 10.8, diff = current-goal, decay = Math.exp(-k*dt)
      const impulse = (speed + k*diff) * dt
      current = goal + (diff+impulse)*decay
      speed = (speed-k*impulse)*decay
      if (!motion || (Math.abs(goal-current)<.0006 && Math.abs(speed)<.006)) {
        current = goal
        speed = 0
      } else changing = true
    }
    const follow = motion ? 1-Math.exp(-dt*9) : 1
    tiltX += (pointerX-tiltX)*follow
    tiltY += (pointerY-tiltY)*follow
    if (Math.abs(pointerX-tiltX)+Math.abs(pointerY-tiltY)>.002) changing = true
    if (focused!==wrapIndex(Math.round(current))) {
      focused = wrapIndex(Math.round(current))
      describe(focused)
    }
    const shareFocus = host.contains(document.activeElement) && document.activeElement.matches(':focus-visible')
    buttons.forEach((card,i)=>{
      const desired = hover===i ? 1 : 0
      card.growth += (desired-card.growth)*follow
      if (Math.abs(desired-card.growth)>.005) changing = true
    })
    const center = Math.round(current)
    const span = Math.min(7,Math.floor(N/2))
    const next = []
    for (let i=0; i<Math.min(2*span+1,N); i++) {
      const slot = center + i - span
      const p = motion ? clamp((now-start-25*Math.abs(slot-center))/860,0,1) : 1
      if (p<1) changing = true
      next.push(geometry(slot, 1-Math.pow(1-p,3.8)))
    }
    const visible = new Set(next.map(c=>c.index))
    buttons.forEach(({b},i)=>{if(!visible.has(i)) b.hidden=true})
    cards = next.sort((a,b)=>a.z-b.z)
    renderer?.clear()
    cards.forEach(display)
    if (shareFocus && focused !== buttons.findIndex(c=>c.b===document.activeElement)) buttons[focused].b.focus({preventScroll:true})
    if (changing) schedule()
    else lastTime=0
  }
  function schedule() {
    if (!raf && !destroyed) raf=requestAnimationFrame(animate)
  }
  function turn(value) {
    hover=-1
    goal=value
    schedule()
  }
  function select(index) {
    let delta = index-wrapIndex(Math.round(current))
    if (Math.abs(delta)>N/2) delta -= Math.sign(delta)*N
    turn(Math.round(current)+delta)
  }
  function move(delta) { turn(Math.round(goal)+delta) }
  function wheel(delta) {
    if (drag || N<2 || !delta) return
    // Один жест трекпада может прислать десятки событий, включая инерцию.
    // Учитываем их как один шаг, независимо от скорости и размера delta.
    const now = performance.now()
    if (now - lastWheel > 180) {
      wheelDistance = 0
      wheelUsed = false
    }
    lastWheel = now
    if (wheelUsed) return
    wheelDistance += delta
    if (Math.abs(wheelDistance) < 22) return
    wheelUsed = true
    if (Math.abs(goal-current) < .25) move(Math.sign(wheelDistance))
  }
  listen(host,'pointerdown',e=>{
    if (e.button!==0 || !e.isPrimary) return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:current, time:e.timeStamp,moved:false}
  })
  listen(host,'pointermove',e=>{
    if (motion && e.pointerType==='mouse') {
      pointerX=(e.clientX-bounds.left)/bounds.width*2-1
      pointerY=(e.clientY-bounds.top)/bounds.height*2-1
      schedule()
    }
    if (!drag || drag.id!==e.pointerId || N<2) return
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y
    if (!drag.moved && Math.hypot(dx,dy)<6) return
    if (!drag.moved) {
      drag.moved=true
      drag.origin=current
      drag.anchor=Math.round(current)
      hover=-1
      host.setPointerCapture(e.pointerId)
      host.classList.add('grabbing')
    }
    drag.distance=(dx*.84 + dy)/Math.max(130,unit*.3)
    current=clamp(drag.origin + drag.distance,drag.anchor-1,drag.anchor+1)
    const elapsed=Math.max(10,e.timeStamp-drag.time)
    speed=clamp(speed*.42 + (current-drag.last)*580/elapsed, -9,9)
    drag.last=current
    drag.time=e.timeStamp
    schedule()
  })
  function release(e) {
    if (!drag || e.pointerId!==drag.id) return
    if (drag.moved) {
      const step = e.type==='pointercancel' || Math.abs(drag.distance)<.2 ? 0 : Math.sign(drag.distance)
      const target = drag.anchor + step
      // Тормозим у соседней карточки даже после резкого длинного свайпа.
      speed = Math.sign(target-current)*Math.min(Math.abs(speed),8*Math.abs(target-current))
      turn(target)
      host.classList.remove('grabbing')
    }
    drag=null
  }
  listen(window,'pointerup',release)
  listen(window,'pointercancel',release)
  listen(host,'pointerleave',()=>{pointerX=pointerY=0; schedule()})
  return {
    move, wheel, select, play:()=>play(focused),
    destroy(){
      destroyed=true
      cancelAnimationFrame(raf)
      observer.disconnect()
      abort.abort()
      renderer?.destroy()
      host.replaceChildren()
    }
  }
}

// Рендерим 24 узких сегмента на карточку, чтобы сохранить изгиб по краям.
// При недоступном WebGL остаются те же кликабельные обложки в DOM.
function createRenderer(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false})
  if (!gl) return null
  const program=gl.createProgram()
  function shader(type, source) {
    const part=gl.createShader(type)
    gl.shaderSource(part,source)
    gl.compileShader(part)
    gl.attachShader(program,part)
    gl.deleteShader(part)
  }
  shader(gl.VERTEX_SHADER,`#version 300 es
    in vec4 data;
    out vec2 uv;
    void main() {
      gl_Position=vec4(data.xy,0.,1.);
      uv=data.zw;
    }`)
  shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    uniform sampler2D cover;
    uniform vec4 mode;
    uniform vec2 crop;
    in vec2 uv;
    out vec4 pixel;
    void main() {
      vec2 p=uv-.5;
      vec2 box=vec2(mode.x,1.);
      vec2 q=(abs(p)-.5)*box+.042;
      float edge=length(max(q,0.)) + min(max(q.x,q.y),0.) - .042;
      if (edge>0.) discard;
      vec2 coord=p*crop+.5;
      vec3 color=texture(cover,coord).rgb;
      if (any(greaterThan(abs(coord-.5),vec2(.5)))) color=vec3(.055);
      float light=mode.y*(1.-.26*p.x*p.x);
      float shine=pow(max(0.,1.-abs(p.x+.33)*2.1),3.)*mode.z*.09;
      float rim=smoothstep(-.006,0.,edge);
      float aa=max(fwidth(edge),.0004);
      pixel=vec4(color*light+shine+rim*.025,mode.w*smoothstep(0.,aa,-edge));
    }`)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) { gl.deleteProgram(program);return null }
  gl.useProgram(program)
  const buffer=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  const attr=gl.getAttribLocation(program,'data')
  gl.enableVertexAttribArray(attr)
  gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0)
  const mode=gl.getUniformLocation(program,'mode'), crop=gl.getUniformLocation(program,'crop')
  const textures=new Map()
  const data=new Float32Array(50*4)
  gl.enable(gl.BLEND)
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  const small=document.createElement('canvas'), ctx=small.getContext('2d')
  return {
    clear() {
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT)
    },
    texture(id,image) {
      const tex=gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D,tex)
      const ratio=Math.min(1,896/Math.max(image.naturalWidth,image.naturalHeight))
      small.width=Math.round(image.naturalWidth*ratio)
      small.height=Math.round(image.naturalHeight*ratio)
      ctx.drawImage(image,0,0,small.width,small.height)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,small)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
      gl.generateMipmap(gl.TEXTURE_2D)
      textures.set(id,tex)
    },
    draw(card,cover,width,height,light) {
      const {cols,index,aspect,alpha,depth}=card
      const tex=textures.get(index)
      if (!tex) return
      let i=0
      for (let n=0;n<cols.length;n++) for (let j=0;j<2;j++) {
        const [x,y]=cols[n][j]
        data[i++]=2*x/width-1
        data[i++]=1-2*y/height
        data[i++]=n/(cols.length-1)
        data[i++]=j
      }
      const ratio=cover.naturalWidth/cover.naturalHeight
      gl.bindTexture(gl.TEXTURE_2D,tex)
      gl.uniform4f(mode,aspect,light,depth,alpha)
      // Shorts помещаются целиком даже при резервной обложке другого размера.
      // У горизонтальных hqdefault (4:3) убираем только полосы сверху и снизу.
      const fit = aspect < 1 ? Math.max : Math.min
      gl.uniform2f(crop,fit(1,aspect/ratio),fit(1,ratio/aspect))
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW)
      gl.drawArrays(gl.TRIANGLE_STRIP,0,50)
    },
    destroy(){
      textures.forEach(t=>gl.deleteTexture(t))
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}
