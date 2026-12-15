import * as T from './assets/three.module.min.js'
import { Batch, group, mesh, neon, lit, texture } from './geometry.js'
import { partitions, seats, beds } from './survival.js'
import { mystery } from './mystery.js'
import { emitter } from './arsenal.js'

export function cinema(scene, maps, outfit, velvet, film, { point, halo, sign, shaft, dark }) {
  const [curtain, paper, wood, carpet] = velvet.map((m) => lit(m))
  const [tile, iron, stone, concrete] = maps.map((m) => lit(m))
  const solid = lit(),
    bulbs = neon(),
    gold = 0xd8a657,
    cream = 0xffe3a0,
    black = 0x130e11,
    W = 0xffffff,
    H = Math.PI / 2
  const b = new Batch(),
    box = b.box.bind(b),
    cyl = b.cyl.bind(b)
  function shade(x, z, w, d) {
    b.add(dark, 0, new T.PlaneGeometry(w, d), x, 0.034, z, -H)
  }
  // The platform, auditorium and two service rooms share solid boundaries.
  for (const [x, z, w, d, h] of partitions) {
    box(z === 0 ? paper : tile, W, x, h * 0.5, z, w, h, d, 0, 2.4)
    for (const y of [0.16, 3.38]) box(iron, W, x, y, z, w + 0.04, 0.19, d + 0.04, 0, 1)
  }
  for (const z of [4, -14]) {
    box(iron, W, 7.2, 4.65, z, 0.41, 2.7, 3, 0, 1.6)
    for (const a of [-1, 1]) box(iron, W, 7.2, 1.69, z + a * 1.53, 0.61, 3.38, 0.17, 0, 1)
  }
  for (const [x, z, w] of [
    [16, 0, 2.6],
    [11.4, -10, 2.8],
  ]) {
    box(iron, W, x, 4.05, z, w, 1.9, 0.44, 0, 1.7)
    for (const a of [-1, 1]) box(iron, W, x + (a * w) / 2, 1.56, z, 0.2, 3.12, 0.58, 0, 1)
  }
  for (const [z, d, wall, floor] of [
    [5, 10, concrete, carpet],
    [-5, 10, tile, stone],
    [-14, 8, concrete, wood],
  ]) {
    box(floor, W, 13.5, -0.1, z, 13, 0.2, d, 0, 3)
    box(wall, W, 20.15, 2.5, z, 0.3, 5, d, 0, 2)
    box(concrete, 0x897d74, 13.6, 5, z, 13.2, 0.22, d, 0, 3)
    for (const y of [0.18, 1.2, 4.46]) box(wood, W, 19.96, y, z, 0.12, 0.15, d, 0, 1)
  }
  box(iron, W, 13.5, 2.5, -18.12, 13, 5, 0.24, 0, 2.5)
  for (const z of [1.2, 8.8]) {
    box(paper, W, 7.42, 2.45, z, 0.05, 4.9, 2.45, 0, 2.45)
    for (const y of [0.3, 1.25, 4.35]) {
      if (z < 5) {
        box(solid, gold, 11.05, y, 0.265, 7.25, 0.045, 0.05)
        box(solid, gold, 18.66, y, 0.265, 2.63, 0.045, 0.05)
      } else box(solid, gold, 13.7, y, 9.91, 12.3, 0.045, 0.05)
    }
  }
  // Bulb-lined marquee and carved red proscenium.
  sign('GRAND  CINEMA', 6.85, 3.62, 4, 3.95, 0.67, -H, '#ffe9a4', '#651207')
  sign('PLATFORM', 7.54, 3.64, 4, 3.1, 0.52, H)
  sign('WARD   06', 16, 3.46, 0.34, 2.6, 0.49, 0, '#ff7755')
  sign('PROJECTION', 11.4, 3.5, -9.66, 2.8, 0.5)
  sign('CINEMA', 16, 3.5, -0.34, 2.7, 0.52, Math.PI)
  sign('WARD   06', 11.4, 3.5, -10.34, 2.8, 0.5, Math.PI)
  sign('NORTH RELAY', 7.52, 3.64, -14, 3.3, 0.5, H)
  sign('PROJECTION', 6.87, 3.64, -14, 3.3, 0.5, -H)
  for (const y of [3.15, 4.09])
    for (let j = -9; j <= 9; j++) b.ball(bulbs, cream, 6.73, y, 4 + j * 0.22, 0.055, 0.055, 0.055, 6)
  box(wood, W, 18.95, 0.19, 5, 2, 0.38, 8, 0, 1.4)
  box(solid, gold, 17.93, 0.34, 5, 0.05, 0.05, 8)
  for (const z of [1, 9]) {
    box(curtain, W, 19.14, 2.6, z, 0.65, 4.6, 1.91)
    for (let i = -3; i <= 3; i++) cyl(curtain, 0xe37871, 18.76, 2.57, z + i * 0.25, 0.17, 4.42)
    for (const x of [8.4, 11, 14, 17.3]) {
      const p = z < 5 ? 0.43 : 9.57
      cyl(solid, gold, x, 2.48, p, 0.045, 1.3)
      cyl(bulbs, cream, x, 2.56, p, 0.081, 0.58)
      halo(x, 2.58, p, 1.75, 0xff8e32, 0.61)
    }
  }
  box(curtain, W, 18.78, 4.43, 5, 0.3, 0.96, 9.9)
  box(solid, black, 19.53, 2.3, 5, 0.21, 3.88, 6.96)
  const screen = new T.MeshBasicMaterial({ map: film })
  const picture = mesh(scene, new T.PlaneGeometry(6.64, 3.56), screen, 19.37, 2.29, 5)
  picture.rotation.y = -H
  for (let i = 0; i < 16; i++) b.ball(bulbs, cream, 18.04, 0.42, 1.25 + i * 0.5, 0.04, 0.045, 0.04, 6)
  for (const x of [10, 13.3, 16.6]) {
    box(wood, W, x, 4.78, 5, 0.26, 0.31, 10, 0, 1.2)
    cyl(solid, gold, x, 4.32, 5, 0.025, 1)
    for (const r of [0.52, 0.37]) {
      b.add(solid, gold, new T.TorusGeometry(r, 0.038, 5, 24), x, 3.89 - r * 0.42, 5, H)
      for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 5
        cyl(bulbs, cream, x + r * Math.cos(a), 3.99 - r * 0.42, 5 + r * Math.sin(a), 0.034, 0.22, 0, 0, 6)
      }
    }
    halo(x, 3.76, 5, 3, 0xffb356, 0.48)
  }
  for (const [x, z] of seats) {
    shade(x, z, 2.4, 5)
    for (const k of [-0.8, 0, 0.8]) {
      const p = z + k
      box(wood, W, x, 0.22, p, 0.53, 0.41, 0.62)
      box(curtain, 0xe08073, x, 0.49, p, 0.71, 0.17, 0.7)
      box(curtain, 0xe0877f, x - 0.31, 0.77, p, 0.17, 0.67, 0.7, 0, 0, 0.09)
      b.ball(curtain, 0xea847a, x - 0.344, 1.07, p, 0.09, 0.138, 0.35, 8)
      for (const a of [-1, 1]) {
        box(wood, W, x, 0.53, p + a * 0.358, 0.65, 0.39, 0.08)
        box(solid, gold, x, 0.742, p + a * 0.358, 0.69, 0.035, 0.097)
      }
    }
  }
  // Abandoned medical supplies, cable loops and numbered isolation bays.
  for (const [x, z] of beds) {
    cyl(solid, 0x697973, x - 0.87, 1.22, z + 0.44, 0.018, 2.42)
    cyl(solid, 0x777777, x - 0.68, 2.4, z + 0.44, 0.016, 0.38, 0, H)
    box(concrete, 0xadc2b0, x - 0.56, 2.16, z + 0.44, 0.18, 0.34, 0.06)
    box(solid, 0x7a281c, x - 0.56, 2.06, z + 0.44, 0.176, 0.082, 0.064)
    b.add(
      solid,
      0x221615,
      new T.TubeGeometry(
        new T.CatmullRomCurve3([
          new T.Vector3(x - 0.56, 2, z + 0.44),
          new T.Vector3(x - 0.44, 1.27, z + 0.51),
          new T.Vector3(x - 0.64, 0.76, z + 0.53),
          new T.Vector3(x, 0.83, z + 0.3),
        ]),
        13,
        0.009,
        4,
      ),
      0,
      0,
      0,
    )
  }
  for (const [z, n] of [
    [-2, '01'],
    [-5, '02'],
    [-8, '03'],
  ]) {
    sign('BAY    /    ' + n, 19.6, 3.69, z, 1.55, 0.39, -H, '#ffad71')
    for (let j = 0; j < 14; j++) {
      const x = 9.5 + Math.random() * 9
      box(concrete, 0xe4deca, x, 0.027, z + Math.random() * 2, 0.19, 0.004, 0.28, Math.random() * 6, 0.6)
    }
  }
  // Wall purchase, medical cots and service hatch.
  sign('WRAITH    /    300', 13, 2, 9.78, 2.7, 0.52, Math.PI, '#ffd58b')
  const display = emitter(scene, maps, outfit, false)
  display.configure('wraith')
  display.root.position.set(13, 1.39, 9.65)
  display.root.rotation.y = H
  display.root.scale.setScalar(2.2)
  for (const [x, z] of beds) {
    shade(x, z, 4.5, 2.2)
    box(iron, W, x, 0.51, z, 2.13, 0.16, 1.03)
    box(concrete, 0xffead2, x, 0.69, z, 2, 0.25, 0.98, 0, 0.85)
    b.ball(concrete, 0xfbf2da, x - 0.63, 0.86, z, 0.28, 0.13, 0.43)
    for (const a of [-1, 1])
      for (const k of [-1, 1]) {
        cyl(solid, 0x859598, x + a, z === -3 ? 0.62 : 0.56, z + k * 0.48, 0.034, 1.1)
        cyl(solid, 0x859598, x + a, 1, z, 0.03, 1, H)
        b.ball(solid, black, x + a, 0.09, z + k * 0.48, 0.09, 0.09, 0.05)
      }
  }
  for (const z of [-2, -5, -8]) {
    box(iron, W, 13.5, 4.67, z, 2.95, 0.24, 0.62)
    for (const a of [-0.17, 0.17]) cyl(bulbs, 0xcbfffc, 13.5, 4.51, z + a, 0.048, 2.7, 0, H)
    halo(13.5, 4.37, z, 3.2, 0x8cfff8)
    b.add(shaft, W, new T.PlaneGeometry(3.4, 4.6), 13.5, 2.3, z)
    box(iron, W, 19.87, 2, z, 0.29, 3.35, 2.5, 0, 1.8)
    for (let k = -3; k < 4; k++) box(wood, W, 19.65, 1.85 + 0.29 * k, z, 0.11, 0.19, 2.55, 0, 1, 0, k * 0.048)
  }
  sign('ISOLATION    +', 13, 2.7, -0.38, 3, 0.56, Math.PI, '#c9fafa')
  // Old projector and powered transit ring.
  box(iron, W, 15.7, 0.58, -14, 1.4, 1.16, 1, 0, 1)
  box(solid, black, 15.7, 1.44, -14, 1, 0.56, 0.58)
  for (const a of [-1, 1]) {
    cyl(solid, 0x697072, 15.7 + a * 0.38, 1.92, -14, 0.34, 0.23, H)
    for (let j = 0; j < 6; j++)
      cyl(
        solid,
        black,
        15.7 + a * 0.38 + 0.215 * Math.cos(j * 1.047),
        1.92 + 0.215 * Math.sin(j * 1.047),
        -14,
        0.075,
        0.25,
        H,
      )
  }
  cyl(bulbs, cream, 16.3, 1.45, -14, 0.137, 0.39, 0, H)
  sign('RETURN   /   04', 19.68, 3.3, -14, 3.6, 0.58, -H)
  const rift = neon()
  const ringGlow = halo(19.44, 1.55, -14, 5.6, 0x79ecff, 0.64)
  const portal = group(scene, 19.47, 1.55, -14)
  const whirl = new Batch()
  for (let i = 0; i < 52; i++) {
    const angle = i * 2.4,
      r = 0.15 + 1.11 * Math.sqrt(i / 52)
    whirl.ball(
      rift,
      0xbafcff,
      Math.sin(i) * 0.12,
      r * Math.cos(angle),
      r * Math.sin(angle),
      0.022,
      0.022,
      0.022,
      5,
    )
  }
  whirl.build(portal)
  for (const r of [1.3, 1.44])
    b.add(rift, 0x91ecff, new T.TorusGeometry(r, 0.05, 8, 48), 19.58, 1.55, -14, 0, H)
  for (let x = 8; x <= 19; x += 1.4) {
    box(wood, W, x, 1.6, -17.74, 1.3, 3.2, 0.5, 0, 1)
    for (let y = 0.3; y < 3; y += 0.5) {
      box(iron, W, x, y, -17.42, 1.34, 0.08, 0.62, 0, 0.6)
      const count = Math.floor(Math.random() * 4)
      for (let i = 0; i < count; i++) {
        const u = x - 0.4 + 0.4 * i
        cyl(iron, W, u, y + 0.236, -17.32, 0.185, 0.35, H, 0, 12)
        cyl(solid, 0xc8b992, u, y + 0.236, -17.13, 0.087, 0.01, H, 0, 10)
      }
    }
  }
  const shutter = group(scene),
    seal = group(scene)
  for (const [parent, x, z, w, angle] of [
    [shutter, 16, 0, 2.63, 0],
    [seal, 7.2, -14, 3, H],
  ]) {
    const d = new Batch()
    d.box(iron, W, x, 1.6, z, w, 3.2, 0.35, angle, 1.4)
    for (const y of [0.33, 1.2, 2.06]) d.box(wood, W, x, y, z, w, 0.25, 0.41, angle, 0.9)
    d.box(bulbs, 0xff3b14, x, 2.67, z, w * 0.78, 0.055, 0.43, angle)
    d.build(parent)
  }
  const updateBoxes = mystery(scene, maps, outfit, wood, halo, shade)
  b.build(scene)
  const apparition = haunt(scene, velvet[0], maps[3], film)
  const lamp = point(15.6, 2.98, 5, 0xff7231, 58, 11)
  return (s, camera, hand) => {
    const t = s.time
    apparition(s)
    shutter.visible = !s.ward
    seal.visible = !s.power
    ringGlow.visible = portal.visible = s.power && !s.warp
    portal.rotation.x = t * 0.84
    rift.color.setHex(s.power && !s.warp ? 0xffffff : 0x241c20)
    screen.color.setScalar(s.dark ? 0.025 : 0.4 + 0.07 * Math.sin(t * 7))
    const ward = s.p.z < 0,
      projector = s.p.z < -10
    lamp.position.set(ward ? 14 : 15.6, 3, projector ? -14 : ward ? -5 : 5)
    lamp.color.setHex(projector ? 0xa87efa : ward ? 0x84fff6 : 0xff7231)
    lamp.intensity = s.dark ? 0.88 : 8.4
    if (s.p.z > 10) {
      const hall = s.p.x < 2,
        cold = s.p.x > 11
      lamp.position.set(hall ? -2.5 : cold ? 15.5 : 6.5, 3.26, hall ? 16 : cold ? 14.3 : 17.6)
      lamp.color.setHex(hall ? 0xffac5b : cold ? 0x49dfff : 0xff4415)
      lamp.intensity = s.dark ? 0.96 : 9.7
    }
    lamp.intensity *= 1 - 0.91 * s.dread
    screen.color.multiplyScalar(1 - 0.94 * s.dread)
    if (s.p.x < -5.3 && s.p.z >= -10) {
      const i = s.p.z < 0 ? 0 : s.p.z < 10 ? 1 : 2
      const r = s.roomShock
      const burst = r?.struck ? Math.exp(-5 * (r.age - r.hit)) : 0
      lamp.position.set(-12.14, [3.02, 3.65, 3.45][i], [-5.8, 5, 16.48][i])
      lamp.color.setHex(burst > 0.51 ? 0xfe4220 : [0x9de4ed, 0xff7a37, 0xffc87e][i])
      lamp.intensity = (s.dark ? 1 : [6.2, 9, 6.1][i]) * (1 - 0.76 * s.dread) + burst * 34
    }
    updateBoxes(s, camera, hand)
  }
}

