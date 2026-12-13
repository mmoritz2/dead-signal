import { guns } from './survival.js'
import * as T from './assets/three.module.min.js'
import { Batch, lit, neon, group, mesh, gradient } from './geometry.js'
// Cross sections are [height, width radius, depth radius, forward offset].
function form(sections, n = 14, portrait = false) {
  const geo = new T.BufferGeometry(),
    pos = [],
    uv = [],
    indices = []
  const min = sections[0][0],
    max = sections.at(-1)[0]
  sections.forEach(([y, w, d, z = 0], j) => {
    for (let i = 0; i <= n; i++) {
      const a = (i / n - 0.5) * Math.PI * 2,
        k = pos.length / 3
      pos.push(Math.sin(a) * w, y, z + Math.cos(a) * d)
      uv.push(portrait ? 0.5 + Math.sin(a) * 0.48 : i / n, (y - min) / (max - min))
      if (j && i) indices.push(k - n - 2, k - n - 1, k, k, k - 1, k - n - 2)
    }
  })
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
export function infected(scene, atlas, skinMap) {
  const shadow = gradient(),
    cache = [],
    active = new Map()
  // Only one conductor is alive at once, so the uniform follows his pooled rig.
  const cap = new T.Group(),
    regalia = new T.Group(),
    trim = neon(),
    cloth = lit(atlas[3])
  const badge = new Batch()
  badge.cyl(cloth, 0x393841, 0, 0.156, 0, 0.148, 0.09, 0, 0, 20)
  badge.cyl(trim, 0xffb445, 0, 0.137, 0, 0.15, 0.012, 0, 0, 20)
  badge.ball(cloth, 0x352624, 0, 0.108, 0.114, 0.126, 0.019, 0.11)
  badge.cyl(trim, 0xff4520, 0, 0.169, 0.15, 0.031, 0.014, Math.PI / 2)
  badge.build(cap)
  for (const a of [-1, 1]) {
    badge.ball(cloth, 0x615041, a * 0.246, 0.515, 0, 0.136, 0.106, 0.149)
    badge.cyl(trim, 0xff7513, a * 0.246, 0.54, 0, 0.144, 0.019)
    for (let j = 0; j < 5; j++)
      badge.cyl(trim, 0xffcf60, a * 0.071, 0.415 - j * 0.064, 0.161, 0.012, 0.024, Math.PI / 2)
    badge.box(cloth, 0x815446, a * 0.126, 0.317, 0.123, 0.06, 0.516, 0.044, 0, 0.15, a * -0.21)
    badge.box(trim, 0xff5223, a * 0.126, 0.317, 0.149, 0.012, 0.51, 0.012, 0, 0, a * -0.21)
  }
  badge.add(trim, 0xff7016, new T.TorusGeometry(0.38, 0.012, 5, 38), 0, 0.66, -0.22)
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6
    badge.box(
      trim,
      0xffbc31,
      Math.sin(a) * 0.34,
      0.66 + Math.cos(a) * 0.34,
      -0.22,
      0.013,
      0.052,
      0.01,
      0,
      0,
      -a,
    )
  }
  badge.build(regalia)
  function model() {
    const [mask, jacket, fabric, rubber] = atlas.map((m) => lit(m)),
      light = neon()
    const root = group(scene),
      hips = group(root),
      body = group(hips),
      head = group(body, 0, 0.67, 0.115)
    const mat = [mask, jacket, fabric, rubber],
      w = 0xffffff
    const b = new Batch()
    b.add(
      jacket,
      w,
      form(
        [
          [-0.08, 0.16, 0.11],
          [0, 0.21, 0.15],
          [0.23, 0.19, 0.14],
          [0.39, 0.23, 0.16],
          [0.5, 0.25, 0.14],
          [0.57, 0.19, 0.12],
          [0.59, 0.09, 0.09],
        ],
        18,
        true,
      ),
      0,
      0,
      0,
    )
    b.cyl(rubber, w, 0, 0.59, 0.05, 0.099, 0.19)
    b.cyl(rubber, w, 0, 0.01, 0, 0.196, 0.065)
    b.box(rubber, w, 0, 0.015, 0.174, 0.088, 0.053, 0.05)
    b.build(body)
    const respirator = group(head),
      bare = group(head)
    b.add(
      mask,
      w,
      form(
        [
          [-0.13, 0.06, 0.08],
          [-0.09, 0.1, 0.12],
          [0, 0.126, 0.14],
          [0.086, 0.117, 0.13],
          [0.14, 0.088, 0.1],
          [0.17, 0.036, 0.045],
          [0.175, 0.001, 0.001],
        ],
        20,
        true,
      ),
      0,
      0,
      0,
    )
    b.ball(rubber, 0xa7a7a7, 0, 0.025, -0.031, 0.129, 0.154, 0.132)
    for (const a of [-1, 1]) {
      b.cyl(rubber, w, a * 0.048, 0.064, 0.124, 0.043, 0.039, Math.PI / 2)
      b.cyl(light, 0xffac30, a * 0.048, 0.064, 0.145, 0.032, 0.005, Math.PI / 2)
      b.ball(light, 0xfff9ba, a * 0.048, 0.064, 0.15, 0.014, 0.017, 0.007)
    }
    b.cyl(rubber, w, 0, -0.047, 0.137, 0.046, 0.078, Math.PI / 2)
    b.build(respirator)
    // Alternate unmasked walkers with a sunken jaw, ridged brows and recessed sockets.
    const skin = lit(skinMap),
      bone = 0xd9c9a4,
      dark = 0x301815
    mat.push(skin)
    b.add(
      skin,
      0xc6bd9f,
      form(
        [
          [-0.129, 0.025, 0.027, 0.066],
          [-0.113, 0.065, 0.067, 0.035],
          [-0.076, 0.072, 0.075, 0.021],
          [-0.03, 0.086, 0.101, 0.012],
          [0.005, 0.099, 0.119],
          [0.04, 0.092, 0.106],
          [0.08, 0.101, 0.119],
          [0.112, 0.093, 0.107],
          [0.14, 0.071, 0.087],
          [0.153, 0.032, 0.05],
          [0.16, 0.002, 0.002],
        ],
        18,
        true,
      ),
      0,
      0,
      0,
    )
    b.ball(rubber, 0x60130f, 0, -0.068, 0.099, 0.055, 0.048, 0.022)
    b.ball(rubber, 0x1e0e0b, 0, -0.069, 0.107, 0.044, 0.038, 0.021)
    for (let j = -3; j < 4; j++) {
      const dx = j * 0.011
      b.box(
        skin,
        bone,
        dx,
        -0.042 - Math.abs(dx) * 0.2,
        0.128 - Math.abs(dx) * 0.23,
        0.009,
        0.014 + (j % 2) * 0.004,
        0.008,
      )
      b.box(skin, bone, dx, -0.095 - Math.abs(dx) * 0.16, 0.121 - Math.abs(dx) * 0.2, 0.008, 0.011, 0.01)
    }
    for (const a of [-1, 1]) {
      b.ball(skin, 0xb6937a, a * 0.094, 0.002, 0, 0.017, 0.039, 0.023)
      b.ball(rubber, 0x4a332c, a * 0.043, 0.038, 0.096, 0.04, 0.027, 0.024)
      b.ball(light, 0xffb950, a * 0.041, 0.036, 0.116, 0.014, 0.011, 0.011)
      b.ball(light, 0xfff7b9, a * 0.041, 0.036, 0.125, 0.006, 0.006, 0.004)
      b.add(
        skin,
        0xb1aa95,
        new T.SphereGeometry(1, 10, 6).scale(0.047, 0.014, 0.031),
        a * 0.044,
        0.062,
        0.093,
        0,
        0,
        a * 0.19,
      )
      b.ball(skin, 0xb4a790, a * 0.066, 0.003, 0.091, 0.031, 0.018, 0.02)
      b.ball(rubber, dark, a * 0.009, -0.013, 0.134, 0.008, 0.007, 0.006)
    }
    b.ball(skin, 0xa99680, 0, 0.015, 0.117, 0.016, 0.037, 0.024)
    b.ball(rubber, 0x635249, 0, 0.087, -0.018, 0.102, 0.088, 0.111)
    for (let i = 0; i < 23; i++) {
      const a = i * 2.4
      b.box(
        rubber,
        0x674839,
        0.089 * Math.cos(a),
        0.125 + Math.sin(i) * 0.014,
        0.088 * Math.sin(a) - 0.019,
        0.006,
        0.075,
        0.007,
        0,
        0,
        Math.cos(a) * 0.4,
      )
    }
    b.build(bare)
    const limbs = []
    for (const a of [-1, 1]) {
      const thigh = group(hips, a * 0.106, 0, 0),
        shin = group(thigh, 0, -0.435, 0)
      b.add(
        fabric,
        w,
        form(
          [
            [-0.49, 0.062, 0.062],
            [-0.39, 0.087, 0.09],
            [-0.21, 0.093, 0.105],
            [-0.06, 0.107, 0.118],
            [0.06, 0.098, 0.09],
          ],
          10,
        ),
        0,
        0,
        0,
      )
      b.box(fabric, w, a * 0.084, -0.225, 0, 0.055, 0.158, 0.125)
      b.build(thigh)
      b.add(
        fabric,
        w,
        form(
          [
            [-0.38, 0.073, 0.069],
            [-0.16, 0.078, 0.09, -0.019],
            [0, 0.079, 0.089],
            [0.055, 0.05, 0.052],
          ],
          10,
        ),
        0,
        0,
        0,
      )
      b.cyl(rubber, w, 0, -0.33, 0, 0.081, 0.19)
      b.ball(rubber, w, 0, -0.415, 0.05, 0.092, 0.083, 0.161)
      b.box(rubber, w, 0, -0.476, 0.052, 0.159, 0.04, 0.267)
      b.build(shin)
      const arm = group(body, a * 0.23, 0.493, 0),
        elbow = group(arm, 0, -0.32, 0)
      b.add(
        fabric,
        0xcbdddd,
        form(
          [
            [-0.38, 0.057, 0.059],
            [-0.22, 0.077, 0.074],
            [0, 0.087, 0.095],
            [0.067, 0.068, 0.063],
            [0.09, 0.013, 0.01],
          ],
          10,
        ),
        0,
        0,
        0,
      )
      b.cyl(jacket, w, 0, -0.13, 0, 0.085, 0.054)
      b.build(arm)
      b.add(
        fabric,
        w,
        form(
          [
            [-0.3, 0.05, 0.046],
            [-0.21, 0.061, 0.058],
            [-0.09, 0.074, 0.072],
            [0.042, 0.058, 0.057],
          ],
          10,
        ),
        0,
        0,
        0,
      )
      b.ball(rubber, w, 0, -0.326, 0, 0.044, 0.083, 0.06)
      for (let i = 0; i < 4; i++)
        b.box(
          rubber,
          w,
          -a * 0.012,
          -0.405 - (i % 3) * 0.009,
          i * 0.026 - 0.04,
          0.025,
          0.102,
          0.019,
          0,
          0,
          -a * 0.26,
        )
      b.ball(rubber, w, -a * 0.045, -0.346, 0.038, 0.029, 0.049, 0.024)
      b.build(elbow)
      limbs.push({ arm, elbow, thigh, shin, a })
    }
    const shade = mesh(
      root,
      new T.PlaneGeometry(1.9, 1.25),
      new T.MeshBasicMaterial({
        map: shadow,
        color: 0x000000,
        transparent: true,
        depthWrite: false,
        opacity: 0.96,
      }),
      0,
      0.035,
      0,
    )
    shade.rotation.x = -Math.PI / 2
    return { root, hips, body, head, limbs, mat, light, respirator, bare }
  }
  return (s) => {
    const all = [...s.mobs, ...s.dead]
    for (const [m, v] of active)
      if (!all.includes(m)) {
        active.delete(m)
        v.root.visible = false
        cache.push(v)
      }
    for (const m of all) {
      if (!active.has(m)) active.set(m, cache.pop() || model())
      const { root, body, head, hips, limbs, mat, light, respirator, bare } = active.get(m)
      if (m.boss && cap.parent !== head) {
        head.add(cap)
        body.add(regalia)
      }
      if (cap.parent === head) cap.visible = regalia.visible = !!m.boss
      bare.visible = !m.heavy && m.id % 3 !== 1
      respirator.visible = !bare.visible
      root.visible = true
      root.position.set(m.x, 0, m.z)
      root.rotation.y = m.angle
      root.scale.setScalar(m.scale)
      const fall = Math.min(1, (m.down || 0) * 2.1),
        wave = Math.sin(m.stride),
        lean = s.effects.freeze ? 0 : Math.sin(s.time * 3 + m.id),
        swing = m.attack ? Math.sin(Math.min(1, (1.65 - m.attack) * 1.65) * Math.PI) : 0
      hips.position.y = 0.93 - 0.035 * Math.abs(wave) - fall * 0.75 - Math.max(0, (m.down || 0) - 1) * 0.62
      hips.rotation.x = -fall * 1.58
      body.rotation.set(
        (m.stun ? 0.68 : 0.19) + lean * 0.055 + swing * 0.28 - m.flash * 2,
        0.13 * wave,
        0.095 * lean,
      )
      head.rotation.set(-0.15 + 0.11 * lean, 0.09 * wave, 0.28 * Math.sin(m.id + 1) + 0.11 * lean)
      for (const { arm, elbow, thigh, shin, a } of limbs) {
        const stride = wave * a
        thigh.rotation.x = -0.19 - stride * 0.45
        shin.rotation.x = 0.21 + Math.max(0, -Math.cos(m.stride) * a) * 0.7
        arm.rotation.set(
          m.stun ? 0.22 : -(0.95 + 0.39 * a * Math.cos(m.id * 3.8)) + stride * 0.32 - swing * 0.86,
          -a * 0.09,
          a * (0.17 + fall * 0.6),
        )
        elbow.rotation.x = -0.45 - 0.13 * lean
      }
      mat[1].color.setHex(
        m.boss ? 0xb84532 : m.heavy ? 0xff7d49 : m.fast ? 0xff956d : m.id % 2 ? 0x718da4 : 0xffffff,
      )
      for (const material of mat) material.emissive.setRGB(m.flash * 3, m.flash * 0.7, m.flash * 0.36)
      if (s.effects.freeze && !fall) for (const material of mat) material.emissive.setRGB(0.03, 0.23, 0.36)
      light.color.setHex(fall ? 0x161311 : m.heavy ? 0xff3d22 : 0xffffff)
    }
  }
}
export function emitter(parent, maps, outfit, held = true) {
  const root = group(parent),
    b = new Batch(),
    caseMat = lit(outfit[3]),
    metal = lit(maps[1]),
    glow = neon(),
    bright = 0xffffff
  // Induction rings with a visible energy core.
  b.box(caseMat, 0xcccccc, 0, -0.042, 0.03, 0.102, 0.13, 0.19)
  for (const a of [-1, 1]) {
    b.box(metal, 0xffffff, a * 0.057, 0.005, 0, 0.026, 0.095, 0.285, 0, 0.18)
    b.box(glow, bright, a * 0.072, 0.026, -0.016, 0.004, 0.012, 0.155)
    for (let i = 0; i < 5; i++)
      b.box(metal, 0xffffff, a * 0.057, 0.051, 0.09 - i * 0.025, 0.032, 0.016, 0.012)
  }
  b.cyl(glow, bright, 0, 0.006, -0.136, 0.031, 0.21, Math.PI / 2)
  for (let i = 0; i < 4; i++) {
    b.cyl(metal, 0xffffff, 0, 0.006, -0.12 - i * 0.037, 0.058, 0.021, Math.PI / 2)
    b.cyl(glow, bright, 0, 0.006, -0.117 - i * 0.037, 0.059, 0.006, Math.PI / 2)
  }
  b.box(metal, 0xabc3c2, 0, 0.012, 0.111, 0.094, 0.098, 0.046)
  for (let i = 0; i < 3; i++) b.box(glow, bright, 0, 0.035 - i * 0.018, 0.136, 0.056, 0.007, 0.002)
  if (held) {
    b.ball(caseMat, 0xeeeeee, 0.01, -0.092, 0.083, 0.062, 0.066, 0.099)
    for (let i = 0; i < 4; i++)
      b.ball(caseMat, 0xbcbcbe, -0.032, -0.058 - 0.022 * i, 0.034, 0.041, 0.015, 0.048)
    b.ball(caseMat, 0xffffff, 0.048, -0.064, 0.065, 0.028, 0.029, 0.078)
    b.cyl(caseMat, 0x999e9f, 0.01, -0.129, 0.157, 0.065, 0.115, 2.25)
    b.cyl(metal, 0x9da2aa, 0.01, -0.144, 0.178, 0.072, 0.036, 2.25)
    b.cyl(glow, bright, 0.01, -0.152, 0.187, 0.073, 0.006, 2.25)
    b.ball(caseMat, 0x747980, 0.01, -0.166, 0.199, 0.063, 0.056, 0.055)
  } else {
    b.box(caseMat, 0x989693, 0, -0.126, 0.066, 0.079, 0.175, 0.087, 0, 0.12, 0.07, 0.26)
  }
  b.build(root)
  const variants = {}
  for (const key of Object.keys(guns)) {
    const part = group(root),
      d = new Batch()
    variants[key] = part
    if (key === 'wraith') {
      d.box(metal, 0x9da7ac, 0, 0.018, -0.19, 0.118, 0.118, 0.39, 0, 0.2)
      for (const a of [-1, 1]) {
        d.box(caseMat, 0x999999, a * 0.069, 0.015, -0.206, 0.03, 0.118, 0.33)
        d.box(glow, 0xffffff, a * 0.086, 0.016, -0.206, 0.004, 0.012, 0.31)
        for (let j = 0; j < 9; j++)
          d.box(metal, 0xbaa288, a * 0.064, 0.073, -0.07 - j * 0.034, 0.049, 0.02, 0.014)
        d.box(caseMat, 0x888888, a * 0.047, 0.102, 0.02, 0.014, 0.088, 0.046)
      }
      d.box(metal, 0xb2a08d, 0, 0.146, 0.02, 0.11, 0.014, 0.04)
      d.box(glow, 0xffffff, 0, 0.108, 0.016, 0.006, 0.006, 0.004)
    } else if (key === 'tempest') {
      for (const a of [-1, 1]) {
        d.cyl(metal, 0xcda080, 0.077 * a, 0.01, -0.146, 0.074, 0.42, Math.PI / 2)
        for (let j = 0; j < 5; j++)
          d.cyl(glow, 0xffffff, a * 0.077, 0.01, -0.055 - j * 0.068, 0.076, 0.014, Math.PI / 2)
        d.cyl(caseMat, 0x797979, a * 0.078, 0.011, 0.068, 0.069, 0.046, Math.PI / 2)
        d.cyl(glow, 0xffffff, a * 0.078, 0.011, 0.094, 0.042, 0.009, Math.PI / 2)
      }
    } else if (key === 'phantom') {
      for (const a of [-1, 1]) {
        d.add(metal, 0xc5cde8, new T.TorusGeometry(0.114, 0.015, 8, 26), 0, 0.016, a * 0.08 - 0.17)
        d.add(glow, 0xffffff, new T.TorusGeometry(0.094, 0.008, 6, 24), 0, 0.016, a * 0.08 - 0.17)
        d.ball(glow, 0xffffff, a * 0.096, 0.048, -0.315, 0.022, 0.022, 0.082)
      }
      d.ball(glow, 0xffffff, 0, 0.084, -0.15, 0.061, 0.061, 0.065)
    }
    d.build(part)
  }
  function configure(id) {
    for (const k in variants) variants[k].visible = k === id
    glow.color.setHex(guns[id].color)
  }
  configure('arc')
  return { root, glow, configure }
}
