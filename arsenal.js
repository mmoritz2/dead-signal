import * as T from './assets/three.module.min.js'
import { Batch, group, mesh, lit, neon, texture, V, gradient } from './geometry.js'
import { guns } from './survival.js'

// Rounded housings made from a grid with extra vertices only at the edges.
function casing(w, h, d, r) {
  const geo = new T.BoxGeometry(w, h, d, 3, 3, 3)
  const { position: p, normal: n } = geo.attributes
  const radii = V(w, h, d).multiplyScalar(0.5)
  const point = V(),
    edge = V(),
    dir = V()
  for (let i = 0; i < p.count; i++) {
    point.fromBufferAttribute(p, i)
    dir.fromBufferAttribute(n, i)
    for (const axis of ['x', 'y', 'z']) {
      edge[axis] = Math.sign(point[axis]) * (radii[axis] - r)
      if (Math.abs(point[axis]) > radii[axis] * 0.8) dir[axis] += Math.sign(point[axis]) * 0.87
    }
    dir.normalize()
    point.copy(edge).addScaledVector(dir, r)
    p.setXYZ(i, ...point.toArray())
    n.setXYZ(i, ...dir.toArray())
  }
  return geo
}

const designs = {
  arc: [0.224, 0.044, 0xb0bec4],
  wraith: [0.42, 0.052, 0x93564a],
  tempest: [0.358, 0.068, 0xd7863a],
  phantom: [0.33, 0.052, 0x997ab9],
  volt: [0.384, 0.049, 0xaec062],
  rime: [0.395, 0.058, 0xcee5ec],
  siphon: [0.356, 0.052, 0xc64d57],
}
const library = new WeakMap()
function build(alloy, id) {
  const [length, width, tint] = designs[id],
    H = Math.PI / 2,
    W = 0xffffff
  const base = new T.Group(),
    core = group(base),
    b = new Batch()
  const shell = lit(alloy[0], { shininess: 38, specular: 0x536165 })
  const trim = lit(alloy[1], { shininess: 48, specular: 0x636362 })
  const grip = lit(alloy[2], { shininess: 9, specular: 0x141619 })
  const glow = neon(),
    dark = 0x343c46,
    silver = 0xa4b7c5
  glow.color.setHex(guns[id].color)
  const panel = (m, c, x, y, z, w, h, d, r = 0.007, rx = 0, rz = 0) =>
    b.add(m, c, casing(w, h, d, Math.min(r, w * 0.42, h * 0.42, d * 0.42)), x, y, z, rx, 0, rz)
  const disc = (m, c, x, y, z, r, d) => b.cyl(m, c, x, y, z, r, d, H, 0, 18)
  const halo = (m, c, x, y, z, r, d) => b.add(m, c, new T.TorusGeometry(r, d, 6, 24), x, y, z)
  panel(grip, W, 0, -0.094, 0.058, 0.065, 0.167, 0.076, 0.012, -0.25)
  panel(trim, dark, 0, -0.16, 0.075, 0.077, 0.037, 0.089, 0.008, -0.25)
  panel(shell, W, 0, -0.034, 0.012, width * 2, 0.065, 0.196, 0.009)
  panel(trim, dark, 0, 0.005, 0.012, width * 2.14, 0.094, 0.205, 0.013)
  panel(shell, W, 0, 0.015, -0.007, width * 2, 0.099, 0.209, 0.012)
  panel(trim, silver, 0, 0.009, 0.104, 0.086, 0.077, 0.024, 0.009)
  panel(grip, dark, 0, 0.01, 0.114, 0.079, 0.064, 0.012, 0.005)
  panel(shell, W, 0, 0.049, 0.024, 0.062, 0.032, 0.123, 0.006)
  for (const a of [-1, 1]) {
    panel(trim, tint, a * width, 0.004, 0.002, 0.017, 0.07, 0.186, 0.006)
    panel(shell, W, a * (width + 0.007), 0.014, -0.016, 0.009, 0.048, 0.139, 0.004)
    for (let i = 0; i < 6; i++)
      b.box(grip, dark, a * (width + 0.01), 0.015, 0.078 - i * 0.01, 0.01, 0.044, 0.005, 0, 0, 0, -0.28)
    b.box(glow, W, a * (width + 0.012), -0.012, -0.029, 0.003, 0.004, 0.088)
    for (const y of [-0.018, 0.038]) disc(trim, dark, a * 0.035, y, 0.12, 0.003, 0.003)
    panel(trim, dark, a * 0.031, 0.066, 0.069, 0.018, 0.026, 0.035, 0.004)
    disc(glow, W, a * 0.031, 0.069, 0.087, 0.0032, 0.002)
  }
  const depth = length - 0.08,
    z = -0.08 - depth * 0.5
  panel(shell, W, 0, 0.005, z, width * 1.7, 0.078, depth, 0.01)
  if (id === 'arc' || id === 'wraith') {
    panel(trim, tint, 0, 0.029, z, width * 1.96, 0.064, depth, 0.009)
    panel(shell, W, 0, 0.043, z, 0.059, 0.048, depth + 0.017)
    for (const a of [-1, 1]) {
      panel(grip, dark, a * width, 0.002, z, 0.02, 0.052, depth - 0.026)
      for (let j = 0; j < (id === 'arc' ? 4 : 9); j++) {
        const p = -0.107 - j * 0.033
        b.box(trim, silver, a * 0.031, 0.058, p, 0.019, 0.017, 0.016, 0, 0, -a * 0.32)
        b.box(glow, W, a * 0.03, 0.064, p, 0.012, 0.006, 0.004)
      }
    }
    if (id === 'wraith') {
      panel(grip, W, 0, -0.053, -0.217, 0.068, 0.112, 0.11, 0.01, -0.23)
      for (const a of [-1, 1]) panel(trim, dark, 0.036 * a, 0.096, -0.046, 0.013, 0.064, 0.038)
      panel(trim, dark, 0, 0.129, -0.046, 0.086, 0.012, 0.038)
      b.ball(glow, W, 0, 0.102, -0.058, 0.0025, 0.0025, 0.0025)
    }
  } else if (id === 'tempest' || id === 'rime') {
    for (const a of [-1, 1]) {
      const x = a * (id === 'tempest' ? 0.068 : 0.059)
      disc(grip, W, x, 0, z + 0.042, 0.051, depth + 0.08)
      disc(trim, tint, x, 0, z, 0.053, depth * 0.88)
      for (let i = 0; i < 5; i++) {
        const p = -0.106 - i * depth * 0.17
        disc(shell, W, x, 0, p, 0.055, 0.028)
        halo(glow, W, x, 0, p + 0.015, 0.053, 0.002)
      }
      disc(trim, dark, x, 0, -0.021, 0.049, 0.021)
      halo(glow, W, x, 0, -0.009, 0.033, 0.003)
      disc(shell, silver, x, 0, -0.007, 0.021, 0.015)
      if (id === 'rime') panel(trim, 0xc7e6ff, x, 0.049, z, 0.047, 0.034, depth, 0.009, 0, a * 0.65)
    }
    if (id === 'rime')
      for (let i = 0; i < 6; i++)
        panel(trim, silver, 0, 0.061, -0.12 - i * 0.04, 0.076, 0.042, 0.015, 0.006, -0.46)
  } else {
    const rings = id === 'phantom' ? 2 : id === 'siphon' ? 3 : 5
    for (let i = 0; i < rings; i++) {
      const p = -0.106 - (depth * 0.79 * i) / (rings - 1),
        r = id === 'phantom' ? 0.103 : 0.074
      halo(trim, tint, 0, 0.005, p, r, 0.01)
      halo(glow, W, 0, 0.005, p + 0.004, r - 0.012, 0.0035)
    }
    for (const a of [-1, 1]) {
      panel(trim, dark, 0.063 * a, 0, z, 0.032, 0.052, depth + 0.04)
      panel(trim, tint, 0.063 * a, 0.033, z, 0.026, 0.028, depth + 0.015)
      b.box(glow, W, 0.063 * a, 0.049, z, 0.009, 0.003, depth)
    }
    if (id === 'siphon') {
      b.ball(glow, W, 0, 0.075, z, 0.038, 0.038, 0.095)
      for (let j = 0; j < 7; j++) halo(trim, silver, 0, 0.075, z - 0.073 + j * 0.025, 0.041, 0.004)
    }
    if (id === 'volt')
      for (const a of [-1, 1]) {
        const path = [
          V(0.049 * a, 0.044, 0.028),
          V(0.082 * a, 0.084, -0.018),
          V(0.081 * a, 0.084, -0.232),
          V(0.056 * a, 0.025, -0.329),
        ]
        b.add(trim, 0xcc7339, new T.TubeGeometry(new T.CatmullRomCurve3(path), 18, 0.009, 7), 0, 0, 0)
      }
  }
  disc(trim, dark, 0, 0.004, -length, 0.039, 0.042)
  halo(trim, silver, 0, 0.004, -length - 0.019, 0.032, 0.004)
  disc(glow, W, 0, 0.004, -length - 0.022, 0.021, 0.004)
  panel(trim, tint, 0, 0.067, -length + 0.021, 0.017, 0.034, 0.021, 0.004)
  disc(glow, W, 0, 0.075, -length + 0.032, 0.003, 0.003)
  b.build(base)
  // A separate illuminated flywheel travels as the fictional cell recharges.
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4
    b.box(trim, silver, 0.05 * Math.sin(a), 0.05 * Math.cos(a), 0, 0.024, 0.011, 0.028, 0, 0, -a)
  }
  halo(glow, W, 0, 0, 0, 0.044, 0.003)
  b.build(core)
  core.position.z = -length + 0.055
  return { base, glow }
}

