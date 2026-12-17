import { ticketPanel } from './tickets.js'
import { grid } from './grid.js'
import { bodyCamera } from './bodycam.js'
import { flashlight } from './flashlight.js'
import { encounters } from './encounters.js'
import * as T from './assets/three.module.min.js'
import { $, pad, prefs, show, save } from './menu.js'
import { audioState } from './soundscape.js'
import { audio, sound, tension } from './audio.js'
import { passenger } from './passenger.js'
import { station } from './station.js'
import { atlas, texture, V, mesh, group } from './geometry.js'
import { infected } from './actors.js'
import { emitter, brassEffects } from './arsenal.js'
import { handling } from './handling.js'
import * as G from './survival.js'

const canvas = $('world'),
  scene = new T.Scene(),
  rig = group(scene),
  cam = new T.PerspectiveCamera(72, 1, 0.035, 75)
rig.add(cam)
let stalker,
  actionFX,
  arcGrid,
  showTickets,
  renderer,
  cameraFX,
  s,
  session,
  stage,
  crowd,
  device,
  held,
  torch,
  flash,
  shock,
  panels,
  aimDot,
  vrMask
let yaw = 0,
  pitch = 0,
  trigger = false,
  looking = false,
  turnReady = true,
  last = 0,
  shown = '',
  vx = 0,
  vz = 0,
  walking = false
const keys = new Set(),
  hands = {},
  forward = V(),
  eye = V(),
  ray = V(),
  origin = V(),
  up = V(0, 1, 0)