// During a power cut the figure from the film appears in the nearest clear aisle.
function haunt(scene, cloth, skin, film) {
  const ghost = group(scene),
    head = group(ghost, 0, 1.88, 0.08)
  const b = new Batch(),
    dress = lit(cloth, { specular: 0x030303 }),
    face = lit(skin, { emissive: 0x302e25 }),
    black = 0x080709
  const skirt = new T.CylinderGeometry(0.155, 0.36, 1.28, 32, 10)
  const pts = skirt.attributes.position
  for (let i = 0; i < pts.count; i++) {
    const a = Math.atan2(pts.getX(i), pts.getZ(i))
    const pleat = 1 + 0.105 * Math.cos(15 * a)
    pts.setXYZ(i, pts.getX(i) * pleat, pts.getY(i) + 0.04 * Math.sin(9 * a), pts.getZ(i) * pleat)
  }
  skirt.computeVertexNormals()
  b.add(dress, 0x261d26, skirt, 0, 0.64, 0)
  b.ball(dress, 0x372632, 0, 1.42, 0, 0.236, 0.34, 0.16)
  b.cyl(dress, black, 0, 1.71, 0.06, 0.086, 0.19)
  for (const side of [-1, 1]) {
    b.ball(dress, 0x251d26, side * 0.21, 1.55, 0, 0.104, 0.15, 0.124)
    b.add(
      dress,
      0x211820,
      new T.CylinderGeometry(0.079, 0.115, 0.61, 10),
      side * 0.275,
      1.24,
      0.035,
      -0.13,
      0,
      side * 0.18,
    )
    b.ball(face, 0x93827a, side * 0.33, 0.89, 0.086, 0.042, 0.103, 0.057)
    for (let j = 0; j < 4; j++)
      b.cyl(face, 0xb5adaa, side * 0.324, 0.802, 0.05 + 0.023 * j, 0.011, 0.14, 0.06, side * 0.06, 6)
  }
  b.build(ghost)
  // Project the silver-gelatin portrait onto a tapered head with brow and nose relief.
  const skull = new T.SphereGeometry(1, 40, 28),
    { position, uv } = skull.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    const nose = Math.exp(-45 * x * x - 13 * (y + 0.07) ** 2) * 0.031
    const brow = Math.exp(-25 * (y - 0.29) ** 2) * 0.012
    const hollow = Math.exp(-60 * (y - 0.12) ** 2 - 45 * (Math.abs(x) - 0.36) ** 2) * 0.017
    position.setXYZ(
      i,
      x * 0.135 * (1 + Math.min(y, 0) * 0.23),
      y * 0.181,
      z * 0.147 + (z > 0 ? nose + brow - hollow : 0),
    )
    uv.setXY(i, 0.488 + x * 0.158 - y * 0.047, 0.65 + y * 0.336 + x * 0.08)
  }
  skull.computeVertexNormals()
  b.add(
    lit(film, { emissiveMap: film, emissive: 0xaaaaaa, specular: 0x050505 }),
    0xffffff,
    skull,
    0,
    0,
    0.038,
  )
  b.ball(dress, black, 0, 0.038, -0.049, 0.154, 0.19, 0.14)
  for (const a of [-1, 1]) {
    for (let j = 0; j < 22; j++) {
      const u = j / 21,
        len = 0.38 + 0.29 * Math.random(),
        x = a * (0.112 + 0.035 * Math.sin(u * Math.PI))
      const path = new T.CatmullRomCurve3([
        new T.Vector3(a * 0.055, 0.178, 0.04 - u * 0.08),
        new T.Vector3(x, 0.049, 0.124 - u * 0.22),
        new T.Vector3(x + a * 0.034, -0.115, 0.135 - u * 0.19),
        new T.Vector3(x + a * 0.065, -len * 0.61, 0.168 - u * 0.24),
        new T.Vector3(x + a * (0.085 + 0.038 * Math.sin(j)), -len, 0.185 - u * 0.19),
      ])
      b.add(dress, black, new T.TubeGeometry(path, 12, 0.006 + Math.random() * 0.006, 4), 0, 0, 0)
    }
  }
  b.build(head)
  const ash = new T.BufferGeometry(),
    seeds = []
  for (let i = 0; i < 144; i++)
    seeds.push([Math.random() * Math.PI * 2, 0.3 + Math.random() * 1.45, Math.random()])
  const ashPos = new T.BufferAttribute(new Float32Array(seeds.length * 3), 3)
  ash.setAttribute('position', ashPos)
  const motes = new T.Points(
    ash,
    new T.PointsMaterial({
      size: 0.03,
      color: 0xbfffff,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  motes.frustumCulled = false
  scene.add(motes)
  return (s) => {
    motes.visible = !!s.banish
    if (s.banish) {
      const u = (s.time - s.banish.start) / 0.83
      motes.position.set(s.banish.x, 0, s.banish.z)
      motes.material.opacity = 1 - u * u
      seeds.forEach(([angle, height, k], i) => {
        const a = angle + u * 2,
          r = 0.12 + Math.sqrt(u) * (0.25 + k)
        ashPos.setXYZ(i, r * Math.cos(a), height + u * (1.6 - k) - u * u * 0.4, r * Math.sin(a))
      })
      ashPos.needsUpdate = true
    }

    const h = s.haunt
    ghost.visible = !!h && s.dark > 0
    if (!ghost.visible) return
    const { x, z } = s.p,
      { x: gx, z: gz } = h
    ghost.visible = Math.hypot(x - gx, z - gz) > 1.08
    const tremor = Math.pow(h.focus, 3)
    const appear = T.MathUtils.smoothstep(h.age, 0, 0.34)
    ghost.position.set(
      gx + tremor * 0.042 * Math.sin(s.time * 64),
      -0.23 * (1 - appear) + 0.052 * Math.sin(s.time * 3),
      gz,
    )
    ghost.scale.set(1 - tremor * 0.29, appear * (1 + tremor * 0.14), 1)
    head.rotation.x = -0.38 + 0.43 * appear + 0.11 * Math.sin(h.age * 4)
    ghost.rotation.y = Math.atan2(x - gx, z - gz)
    head.rotation.z = 0.46 * Math.sin(h.age * 2.3) + tremor * 0.18 * Math.sin(s.time * 55)
  }
}