function glove(parent, alloy) {
  const b = new Batch(),
    leather = lit(alloy[3], { specular: 0x222226, shininess: 13 }),
    patch = lit(alloy[2]),
    W = 0xffffff
  b.ball(leather, W, 0.024, -0.092, 0.093, 0.053, 0.067, 0.068, 16)
  for (let i = 0; i < 4; i++) {
    const y = -0.064 - 0.022 * i
    b.ball(leather, W, -0.003, y, 0.017, 0.057, 0.014, 0.022)
    b.ball(leather, W, -0.041, y, 0.037, 0.016, 0.014, 0.034)
  }
  b.add(
    leather,
    W,
    new T.SphereGeometry(1, 14, 9).scale(0.019, 0.023, 0.061),
    -0.04,
    -0.064,
    0.083,
    -0.33,
    -0.18,
    0,
  )
  b.add(patch, 0xa6a6a6, casing(0.036, 0.052, 0.072, 0.012), 0.062, -0.091, 0.092, -0.25, 0, -0.22)
  b.add(leather, W, new T.CylinderGeometry(0.052, 0.059, 0.128, 18), 0.029, -0.144, 0.158, 2.15)
  b.cyl(patch, 0x919293, 0.029, -0.146, 0.161, 0.061, 0.059, 2.15)
  for (const z of [0.136, 0.186]) b.cyl(leather, W, 0.029, -0.144 - (z - 0.158) * 0.63, z, 0.063, 0.008, 2.15)
  b.add(patch, 0x80736c, casing(0.024, 0.042, 0.048, 0.006), -0.027, -0.144, 0.163, 0.55)
  b.add(leather, 0x292a30, new T.CylinderGeometry(0.05, 0.057, 0.024, 18), 0.029, -0.178, 0.212, 2.15)
  b.build(parent)
}