const playing = () => s?.mode === 'playing'
function resize() {
  if (!renderer || session) return
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio))
  renderer.setSize(innerWidth, innerHeight, false)
  if (s && !playing()) renderer.render(scene, cam)
}
addEventListener('resize', resize)
function billboard(w, h, width, height) {
  const map = texture(width, height, () => {})
  const m = mesh(
    scene,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false }),
  )
  m.renderOrder = 9
  return (x, y, z, lines) => {
    m.visible = !!lines
    if (!lines) return
    m.position.set(x, y, z)
    // Follow the headset's up vector when looking straight up or down.
    m.up.set(0, 1, 0).applyQuaternion(cam.getWorldQuaternion(new T.Quaternion()))
    m.lookAt(eye)
    const key = lines.join('|')
    if (key === m.name) return
    m.name = key
    const c = map.image.getContext('2d')
    c.clearRect(0, 0, width, height)
    const inset = lines.length === 1 ? height * 0.29 : 0
    c.fillStyle = '#051215c8'
    c.fillRect(0, inset, width, height - 2 * inset)
    c.fillStyle = '#ed3d25'
    c.fillRect(0, inset, width, 5)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    lines.forEach((l, i) => {
      c.fillStyle = i ? '#f4fcfc' : '#8dfff4'
      c.font = 'bold ' + Math.floor((height / Math.max(3, lines.length + 1)) * 0.76) + 'px Inter, sans-serif'
      c.fillText(l, width / 2, (height * (i + 1)) / (lines.length + 1), width * 0.94)
    })
    map.needsUpdate = true
  }
}
async function init() {
  const [
    decay,
    outfit,
    velvet,
    film,
    faces,
    tatters,
    rain,
    annex,
    west,
    salvage,
    fieldwear,
    exchange,
    masks,
    patrol,
    clinic,
    patients,
    nightshift,
    platform,
    crew,
    rescue,
    drowned,
    flood,
  ] = await Promise.all([
    atlas('derelict'),
    atlas('alloy'),
    atlas('velvet'),
    new T.TextureLoader().loadAsync('./assets/reel.webp'),
    new T.TextureLoader().loadAsync('./assets/infected.webp'),
    new T.TextureLoader().loadAsync('./assets/tatters.webp'),
    atlas('rain'),
    atlas('annex'),
    atlas('west'),
    new T.TextureLoader().loadAsync('./assets/salvage.webp'),
    atlas('fieldwear'),
    atlas('exchange'),
    atlas('porcelain'),
    atlas('patrol'),
    atlas('clinic'),
    new T.TextureLoader().loadAsync('./assets/patients.webp'),
    atlas('nightshift'),
    atlas('platform'),
    new T.TextureLoader().loadAsync('./assets/crew.webp'),
    atlas('rescue'),
    new T.TextureLoader().loadAsync('./assets/drowned.webp'),
    atlas('flood'),
    document.fonts.load('24px Anton'),
  ])
  renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  cameraFX = bodyCamera(renderer)
  renderer.xr.enabled = true
  renderer.xr.setReferenceSpaceType('local-floor')
  resize()
  film.colorSpace = T.SRGBColorSpace
  const mats = [decay[1], decay[3], decay[2], decay[0]]
  for (const t of decay) t.wrapS = t.wrapT = T.MirroredRepeatWrapping
  salvage.colorSpace = T.SRGBColorSpace
  salvage.anisotropy = 4
  const quarter = salvage.image.width / 2 - 6
  outfit.wear = texture(quarter, quarter, (c) =>
    c.drawImage(salvage.image, 3, 3, quarter, quarter, 0, 0, quarter, quarter),
  )
  outfit.wear.wrapS = outfit.wear.wrapT = T.MirroredRepeatWrapping
  outfit.wear.anisotropy = 8
  for (const t of patrol) t.wrapS = t.wrapT = T.MirroredRepeatWrapping
  outfit.field = fieldwear
  for (const t of nightshift) {
    t.wrapS = t.wrapT = T.MirroredRepeatWrapping
    t.anisotropy = 8
  }
  outfit.flood = flood
  outfit.rescue = rescue
  for (const map of [...rescue, ...flood]) {
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping
    map.anisotropy = 8
  }
  outfit.nightshift = nightshift
  outfit.platform = platform
  outfit.patrol = patrol
  outfit.palms = [new T.Vector3(100, 100, 100), new T.Vector3(100, 100, 100)]
  outfit.environment = { value: null }
  stage = station(scene, mats, outfit, velvet, film, rain, annex, west, faces, decay, exchange, clinic)
  // The architecture is already batched by material. Only opaque scenery
  // casts a flashlight shadow. Keep controller props clear of the beam.
  scene.traverse((obj) => {
    if (obj.isMesh && obj.material.isMeshPhongMaterial && !obj.material.transparent) {
      obj.castShadow = !obj.userData.smallDebris
      obj.receiveShadow = true
    }
  })
  // Capture the empty concourse just once, before XR starts. A shared probe
  // gives the worn edges real station reflections without extra stereo passes.
  const roomProbe = new T.WebGLCubeRenderTarget(128, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const probe = new T.CubeCamera(0.1, 28, roomProbe)
  probe.position.set(0, 1.6, 5)
  probe.update(renderer, scene)
  outfit.environment.value = roomProbe.texture

  crowd = infected(
    scene,
    faces,
    tatters,
    salvage,
    masks,
    patrol[3],
    patients,
    nightshift,
    crew,
    rescue,
    drowned,
  )
  actionFX = encounters(scene)
  arcGrid = grid(scene, outfit.wear)
  showTickets = ticketPanel(scene, $('hud'), pick)
  stalker = passenger(scene, velvet[0])
  device = emitter(scene, mats, outfit)
  brass = brassEffects(scene, outfit)
  held = handling(scene, device, outfit)
  torch = flashlight(scene, renderer, outfit)
  flash = new T.PointLight(0xffb66a, 0, 3)
  scene.add(flash)
  shock = mesh(
    scene,
    new T.TorusGeometry(1, 0.019, 6, 80),
    new T.MeshBasicMaterial({ color: 0x7cffff, transparent: true }),
  )
  shock.rotation.x = Math.PI / 2
  aimDot = mesh(
    scene,
    new T.SphereGeometry(0.012, 8, 6),
    new T.MeshBasicMaterial({ color: 0x8effff, depthTest: false }),
  )
  aimDot.renderOrder = 5
  panels = [billboard(0.264, 0.105, 640, 234), billboard(1.17, 0.35, 1024, 310)]
  const mask = texture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 43, 128, 128, 128)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'black')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  })
  vrMask = mesh(
    scene,
    new T.PlaneGeometry(2.4, 2.4),
    new T.MeshBasicMaterial({ map: mask, transparent: true, depthTest: false, depthWrite: false }),
  )
  vrMask.renderOrder = 7
  for (let i = 0; i < 2; i++) {
    const hand = renderer.xr.getController(i)
    const grip = renderer.xr.getControllerGrip(i)
    rig.add(hand, grip)
    hand.addEventListener('connected', (e) => {
      hands[e.data.handedness] = { hand, grip, source: e.data, buttons: [], squeeze: false }
    })
    hand.addEventListener('disconnected', (e) => {
      delete hands[e.data.handedness]
      if (e.data.handedness === 'right') trigger = false
      held.cancel()
    })
    hand.addEventListener('selectstart', (e) => {
      if (!s) return
      if (!playing()) {
        if (e.data.handedness === 'right') resume()
        return
      }
      if (s.roll?.phase === 'held') return
      if (picking()) {
        // Ignore rapid follow-up shots while the new tickets appear.
        if (s.rest <= 9.45) pick(e.data.handedness === 'left' ? 0 : 1)
        return
      }
      if (e.data.handedness === 'left') G.pulse(s)
      else {
        trigger = true
        fire()
      }
    })
    hand.addEventListener('selectend', (e) => {
      if (e.data.handedness === 'right') trigger = false
    })
    hand.addEventListener('squeezestart', (e) => {
      const side = e.data.handedness
      if (hands[side]) hands[side].squeeze = true
      if (!playing()) return
      if (s.roll?.phase === 'ready' && s.roll.offer) {
        if (G.grabPrize(s, side)) {
          held.cancel()
          trigger = false
          hands[side]?.source.gamepad?.hapticActuators?.[0]?.pulse(0.48, 85)
        }
        return
      }
      if (side === 'right' && s.roll?.phase !== 'held') G.use(s)
    })
    hand.addEventListener('squeezeend', (e) => {
      const side = e.data.handedness
      if (hands[side]) hands[side].squeeze = false
      if (playing() && s.roll?.side === side) G.releasePrize(s)
    })
  }
  renderer.setAnimationLoop(frame)
}
let particles, brass
function sparks(pos) {
  if (!particles) {
    const geo = new T.BufferGeometry()
    const pts = new Float32Array(60)
    geo.setAttribute('position', new T.BufferAttribute(pts, 3))
    particles = new T.Points(
      geo,
      new T.PointsMaterial({
        color: 0xffdc78,
        size: 0.032,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    )
    particles.frustumCulled = false
    scene.add(particles)
  }
  particles.position.copy(pos)
  particles.userData.vel = Array.from({ length: 20 }, () =>
    V(Math.random() - 0.5, Math.random() - 0.23, Math.random() - 0.5).multiplyScalar(4),
  )
}
let building
const ready = () => (building ??= init())
function picking() {
  return playing() && !!s.choice && !s.mobs.length && s.roll?.phase !== 'held'
}
function pick(i) {
  if (!picking() || !G.redeem(s, i)) return
  trigger = false
  if (session) hands[i ? 'right' : 'left']?.source.gamepad?.hapticActuators?.[0]?.pulse(0.31, 75)
}
function reset() {
  s = G.create(emit)
  s.manualMagazines = !!session
  s.light = session ? 'wrist' : 'head'
  s.jumps = prefs.jumps
  held.reset(s)
  brass.reset()
  cameraFX.reset()
  yaw = pitch = vx = vz = 0
  trigger = false
  cancelMouse()
  keys.clear()
  turnReady = true
  shown = ''
  cam.rotation.set(0, 0, 0)
  cam.position.set(0, session ? 0 : 1.62, 0)
  rig.rotation.y = 0
  rig.position.set(s.p.x, 0, s.p.z)
  shock.visible = false
  $('menu').hidden = true
  $('hud').hidden = !!session
  audio()
  sound('round')
}
function home() {
  if (session) {
    session.end()
    return
  }
  s = null
  shown = ''
  audio(false)
  cancelMouse()
  $('panel').close()
  $('hud').hidden = true
  $('menu').hidden = false
  $('wound').style.opacity = 0
  resize()
}
function fail(e) {
  console.error(e)
  show(
    'Unable to start',
    '<p>Check that hardware acceleration and WebGL 2 are available, then reload the page.</p>',
  )
}
$('start').onclick = async () => {
  try {
    audio()
    await ready()
    reset()
  } catch (e) {
    audio(false)
    fail(e)
  }
}
$('sound').onclick = () => {
  prefs.sound = !prefs.sound
  save()
  if (prefs.sound) {
    audio()
    sound('switch')
  } else audio(false)
}
$('vr').onclick = async () => {
  if (!navigator.xr || !(await navigator.xr.isSessionSupported('immersive-vr').catch(() => false))) {
    show(
      'Enter VR',
      '<p>Open the game over HTTPS in a WebXR headset browser, or connect a PC VR headset and open this local preview in a WebXR browser.</p><p>Use both tracked controllers. Left stick moves, right stick turns, right trigger fires. Hold left grip at the front to steady the gun. Press B to pause.</p>',
      [['Play on desktop', () => $('start').click()]],
    )
    return
  }
  try {
    audio()
    const xr = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] })
    session = xr
    xr.addEventListener('end', () => {
      session = null
      home()
    })
    xr.addEventListener('visibilitychange', () => {
      if (xr.visibilityState !== 'visible' && playing()) pause()
    })
    await ready()
    await renderer.xr.setSession(xr)
    reset()
  } catch (e) {
    if (session) await session.end().catch(() => {})
    audio(false)
    show(
      'VR unavailable',
      '<p>Could not start a session. Check your headset connection, floor tracking and browser permissions.</p>',
    )
  }
}
function switchLight() {
  if (!playing()) return
  s.light = s.light === 'wrist' ? 'head' : s.light === 'head' ? 'off' : session ? 'wrist' : 'head'
  sound('switch')
  if (session) hands.right?.source.gamepad?.hapticActuators?.[0]?.pulse(0.18, 44)
}
function resume() {
  if (!s) return
  if (s.mode !== 'paused') {
    reset()
    return
  }
  s.mode = 'playing'
  shown = ''
  audio()
}
function pause() {
  if (!s) return
  if (s.mode === 'paused') {
    $('panel').close()
    resume()
  } else if (playing()) {
    s.mode = 'paused'
    status()
  }
}
function title() {
  return { lost: 'Signal lost', escaped: 'Evacuated', paused: 'Paused' }[s.mode]
}
function status() {
  if (s.mode === shown) return
  shown = s.mode
  if (playing()) return
  keys.clear()
  trigger = false
  audio(false)
  if (session) return
  cancelMouse()
  $('hud').hidden = true
  show(
    title(),
    '<p>Round ' +
      pad(s.round) +
      ' &nbsp; / &nbsp; ' +
      s.kills +
      ' kills &nbsp; / &nbsp; ' +
      Math.floor(s.time) +
      's survived</p><p>' +
      s.score.toLocaleString('en-US') +
      ' points &nbsp; / &nbsp; Best streak ' +
      s.longest +
      ' &nbsp; / &nbsp; ' +
      s.bosses +
      ' bosses</p>' +
      (s.perks.length ? '<p>Perks   •   ' + s.perks.map((k) => G.tickets[k].name).join(' / ') + '</p>' : '') +
      (s.mode === 'paused'
        ? '<p>Move with WASD. Left-click to fire. Drag with either mouse button to look. L toggles your flashlight. C switches the body camera. Q turns 180°. E interacts. R reloads. Space triggers a shockwave.</p>'
        : ''),
    [
      [s.mode === 'paused' ? 'Resume' : 'Play again', resume],
      ['Main menu', home],
    ],
    false,
  )
}
addEventListener('keydown', (e) => {
  if (e.repeat) return
  if (e.code === 'KeyF') {
    $('full').click()
    return
  }
  if (!s || session) return
  if (e.code === 'KeyP' || e.code === 'Escape') {
    e.preventDefault()
    pause()
    return
  }
  if (!playing()) return
  keys.add(e.code)
  if (e.code === 'KeyL') switchLight()
  if (e.code === 'KeyC') {
    prefs.bodycam = !prefs.bodycam
    save()
  }
  if (e.code === 'Digit1' || e.code === 'Digit2') pick(e.code === 'Digit2' ? 1 : 0)
  if (e.code === 'Enter') G.rush(s)
  if (e.code === 'KeyX') G.swap(s)
  if (e.code === 'KeyQ') {
    yaw += Math.PI
    pitch = 0
  }
  if (e.code === 'KeyR') G.reload(s)
  if (e.code === 'Space') {
    e.preventDefault()
    G.pulse(s)
  }
  if (e.code === 'KeyE') G.use(s)
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('blur', () => {
  if (playing() && !session) pause()
})
// Wait for release to distinguish a shot from the start of a look gesture.
const dragPixels = 5,
  clickMs = 350
let leftPress = null,
  rightHeld = false
function syncMouseLook() {
  looking = rightHeld || !!leftPress?.dragging
  canvas.style.cursor = looking ? 'none' : ''
}
function cancelMouse() {
  leftPress = null
  rightHeld = false
  syncMouseLook()
}
canvas.addEventListener('contextmenu', (e) => e.preventDefault())
canvas.addEventListener('pointerdown', (e) => {
  if (playing() && !session && e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('mousedown', (e) => {
  if (!playing() || session) return
  if (e.button === 0) leftPress = { x: e.clientX, y: e.clientY, time: e.timeStamp, dragging: false }
  else if (e.button === 2) rightHeld = true
  else return
  e.preventDefault()
  syncMouseLook()
})
addEventListener('mouseup', (e) => {
  if (session) return
  if (e.button === 0 && leftPress) {
    const { x, y, time, dragging } = leftPress
    leftPress = null
    if (!dragging && e.timeStamp - time <= clickMs && Math.hypot(e.clientX - x, e.clientY - y) < dragPixels)
      fire()
  }
  if (e.button === 2) rightHeld = false
  syncMouseLook()
})
canvas.addEventListener('pointercancel', cancelMouse)
canvas.addEventListener('lostpointercapture', cancelMouse)
addEventListener('mousemove', (e) => {
  if (!playing() || session) return
  let dx = e.movementX,
    dy = e.movementY
  if (leftPress && !leftPress.dragging) {
    const x = e.clientX - leftPress.x,
      y = e.clientY - leftPress.y
    if (Math.hypot(x, y) >= dragPixels) {
      leftPress.dragging = true
      // Include the initial few pixels exactly once. Right drag already applied them.
      if (!rightHeld) {
        dx = x
        dy = y
      }
      syncMouseLook()
    }
  }
  if (!looking) return
  yaw -= dx * 0.000055 * prefs.sensitivity
  pitch = T.MathUtils.clamp(pitch - dy * 0.00004 * prefs.sensitivity, -1.42, 1.42)
})
function emit(type, p) {
  if (type === 'teleport') {
    // Move the tracking origin immediately so the next room-scale delta does not undo the jump.
    const offset = cam.position.clone().applyAxisAngle(up, yaw)
    rig.position.set(p.x - offset.x, 0, p.z - offset.z)
    rig.updateMatrixWorld(true)
    sound('pulse')
    return
  }
  const delta = p ? V(p.x - eye.x, 0, p.z - eye.z) : V()
  sound(
    type === 'fire' && s.gun !== 'arc' ? s.gun : type,
    delta.normalize().dot(V().crossVectors(forward, up)),
    p,
  )
  if (
    [
      'discharge',
      'jolt',
      'undertowRush',
      'clothRush',
      'splashDown',
      'screech',
      'glass',
      'sitUp',
      'congregation',
      'drawer',
      'dive',
      'landing',
      'shutter',
      'locker',
      'lastTrain',
      'stowaway',
      'scatter',
      'revive',
      'surface',
      'drum',
      'rattleBars',
      'deadAir',
    ].includes(type) &&
    session
  ) {
    for (const controller of Object.values(hands))
      controller.source.gamepad?.hapticActuators?.[0]?.pulse(0.39, 88)
  }
  if (type === 'fire') {
    sparks(V(p.x, p.y, p.z))
    brass.eject(device.root)
  } else if (type === 'pulse') shock.position.set(p.x, 0.54, p.z)
  else if (type === 'clear') trigger = false
  if (['fire', 'hurt', 'pulse', 'pickup', 'film', 'whistle', 'draw', 'reward', 'claim'].includes(type)) {
    const pad = hands[type === 'pulse' ? 'left' : 'right']?.source.gamepad
    pad?.hapticActuators?.[0]?.pulse(
      type === 'fire' ? 0.32 : ['draw', 'reward', 'claim'].includes(type) ? 0.37 : 0.8,
      type === 'fire' ? 48 : 135,
    )
  }
}
function pose() {
  rig.rotation.y = yaw
  if (!session) cam.rotation.x = pitch
  rig.updateMatrixWorld(true)
  cam.getWorldPosition(eye)
  cam.getWorldDirection(forward)
  const h = session && hands.right?.hand
  if (h?.visible) {
    h.getWorldPosition(origin)
    h.getWorldDirection(ray).negate()
    held.aim(hands, origin, ray)
  } else {
    origin.copy(eye)
    ray.copy(forward)
  }
}
function fire() {
  if (
    playing() &&
    (!session || (!held.stowed && hands.right?.hand.visible && !['seating', 'removing'].includes(held.mode)))
  ) {
    pose()
    G.shoot(s, origin, ray)
  }
}
const axis = (v) => (Math.abs(v || 0) < 0.16 ? 0 : v)
function input() {
  vx = vz = 0
  if (session) {
    const left = hands.left?.source.gamepad,
      right = hands.right?.source.gamepad
    vx = axis(left?.axes.at(-2))
    vz = axis(left?.axes.at(-1))
    const turn = axis(right?.axes.at(-2))
    if (Math.abs(turn) < 0.3) turnReady = true
    if (playing() && Math.abs(turn) > 0.7 && turnReady) {
      yaw -= (Math.sign(turn) * prefs.snap * Math.PI) / 180
      turnReady = false
    }
    const rush = left?.buttons[5]?.pressed
    if (rush && !hands.left.buttons[5]) G.rush(s)
    if (hands.left) hands.left.buttons[5] = rush
    const a = right?.buttons[4]?.pressed
    if (a && !hands.right.buttons[4] && playing()) G.reload(s)
    if (hands.right) hands.right.buttons[4] = a
    const swap = left?.buttons[4]?.pressed
    if (swap && !hands.left.buttons[4] && playing()) G.swap(s)
    if (hands.left) hands.left.buttons[4] = swap
    const click = right?.buttons[3]?.pressed
    if (click && !hands.right.buttons[3]) switchLight()
    if (hands.right) hands.right.buttons[3] = click
    const back = right?.buttons[5]?.pressed
    if (back && !hands.right.buttons[5]) {
      if (playing()) pause()
      else session.end()
    }
    if (hands.right) hands.right.buttons[5] = back
  } else {
    vx = Number(keys.has('KeyD')) - Number(keys.has('KeyA'))
    vz = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'))
  }
  walking = !!(vx || vz)
}
function step(dt) {
  if (!playing()) return
  if (!session) yaw += (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))) * dt * 2.6
  const speed = (dt * 2.95 * prefs.speed) / 100 / Math.max(1, Math.hypot(vx, vz))
  const theta = session ? Math.atan2(-forward.x, -forward.z) : yaw
  G.move(
    s,
    s.p,
    (vx * Math.cos(theta) + vz * Math.sin(theta)) * speed,
    (vz * Math.cos(theta) - vx * Math.sin(theta)) * speed,
  )
  const local = cam.position.clone().applyAxisAngle(up, yaw)
  rig.position.set(s.p.x - local.x, 0, s.p.z - local.z)
  Object.assign(s.view, { x: forward.x, y: forward.y, z: forward.z, height: eye.y })
  G.tick(s, dt)
  if (trigger && !s.fire && !s.reload) fire()
}
function draw() {
  if (!s) return
  const drift = session ? 0 : cameraFX.pose(cam, s, yaw, walking, prefs.bodycam)
  pose()
  status()
  if (prefs.best < s.round || prefs.high < s.score) {
    prefs.high = Math.max(s.score, prefs.high)
    prefs.best = Math.max(prefs.best, s.round)
    save()
  }
  const t = s.time,
    recoil = Math.max(0, s.blast - 0.07),
    charge = Math.sin((s.reload / 1.28) * Math.PI)
  tension(s, forward, eye)
  stage(s, cam, device.root)
  crowd(s, eye)
  stalker(s, eye)
  actionFX(s, eye)
  arcGrid(s, eye)
  const obj = device.root
  obj.position.copy(origin)
  obj.visible = !session || !!hands.right?.hand.visible
  if (session && hands.right?.hand.visible) obj.quaternion.copy(held.rotation)
  else {
    cam.getWorldQuaternion(obj.quaternion)
    obj.translateX(0.17)
    obj.translateY(-0.17 - charge * 0.09 + Math.sin(t * 2) * 0.003)
    obj.translateZ(-0.385)
    obj.rotateY(0.16 - drift)
    obj.rotateZ(drift * 0.55)
    obj.rotateX(0.106)
  }
  const contact = G.trace(s, origin, ray)
  const tuck = session ? 1 : Math.min(1, Math.max(0.37, contact.length / 0.68))
  if (!session) obj.position.lerp(eye, 1 - tuck)
  obj.scale.setScalar(session ? 0.66 : 0.78 * tuck)
  if (session) {
    // Keep the controller's targeting ray above the silhouette of the prop.
    obj.translateY(-0.063)
  }
  const kick = recoil * (1 - held.blend * 0.56)
  obj.translateZ(kick * 0.26)
  obj.rotateX(kick * 0.74 - charge * (session ? 0.23 : 0.85))
  device.update(s, recoil, charge)
  brass.update(s.time)
  held.draw(s, hands, trigger, eye, forward)
  torch(s, hands, held, eye, forward, cam)
  if (session) {
    const b = s.beam
    const facing = forward.dot(b.direction)
    s.meterDistance = facing < 0.55 ? 8 : G.trace(s, b.source, b.direction).length
  }
  flash.position.copy(obj.localToWorld(device.tip()))
  flash.intensity = recoil * 6
  const zap = s.zaps.at(-1)
  if (zap && zap.kind !== 'rebound' && zap.age < 0.4 && !s.fright && !s.visitor && recoil < 0.07) {
    flash.position.copy(zap.o)
    flash.position.y += 0.3
    flash.color.setHex(zap.kind === 'discharge' ? 0x87e6ff : 0xff7833)
    flash.intensity = 4.5 * (1 - zap.age / 0.4) ** 2
  } else if (s.visitor && !recoil) {
    const h = s.visitor,
      angle = Math.atan2(s.p.x - h.x, s.p.z - h.z) + 1.09 * h.side
    flash.position.set(h.x + Math.sin(angle) * 0.83, eye.y + 0.25, h.z + Math.cos(angle) * 0.83)
    flash.color.setHex(h.phase === 'cry' ? 0xff421e : 0x95cbff)
    flash.intensity = s.dread * (h.phase === 'cry' ? 1.35 : 0.68)
  } else if (s.fright?.age >= 0 && !recoil) {
    const m = s.fright
    const rim = m.side * 0.56
    flash.position.set(
      m.x - 0.48 * m.fx - rim * m.fz,
      eye.y + (m.kind === 0 ? -0.37 : m.kind === 1 ? 0.12 : 0.52),
      m.z - 0.48 * m.fz + rim * m.fx,
    )
    flash.color.setHex(m.kind === 2 ? 0x8bbaff : m.kind === 1 ? 0xff542e : 0xffad67)
    if (m.kind >= 10) {
      const call = m.kind === 10
      const decay = 1 - (m.fade || 0)
      const peak = Math.exp(-((m.charge - 0.358) ** 2) * 39)
      flash.position.y = call ? 1.92 - 0.43 * m.unfold : 0.47 + 1.17 * m.pivotUp
      flash.color.setHex(call ? (m.phase === 'rush' ? 0xff9253 : 0xd2f6ff) : 0xb8c8ea)
      flash.intensity = (0.22 + 0.69 * m.reveal + 1.28 * peak) * decay
    } else if (m.kind >= 8) {
      flash.position.y = eye.y - 0.24 - 0.37 * (1 - m.unfold)
      flash.color.setHex(m.kind === 8 ? 0xccdfed : 0xff934d)
      const hit = m.cue == null ? 0 : Math.exp(-((m.age - m.cue - (m.kind === 8 ? 0.93 : 0.75)) ** 2) * 46)
      flash.intensity = (0.128 + 0.24 * m.reveal + 0.58 * m.unfold + hit * 1.21) * (1 - (m.fade || 0))
    } else if (m.kind >= 6) {
      flash.color.setHex(m.kind === 6 ? 0x9cccea : 0xff573a)
      const peak = m.kind === 6 ? 0.83 : 1.33
      const glow = Math.exp(-((m.age - peak) ** 2) * 37)
      flash.intensity = (0.22 + 0.31 * m.reveal + 1.16 * glow) * (1 - (m.fade || 0))
      if (m.kind === 6) flash.position.y = m.y + 0.17
    } else if (m.kind === 5) {
      flash.color.setHex(0xc0e6f7)
      flash.intensity = (m.burst ? 1.13 : 0.28 + 0.34 * m.reveal) * (1 - (m.fade || 0))
    } else flash.intensity = 0.94 * Math.sin(Math.min(1, m.age / 1.09) * Math.PI) ** 2
  } else if (!recoil) {
    // A little reflected light from the wrist lamp keeps the gloves readable.
    flash.position.copy(eye).addScaledVector(forward, 0.08)
    flash.position.y += 0.17
    flash.color.setHex(s.light === 'off' ? 0x8dbacb : 0xb9d6e3)
    flash.intensity = s.light === 'off' ? 0.059 : session ? 0.56 : 0.35
  } else flash.color.setHex(0xffb66a)
  if (particles) {
    particles.visible = s.blast > 0
    const elapsed = 0.205 - s.blast
    const a = particles.geometry.attributes.position
    particles.userData.vel.forEach((v, i) =>
      a.setXYZ(i, v.x * elapsed, v.y * elapsed - 6 * elapsed * elapsed, v.z * elapsed),
    )
    a.needsUpdate = true
    particles.material.opacity = s.blast * 4.8
  }
  shock.visible = s.pulseFx > 0
  shock.scale.setScalar(0.1 + (0.65 - s.pulseFx) * 7.5)
  shock.material.opacity = s.pulseFx * 1.45
  const choosing = picking() && s.rest <= 9.45
  showTickets(s, !!session, cam, eye, forward, choosing)
  const boss = s.mobs.find((m) => m.boss)
  const a = G.nearby(s)
  const rush = s.rest ? (session ? 'Y' : 'Enter') + ' • Call early  +' + Math.ceil(s.rest) * 50 : ''
  const statusEffects = Object.entries(s.effects)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({
      color: '#' + G.powers[k].color.toString(16).padStart(6, '0'),
      text: G.powers[k].name + ' ' + Math.ceil(v) + 's',
    }))
  if (s.rewind) statusEffects.push({ color: '#ffe0a1', text: 'Extra life' })
  else if (s.film.length < 3 && s.film.length > 0)
    statusEffects.push({ color: '#ffe0a1', text: 'Film ' + s.film.length + '/3' })
  const danger = s.warning && Math.hypot(s.warning.x - s.p.x, s.warning.z - s.p.z) < s.warning.radius
  const last = !s.pending && s.mobs.length === 1 ? s.mobs[0] : null
  const angle = last
    ? Math.atan2(
        (last.x - s.p.x) * -forward.z + (last.z - s.p.z) * forward.x,
        (last.x - s.p.x) * forward.x + (last.z - s.p.z) * forward.z,
      )
    : 0
  const locate =
    last && Math.hypot(last.x - s.p.x, last.z - s.p.z) > 3
      ? 'Last infected • ' +
        G.room(last) +
        ' • ' +
        (Math.abs(angle) > 2.5 ? 'Behind' : angle > 0.4 ? 'Right' : angle < -0.4 ? 'Left' : 'Ahead')
      : ''
  const vrHint = session
    ? s.time < 4 && held.mode === 'free'
      ? 'Aim light with left hand  •  Click right stick to switch'
      : held.hint(s)
    : ''
  const ghostSide =
    s.haunt && ((s.haunt.z - s.p.z) * forward.x - (s.haunt.x - s.p.x) * forward.z > 0 ? 'Right' : 'Left')
  const offer = session && s.roll
  const prizeHint =
    offer?.phase === 'held'
      ? 'Release grip to equip ' + G.guns[offer.id].name
      : offer?.phase === 'ready'
        ? (offer.near?.left || offer.near?.right ? 'Squeeze grip • ' : 'Reach for ') + G.guns[offer.id].name
        : ''
  const crowded = s.mobs.some((m) => !m.hunt && Math.hypot(m.x - s.p.x, m.z - s.p.z) < 1.6)
  const overhead = s.mobs.find(
    (m) => m.hunt?.phase === 'coil' || (m.hunt?.phase === 'crawl' && m.hunt.clock > 1.25 && m.hunt.clock < 3),
  )
  const tip =
    overhead && s.time < 16 && !s.roll && !s.timer && !crowded
      ? (overhead.hunt.side ? 'On the wall' : 'On the ceiling') + '  •  Hold the light on it'
      : ''
  const coilTip =
    contact.coil == null
      ? ''
      : s.timer
        ? s.msg
        : s.coilTimers[contact.coil]
          ? 'Arc trap   •   Charging ' + Math.ceil(s.coilTimers[contact.coil]) + 's'
          : 'Shoot arc trap   •   ' + G.coilCount(s, contact.coil) + ' in range'
  const msg =
    (s.visitor?.phase === 'cry' ||
      s.roomShock ||
      s.fright?.age >= 0 ||
      (crowded && !s.roll && !s.haunt && !s.timer)) &&
    !danger &&
    s.ammo &&
    (!session || held.mode === 'free' || held.mode === 'braced')
      ? ''
      : danger
        ? 'Move out of the red circle!'
        : prizeHint
          ? prizeHint
          : a && G.boxes[a.key] && s.roll && (s.ammo || !session)
            ? (a.lock ? '' : session ? 'RIGHT GRIP  ·  ' : '[E]  ') + a.label
            : s.haunt && (s.ammo || !session)
              ? (s.haunt.focus > 0
                  ? 'Hold your gaze  •  ' + Math.floor(s.haunt.focus * 100) + '%'
                  : 'Face the ghost  •  ' + ghostSide) + '   /   +100 scrap'
              : vrHint && (!s.ammo || ['carrying', 'removing', 'seating'].includes(held.mode))
                ? vrHint
                : coilTip || tip
                  ? coilTip || tip
                  : s.timer
                    ? s.msg
                    : a && (!G.boxes[a.key] || s.time >= 7.5 || s.draws)
                      ? (a.lock ? '' : session ? 'RIGHT GRIP  ·  ' : '[E]  ') + a.label
                      : vrHint ||
                        locate ||
                        (s.time > 5 &&
                        s.time < 7.5 &&
                        !s.coilTimers.some(Boolean) &&
                        s.round === 1 &&
                        G.room(s.p) === 'Platform 04'
                          ? 'Shoot a blue trap when infected get close'
                          : '') ||
                        (!session && s.time < 5 && !s.kills
                          ? 'Left click • Fire  /  Left drag • Look  /  L • Light'
                          : '')
  const round = 'ROUND ' + pad(s.round),
    ammo = s.effects.surge ? '∞' : s.reload ? 'RELOADING' : pad(s.ammo) + ' / ' + s.capacity,
    wave = s.shock ? 'PULSE ' + Math.ceil(s.shock) + 's' : 'PULSE READY'
  const remaining = (s.rest ? 'Intermission' : s.pending + s.mobs.length + ' infected') + ' • ' + G.room(s.p)
  aimDot.visible = !!session && playing() && obj.visible && !held.stowed
  vrMask.visible = !!session && (s.hurt > 0 || (prefs.comfort && walking && playing()))
  if (session) {
    aimDot.position.copy(origin).addScaledVector(ray, contact.length - 0.02)
    aimDot.material.color.setHex(
      s.critical ? 0xffdd44 : contact.target ? 0xff5222 : contact.coil != null ? 0xffe16f : 0x73ffff,
    )
    aimDot.scale.setScalar(Math.max(0.6, contact.length * 0.36))
    vrMask.position.copy(eye).addScaledVector(forward, 0.79)
    cam.getWorldQuaternion(vrMask.quaternion)
    vrMask.material.color.setHex(s.hurt ? 0xb91a09 : 0x000000)
    vrMask.material.opacity = s.hurt || 0.7
    const wrist = hands.left?.hand
    const rightAxis = V(1, 0, 0).applyQuaternion(cam.getWorldQuaternion(new T.Quaternion()))
    const vertical = V().crossVectors(rightAxis, forward)
    const loc = eye
      .clone()
      .addScaledVector(forward, 0.68)
      .addScaledVector(rightAxis, -0.46)
      .addScaledVector(vertical, 0.205)
    // Let the panel follow a lowered wrist, leaving the workspace clear for both hands.
    if (wrist?.visible && held.mode === 'free') {
      const relative = wrist.getWorldPosition(V()).sub(eye)
      loc.addScaledVector(vertical, T.MathUtils.clamp(relative.dot(vertical) * 0.24, -0.09, 0.045))
    }
    panels[0](
      ...loc.toArray(),
      playing() && !choosing && !['carrying', 'removing', 'seating'].includes(held.mode)
        ? [
            round +
              '   ' +
              s.hp +
              ' HP   ' +
              s.scrap +
              ' SCRAP   /   ' +
              (s.beam.mode === 'head' ? 'HEADLAMP' : s.beam.mode === 'off' ? 'LIGHT OFF' : 'WRIST'),
            G.guns[s.gun].name + '  ' + ammo + '    ' + wave,
            boss ? 'Conductor  ' + Math.ceil((boss.hp * 100) / boss.maxHp) + '%' : G.objective(s),
            s.score +
              ' PTS  ' +
              (s.chain > 1 ? '×' + Math.min(5, s.chain) + '  ' : '') +
              statusEffects.map((v) => v.text).join('  '),
          ]
        : null,
    )
    const center = eye
      .clone()
      .addScaledVector(forward, 1.72)
      .addScaledVector(vertical, playing() ? -0.69 : 0)
    panels[1](
      center.x,
      center.y,
      center.z,
      playing()
        ? choosing && !s.roll
          ? [rush]
          : msg
            ? [msg]
            : s.rest && !s.choice
              ? ['Round ' + pad(s.round) + ' in ' + Math.ceil(s.rest) + 's', rush]
              : s.pointsTime
                ? ['+' + s.points + '   •   ' + s.chain + ' streak']
                : null
        : [
            s.mode === 'paused' && s.perks.length
              ? 'Perks  •  ' + s.perks.map((k) => G.tickets[k].name).join(' / ')
              : title(),
            round + '   ' + s.kills + ' KILLS   ' + s.score + ' PTS',
            'Right trigger • ' + (s.mode === 'paused' ? 'Resume' : 'Retry') + '      B • Exit',
          ],
    )
  } else {
    panels.forEach((p) => p(0, 0, 0, null))
    $('hud').hidden = !playing()
    $('wound').style.opacity = s.hurt
    $('hud').classList.toggle('camera', prefs.bodycam)
    const seconds = Math.floor(t)
    $('timecode').textContent =
      pad(Math.floor(seconds / 3600)) + ':' + pad(Math.floor(seconds / 60) % 60) + ':' + pad(seconds % 60)
    $('lamp').textContent = s.light === 'off' ? 'LIGHT OFF' : 'LIGHT ON'
    $('wave').textContent = round
    $('left').textContent = remaining
    $('goal').textContent = G.objective(s)
    $('score').textContent = s.score.toLocaleString('en-US') + ' PTS'
    $('chain').textContent = s.chain > 1 ? '×' + Math.min(5, s.chain) + '  •  ' + s.chain + ' STREAK' : ''
    $('decay').style.transform = 'scaleX(' + s.streakTime / 4.5 + ')'
    $('points').textContent =
      !choosing && s.pointsTime ? '+' + s.points + (s.chain % 3 === 0 ? '   PULSE READY' : '') : ''
    $('points').style.opacity = Math.min(1, s.pointsTime * 3)
    $('points').style.transform = 'translateY(' + (s.pointsTime - 1.15) * 25 + 'px)'
    $('conductor').hidden = !boss
    if (boss) $('conductor').style.setProperty('--fill', (100 * boss.hp) / boss.maxHp + '%')
    $('notice').classList.toggle('danger', !!danger)
    const buffs = statusEffects
      .map((v) => '<span style="color:' + v.color + '">' + v.text + '</span>')
      .join('')
    if ($('effects').dataset.key !== buffs) {
      $('effects').dataset.key = buffs
      $('effects').innerHTML = buffs
    }
    const restInfo =
      !s.choice && s.rest ? '<b>Round ' + pad(s.round) + ' in ' + Math.ceil(s.rest) + 's</b>' + rush : ''
    if ($('rush').dataset.key !== restInfo) {
      $('rush').dataset.key = restInfo
      $('rush').innerHTML = restInfo
    }
    $('notice').classList.toggle('intro', msg.startsWith('Left click'))
    $('notice').textContent = choosing && !s.roll ? rush : msg
    $('reticle').classList.toggle('hit', s.hit > 0 || s.critical > 0)
    $('reticle').classList.toggle('marked', s.critical > 0 || contact.coil != null)
    $('stats').innerHTML = '<b><strong>+</strong> ' + s.hp + '</b> HP<br>' + s.scrap + ' SCRAP'
    $('charge').innerHTML =
      G.guns[s.gun].name.toUpperCase() + (s.spare ? '   [X]' : '') + '<br><b>' + ammo + '</b><br>' + wave
  }
  cameraFX.render(scene, cam, s, prefs.bodycam, !!session)
}
function update(sec) {
  if (!s) return
  if (session) {
    if (!renderer.xr.isPresenting) return
    renderer.xr.updateCamera(cam)
    pose()
    // Apply physical room-scale travel before rotating around the viewer.
    G.move(s, s.p, eye.x - s.p.x, eye.z - s.p.z)
  }
  input()
  pose()
  if (session) held.update(s, hands, eye, forward, Math.min(0.1, sec))
  while (sec > 0) {
    const dt = Math.min(sec, 1 / 60)
    step(dt)
    sec -= dt
  }
  draw()
}
function frame(now) {
  if (s && !session && !playing() && shown === s.mode) return
  const dt = Math.min(0.075, Math.max(0, (now - last) / 1000))
  last = now
  update(dt)
}
window.advanceTime = (ms) => {
  update(ms / 1000)
  last = performance.now()
}
window.render_game_to_text = () =>
  JSON.stringify(
    !s
      ? { mode: 'menu', prefs }
      : {
          mode: s.mode,
          xr: !!session,
          controllers: Object.keys(hands),
          handling: session ? held.status() : null,
          axes: 'metres +x east, -z north',
          player: s.p,
          room: G.room(s.p),
          gun: s.gun,
          spare: s.spare,
          audio: audioState(),
          roll: s.roll,
          draws: s.draws,
          haunt: s.haunt,
          ward: s.ward,
          dark: s.dark,
          bodycam: session ? 'xr' : prefs.bodycam,
          flashlight: s.light,
          exposure: renderer?.toneMappingExposure,
          beam: s.beam,
          fright: s.fright,
          roomShock: s.roomShock,
          bells: s.bells,
          circuits: s.circuits,
          files: s.files,
          passes: s.passes,
          valves: s.valves,
          brass: brass?.count,
          visitor: s.visitor,
          train: s.train,
          dread: s.dread,
          jumps: s.jumps,
          looking,
          yaw,
          pitch,
          eye,
          ray,
          origin,
          round: s.round,
          rest: s.rest,
          pending: s.pending,
          hp: s.hp,
          kills: s.kills,
          score: s.score,
          chain: s.chain,
          high: prefs.high,
          bosses: s.bosses,
          warning: s.warning,
          drops: s.drops,
          traps: G.coils.map((c, i) => ({ ...c, charging: s.coilTimers[i], targets: G.coilCount(s, i) })),
          zaps: s.zaps,
          perks: s.perks,
          choice: s.choice,
          critical: s.critical,
          echoPulse: s.echoPulse,
          effects: s.effects,
          film: s.film,
          fuses: s.fuses,
          claimed: s.claimed,
          rewind: s.rewind,
          scrap: s.scrap,
          ammo: s.ammo,
          reload: s.reload,
          magazine: s.magazine,
          pulse: s.shock,
          gate: s.gate,
          power: s.power,
          boost: s.boost,
          objective: G.objective(s),
          interaction: G.nearby(s),
          stations: G.stations,
          blocks: s.blocks,
          infected: s.mobs.map(
            ({
              x,
              z,
              hp,
              stun,
              fast,
              heavy,
              attack,
              boss,
              stride,
              angle,
              pace,
              breed,
              y,
              hunt,
              mask,
              balance,
              listen,
              unmasked,
            }) => ({
              mask,
              balance,
              listen,
              unmasked,
              breed,
              y,
              hunt,
              stride,
              angle,
              pace,
              x,
              z,
              hp,
              stun,
              fast,
              heavy,
              attack,
              boss,
            }),
          ),
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
        },
    (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v),
  )
