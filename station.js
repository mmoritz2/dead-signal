import { cinema } from './cinema.js'
import * as T from './assets/three.module.min.js'
import { Batch, V, texture, neon, lit, group, mesh, gradient } from './geometry.js'
import { pillars, crates, stations } from './survival.js'
export function station(scene, maps, outfit, velvet, film) {
  const [tile, iron, paving, stone] = maps.map((t) => lit(t))
  const b = new Batch(),
    box = b.box.bind(b),
    cyl = b.cyl.bind(b)
  const glow = neon(),
    white = 0xffffff,
    rust = 0x9a6950,
    brass = 0xab8051,
    black = 0x182124,
    steel = 0x587079,
    red = 0xff3117,
    cyan = 0x99fffc
  const solid = lit(),
    lightmap = gradient()
  function halo(x, y, z, size, color, opacity = 0.55) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: lightmap,
        color,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    s.position.set(x, y, z)
    s.scale.set(size, size, 1)
    scene.add(s)
    return s
  }
  function point(x, y, z, col, power, range) {
    const l = new T.PointLight(col, power, range, 1.65)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  function sign(text, x, y, z, w, h, angle = 0, color = '#ffda96', bg = '#101a1b') {
    const map = texture(768, 160, (c, W, H) => {
      c.fillStyle = bg
      c.fillRect(0, 0, W, H)
      c.strokeStyle = color
      c.lineWidth = 4
      c.strokeRect(9, 9, W - 18, H - 18)
      c.textAlign = 'center'
      c.fillStyle = color
      c.font = '98px Anton'
      c.fillText(text, W / 2, 122, W - 56)
      for (let i = 0; i < 160; i += 4) {
        c.fillStyle = 'rgba(0,0,0,.2)'
        c.fillRect(0, i, W, 1)
      }
    })
    box(solid, black, x, y, z, w + 0.1, h + 0.1, 0.1, angle)
    box(neon(map), white, x + 0.06 * Math.sin(angle), y, z + 0.06 * Math.cos(angle), w, h, 0.015, angle)
  }
  scene.background = new T.Color(0x173138)
  scene.fog = new T.FogExp2(0x163238, 0.057)
  const hemi = new T.HemisphereLight(0xc2e9ff, 0x80604d, 0.48)
  scene.add(hemi)
  const moon = new T.DirectionalLight(0xb8f5ff, 0.66)
  moon.position.set(-3, 7, -4)
  scene.add(moon)
  const relay = point(0, 3, -13, 0x78ffe6, 14, 10)
  const keyLight = point(1, 4, -4, 0x70e7ff, 55, 12)
  const beacon = point(-4.1, 2, 0, 0xff260c, 35, 8)
  const emergency = point(4.6, 2.45, 5.6, 0xff3917, 38, 8)
  const pi = Math.PI,
    H = pi / 2
  paving.shininess = 62
  paving.specular.setHex(0x9cafaf)
  paving.bumpMap = paving.map
  paving.bumpScale = 0.04
  box(paving, 0xb9c7cb, 0, -0.13, -4, 14, 0.26, 28, 0, 3)
  // Wet platform, worn edge markings, riveted drainage grates.
  for (const x of [-6.7, -6.45, 6.55]) box(stone, 0xffbe46, x, 0.008, -4, 0.12, 0.012, 28, 0, 0.6)
  for (const x of [-3.75, 3.75]) {
    box(solid, black, x, 0.007, -4, 0.22, 0.014, 28)
    for (let j = -18; j < 10; j += 0.12) box(solid, steel, x, 0.016, j, 0.21, 0.01, 0.036)
  }
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 13.6 - 6.8,
      z = Math.random() * 27 - 17.7
    box(
      stone,
      i % 4 ? 0xafaaa0 : 0xffffff,
      x,
      0.018,
      z,
      0.04 + Math.random() * 0.15,
      0.012,
      0.02 + Math.random() * 0.2,
      Math.random() * 6,
      0.4,
    )
  }
  // Enclosing walls and a vaulted glass roof.
  for (const z of [-18.1, 10.1]) {
    box(tile, white, 0, 3, z, 14.2, 6, 0.2, 0, 2.5)
    box(iron, white, 0, 7.5, z, 14, 3, 0.25, 0, 3)
    box(iron, white, 0, 1, z, 14, 2, 0.3, 0, 2)
  }
  for (const x of [-7.2]) {
    box(tile, white, x, 3, -4, 0.38, 6, 28, 0, 2.8)
    for (const y of [0.25, 1.12, 3.32, 4.4]) box(iron, white, x, y, -4, 0.48, 0.17, 28, 0, 1)
    for (let j = 0; j < 4; j++)
      cyl(iron, j === 1 ? 0xffb090 : 0xceefff, x * 0.93, 4.85 + j * 0.25, -4, 0.086, 28, H)
  }
  const glass = neon(maps[3])
  for (let i = 0; i < 20; i++) {
    const a = (pi * (i + 0.5)) / 20,
      xx = 7.1 * Math.cos(a),
      yy = 4.5 + 3.8 * Math.sin(a),
      slope = Math.atan2(-3.8 * Math.cos(a), 7.1 * Math.sin(a))
    box(
      glass,
      i % 4 === 1 ? 0x8bbec4 : 0x527886,
      xx,
      yy,
      -4,
      Math.hypot(7.1 * Math.sin(a), 3.8 * Math.cos(a)) * 0.16,
      0.08,
      28,
      0,
      2,
      slope,
    )
    box(iron, white, xx, yy - 0.1, -4, 0.08, 0.15, 28, 0, 2)
    for (let z = -18; z <= 10; z += 2)
      box(
        iron,
        white,
        xx * 0.99,
        yy - 0.2,
        z,
        Math.hypot(7.1 * Math.sin(a), 3.8 * Math.cos(a)) * 0.17,
        0.18,
        0.1,
        0,
        1,
        slope,
      )
  }
  for (const [x, z] of pillars) {
    box(tile, white, x, 2.8, z, 0.73, 5.6, 0.73, 0, 1.65)
    for (const [y, w, h] of [
      [0.45, 0.88, 0.9],
      [1, 0.86, 0.1],
      [2.7, 0.78, 0.22],
      [4.8, 0.9, 0.3],
      [5.18, 1.1, 0.52],
      [5.59, 1.28, 0.26],
    ])
      box(iron, white, x, y, z, w, h, w, 0, 0.78)
    for (const a of [-1, 1]) {
      for (const k of [-1, 1])
        box(iron, 0xffd9ab, x + a * 0.36, 2.9, z + k * 0.36, 0.056, 3.76, 0.056, 0, 0.8)
      box(iron, white, x - a * 0.79, 6.15, z, 0.21, 2.54, 0.26, 0, 1, a * 0.75)
    }
    box(solid, black, x, 2.25, z + 0.4, 0.28, 0.64, 0.1)
    box(glow, x < 0 ? red : cyan, x, 2.25, z + 0.46, 0.14, 0.48, 0.03)
    halo(x, 2.25, z + 0.56, 1.8, x < 0 ? red : cyan)
  }
  for (let z = -12; z <= 7; z += 6) {
    box(iron, white, 0, 6.87, z, 12, 0.38, 0.24, 0, 1.1)
    for (const x of [-1.05, 1.05]) cyl(solid, black, x, 5.6, z, 0.025, 2.6)
    box(iron, white, 0, 4.5, z, 2.65, 0.14, 0.54, 0, 1)
    for (const a of [-0.17, 0.17]) cyl(glow, 0xd2ffff, 0, 4.4, z + a, 0.047, 2.42, 0, H)
    halo(0, 4.28, z, 4, 0x95faff, 0.54)
    for (let j = 0; j < 3; j++) {
      const curve = new T.CatmullRomCurve3([
        V(-6, 6, z),
        V(-2, 4.35 - j * 0.3, z + 0.43),
        V(3, 5.8, z),
        V(6, 4.25, z - 0.8),
      ])
      b.add(solid, black, new T.TubeGeometry(curve, 24, 0.024, 5), 0, 0, 0)
    }
  }
  const neonGlass = neon(maps[3])
  // Westbound rolling stock.
  box(iron, white, -7.33, 1.91, 0, 0.7, 3.82, 19.9, 0, 2)
  for (const y of [0.35, 0.62, 1.38, 3.18, 3.56])
    box(solid, y === 1.38 ? brass : 0x782519, -6.94, y, 0, 0.12, 0.13, 19.9)
  for (let j = -9; j <= 9; j += 2) {
    box(solid, steel, -6.9, 2.32, j, 0.15, 1.35, 1.72)
    box(iron, white, -6.82, 2.32, j, 0.065, 1.23, 1.59)
    box(neonGlass, j % 3 === 0 ? 0x9f4827 : 0x284c50, -6.78, 2.32, j, 0.02, 1.1, 1.45)
    for (const y of [1.95, 2.65]) box(solid, black, -6.74, y, j, 0.04, 0.05, 1.53)
    box(solid, steel, -6.72, 2.3, j, 0.04, 1.23, 0.055)
  }
  for (const j of [-8, -4, 0, 8]) {
    box(iron, white, 7, 1.5, j, 0.15, 3, 2.6, 0, 2)
    for (let y = 0; y < 3; y += 0.15) box(solid, black, 6.9, y, j, 0.075, 0.032, 2.6)
    box(glow, red, 6.88, 3.3, j, 0.1, 0.08, 1.6)
    halo(6.7, 3.25, j, 2, red)
  }
  for (const [x, z, w, d, h] of crates) {
    box(iron, white, x, h / 2, z, w, h, d, 0, 1.4)
    for (const y of [0.08, h - 0.09]) box(iron, white, x, y, z, w + 0.06, 0.13, d + 0.06, 0, 0.47)
    for (const a of [-1, 1]) box(solid, black, x + a * w * 0.34, h / 2, z, 0.09, h + 0.03, d + 0.05)
  }
  for (const a of [-1, 1]) {
    box(tile, white, a * 4.5, 3, -10, 5, 6, 0.64, 0, 2.8)
    box(iron, white, a * 4.5, 1, -10, 5, 2, 0.69, 0, 1.7)
    box(iron, white, a * 2.05, 2, -10, 0.25, 4, 0.8, 0, 1.2)
    sign(a < 0 ? '01   ASHFORD' : '02   ASHFORD', a * 4.52, 3.35, -9.57, 3, 0.65, 0, '#e5fff9')
  }
  box(iron, white, 0, 5, -10, 4, 2, 0.76, 0, 2)
  const dark = neon(lightmap, { transparent: true, depthWrite: false, opacity: 0.93 })
  for (const [x, z, w, d] of [...crates, ...pillars]) {
    for (const size of [1.72, 3])
      b.add(dark, 0x000000, new T.PlaneGeometry(w * size, d * size), x, 0.028, z, -H)
  }
  // Shafts of light in the station haze.
  const shaftMap = texture(128, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#d1ffff53')
    g.addColorStop(0.15, '#c3ffff2c')
    g.addColorStop(1, '#82caca00')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.globalCompositeOperation = 'destination-in'
    const feather = c.createLinearGradient(0, 0, w, 0)
    feather.addColorStop(0, '#0000')
    feather.addColorStop(0.5, '#000')
    feather.addColorStop(1, '#0000')
    c.fillStyle = feather
    c.fillRect(0, 0, w, h)
  })
  const shaft = neon(shaftMap, {
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  })
  for (const z of [-12, -6, 0, 6]) {
    for (const a of [-0.32, 0.32]) b.add(shaft, white, new T.PlaneGeometry(3.2, 4.44), 0, 2.18, z, 0, a)
  }
  const door = group(scene),
    d = new Batch()
  d.box(iron, white, 0, 2, -10, 4, 4, 0.48, 0, 2)
  for (let i = 0; i < 22; i++) d.box(solid, steel, 0, i * 0.18, -9.74, 4, 0.042, 0.08)
  for (let i = 0; i < 14; i++)
    d.box(solid, i % 2 ? 0xe6a844 : black, (i - 6.5) * 0.267, 0.28, -9.64, 0.22, 0.46, 0.025, 0, 0, -0.32)
  d.build(door)
  sign('NORTH  ↑  RELAY', 0, 4.37, -9.5, 3.62, 0.64)
  sign('SOUTH   /   04', 0, 3.9, 9.76, 4, 0.8, pi)
  for (const [key, [x, z]] of Object.entries(stations)) {
    if (!['power', 'exit', 'boost', 'med'].includes(key)) continue
    const angle = key === 'power' ? 0 : x < 0 ? H : -H,
      col = key === 'med' ? 0x52ff9a : key === 'exit' ? 0xffb040 : cyan
    box(iron, white, x, 1, z, 1.3, 2, 0.44, angle, 0.94)
    for (const y of [0.26, 1.8])
      box(glow, col, x + 0.26 * Math.sin(angle), y, z + 0.26 * Math.cos(angle), 1.1, 0.07, 0.07, angle)
    sign(
      { exit: 'LAST TRAIN', med: '+ MEDICAL', power: 'POWER', boost: 'AMPLIFIER' }[key],
      x,
      2.48,
      z,
      2.45,
      0.5,
      angle,
      '#caffec',
    )
    halo(x + 0.34 * Math.sin(angle), 1.8, z + 0.34 * Math.cos(angle), 1.45, col)
  }
  // Suspended station clock.
  const face = texture(512, 512, (c, w, h) => {
    c.fillStyle = '#d8d7c0'
    c.fillRect(0, 0, w, h)
    c.translate(256, 256)
    c.fillStyle = '#131417'
    for (let i = 0; i < 60; i++) {
      c.rotate(pi / 30)
      c.fillRect(-5, -241, i % 5 ? 5 : 13, i % 5 ? 18 : 49)
    }
    c.rotate(0.52)
    c.fillRect(-7, -182, 14, 214)
    c.rotate(-1.64)
    c.fillRect(-11, -137, 22, 170)
  })
  cyl(solid, black, 0, 4.3, -4.2, 0.73, 0.22, H, 0, 48)
  b.add(neon(face), white, new T.CircleGeometry(0.65, 48), 0, 4.3, -4.08)
  cyl(solid, black, 0, 5.7, -4.2, 0.04, 2.1)
  sign('ASHFORD   •   TERMINAL', 0, 3.19, -4.17, 4.25, 0.64, 0, '#e3f2dc')
  const wing = cinema(scene, maps, outfit, velvet, film, { point, halo, sign, shaft, dark })
  b.build(scene)
  const mist = []
  for (let j = 0; j < 14; j++) {
    const cloud = halo(Math.random() * 12 - 6, 0.32, Math.random() * 27 - 17, 4, 0x9fcccc, 0.16)
    cloud.scale.set(8, 1.55, 1)
    mist.push(cloud)
  }
  const motes = new T.BufferGeometry(),
    pos = []
  for (let j = 0; j < 1300; j++) pos.push(Math.random() * 27 - 7, Math.random() * 7, Math.random() * 28 - 18)
  motes.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const dust = new T.Points(
    motes,
    new T.PointsMaterial({
      size: 0.012,
      map: lightmap,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      color: 0xc2e6e1,
    }),
  )
  scene.add(dust)
  return (s) => {
    mist.forEach((cloud, i) => (cloud.position.x = 4.5 * Math.sin(s.time * 0.18 + i * 2.6)))
    dust.position.y = (-s.time * 0.21) % 1
    door.visible = !s.gate
    wing(s)
    const night = s.dark > 0
    glow.color.setHex(night ? 0x52201b : 0xffffff)
    glass.color.setHex(night ? 0x24404b : 0xffffff)
    shaft.color.setHex(night ? 0x331e18 : 0xffffff)
    hemi.intensity = night ? 0.12 : 0.46
    moon.intensity = night ? 0.07 : 0.53
    keyLight.intensity = night ? 2 : 52
    beacon.intensity = night ? 10 : 31 + 6 * Math.sin(4 * s.time)
    emergency.intensity = night ? 6 : 38
    relay.intensity = s.power ? 84 : 14
  }
}