export function emitter(parent, maps, alloy, held = true) {
  const root = group(parent),
    glow = neon(),
    cache = library.get(alloy) || {}
  library.set(alloy, cache)
  let active, core, last, model, screen
  if (held) {
    glove(root, alloy)
    screen = texture(256, 160, () => {})
    const panel = mesh(
      root,
      new T.PlaneGeometry(0.062, 0.042),
      new T.MeshBasicMaterial({ map: screen }),
      0,
      0.01,
      0.121,
    )
    panel.rotation.x = -0.06
  }
  const flare = held
    ? new T.Sprite(
        new T.SpriteMaterial({
          map: gradient(),
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      )
    : null
  if (flare) {
    root.add(flare)
    flare.visible = false
  }
  function configure(id) {
    if (active === id) return
    active = id
    if (model) root.remove(model)
    const template = (cache[id] ??= build(alloy, id))
    model = template.base.clone()
    model.traverse((o) => {
      if (o.material === template.glow) o.material = glow
    })
    root.add(model)
    core = model.children[0]
    glow.color.setHex(guns[id].color)
  }
  function update(s, recoil, charge) {
    configure(s.gun)
    const spec = guns[active],
      color = s.reload ? 0xff5829 : s.effects.surge ? 0xffa924 : spec.color
    glow.color.setHex(color)
    core.rotation.z = s.time * 0.58 + charge * 3 + recoil * 7
    core.position.z = -designs[active][0] + 0.054 + charge * 0.061 + recoil * 0.18
    flare.visible = recoil > 0.026
    flare.position.set(0, 0.005, -designs[active][0] - 0.044)
    flare.material.color.setHex(color)
    flare.material.opacity = Math.min(1, recoil * 9)
    flare.scale.setScalar(recoil * 2.3)
    const text = s.reload
      ? Math.round(100 - s.reload * 78) + '%'
      : s.effects.surge
        ? '∞'
        : String(s.ammo).padStart(2, '0')
    const key = active + text + color
    if (last === key) return
    last = key
    const c = screen.image.getContext('2d')
    c.fillStyle = '#030a0d'
    c.fillRect(0, 0, 256, 160)
    c.fillStyle = '#' + glow.color.getHexString()
    c.textAlign = 'center'
    c.font = '34px Anton'
    c.fillText(active.toUpperCase(), 128, 37)
    c.font = '92px Anton'
    c.fillText(text, 128, 133, 220)
    for (let i = 0; i < 12 * (s.reload ? 1 - s.reload / 1.28 : s.ammo / s.capacity); i++)
      c.fillRect(9 + i * 20, 145, 16, 8)
    screen.needsUpdate = true
  }
  configure('arc')
  return { root, glow, configure, update, tip: () => V(0, 0.005, -designs[active][0] - 0.04) }
}
