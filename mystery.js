import * as T from './assets/three.module.min.js'
import { Batch, group, mesh, neon, lit, texture, V } from './geometry.js'
import { boxInReach, boxes, guns, prizes, clicks, drawTime, collectTime } from './survival.js'
import { emitter } from './arsenal.js'

const H = Math.PI / 2,
  clamp = (t) => Math.min(1, Math.max(0, t))
const ease = (t) => T.MathUtils.smoothstep(t, 0, 1)
const gold = 0xe2ac55,
  bronze = 0x945f29,
  black = 0x21140e
function plaque() {
  return texture(768, 200, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, '#442b24')
    bg.addColorStop(0.55, '#1a1113')
    bg.addColorStop(1, '#241a13')
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.lineWidth = 5
    c.strokeStyle = '#cb9152'
    c.strokeRect(5, 5, w - 10, h - 10)
    c.lineWidth = 2
    c.strokeRect(16, 16, w - 32, h - 32)
    c.fillStyle = '#ffdf9e'
    c.textAlign = 'center'
    c.font = '100px Anton'
    c.fillText('MYSTERY BOX', 384, 139)
    for (const x of [82, 686]) {
      c.save()
      c.translate(x, 100)
      c.rotate(Math.PI / 4)
      c.strokeRect(-35, -35, 70, 70)
      c.restore()
      c.font = '56px Anton'
      c.fillText('?', x, 124)
    }
    c.globalAlpha = 0.32
    c.fillStyle = '#25120a'
    for (let i = 0; i < 2900; i++) c.fillRect(Math.random() * w, Math.random() * h, Math.random() * 5, 2)
  })
}

function makeCase(scene, key, maps, outfit, wood, halo) {
  const [x, z] = boxes[key],
    chest = group(scene, x, 0, z)
  const dark = lit(),
    metal = lit(maps[1], { specular: 0x6c5130, shininess: 36 }),
    brass = lit(null, { specular: 0xba8551, shininess: 42 })
  const bulb = neon(),
    face = neon(plaque()),
    b = new Batch()
  const trim = (y, depth, w) => b.box(brass, gold, 0, y, 0, w, 0.029, depth)
  for (let i = 0; i < 5; i++) b.box(wood, 0xffd6aa, 0, 0.129 + i * 0.136, 0, 1.71, 0.132, 0.808, 0, 0.83)
  for (const y of [0.084, 0.729]) trim(y, 0.84, 1.76)
  b.box(dark, black, 0, 0.756, 0, 1.68, 0.035, 0.796)
  b.box(bulb, 0xffc460, 0, 0.784, 0, 1.69, 0.023, 0.807)
  for (const a of [-1, 1]) {
    b.box(metal, bronze, a * 0.746, 0.42, 0, 0.135, 0.752, 0.854, 0, 0.44)
    b.box(brass, gold, a * 0.746, 0.42, 0, 0.069, 0.75, 0.864)
    b.box(metal, 0x91633f, 0, 0.422, a * 0.427, 1.35, 0.404, 0.048)
    b.add(face, 0xffffff, new T.PlaneGeometry(1.31, 0.344), 0, 0.422, a * 0.454, 0, a === 1 ? 0 : Math.PI)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++)
        b.cyl(brass, gold, a * 0.746, 0.13 + j * 0.18, side * 0.438, 0.018, 0.018, H, 0, 10)
      b.box(metal, bronze, a * 0.793, 0.103, side * 0.37, 0.195, 0.162, 0.172)
      b.box(brass, gold, a * 0.793, 0.175, side * 0.37, 0.2, 0.023, 0.18)
    }
    for (let j = -5; j <= 5; j++) b.ball(bulb, 0xffcb6f, j * 0.115, 0.68, a * 0.425, 0.015, 0.015, 0.014, 6)
  }
  b.build(chest)
  const lid = group(chest, 0, 0.797, -0.414)
  b.box(wood, 0xeabd91, 0, 0.083, 0.414, 1.736, 0.168, 0.835, 0, 0.879)
  for (const y of [0.015, 0.153]) b.box(brass, bronze, 0, y, 0.414, 1.766, 0.027, 0.86)
  b.box(dark, black, 0, -0.003, 0.414, 1.52, 0.018, 0.706)
  for (const a of [-1, 1]) {
    b.box(metal, gold, a * 0.748, 0.082, 0.414, 0.142, 0.208, 0.87)
    b.box(brass, gold, a * 0.748, 0.084, 0.414, 0.065, 0.22, 0.884)
    for (let j = 0; j < 4; j++) b.cyl(brass, gold, a * 0.748, 0.202, 0.124 + 0.191 * j, 0.021, 0.02)
    for (const z of [0.099, 0.733]) b.box(brass, gold, 0, -0.016, z, 1.4, 0.012, 0.016)
  }
  for (let i = 0; i < 28; i++) {
    const angle = (i * Math.PI) / 14,
      r = 0.196
    b.box(
      bulb,
      0xf5b649,
      r * Math.sin(angle),
      -0.017,
      0.414 + r * Math.cos(angle),
      0.013,
      0.008,
      i % 2 ? 0.068 : 0.171,
      angle,
    )
  }
  b.cyl(brass, gold, 0, -0.017, 0.414, 0.123, 0.014, 0, 0, 32)
  b.cyl(dark, black, 0, -0.026, 0.414, 0.108, 0.014, 0, 0, 32)
  b.build(lid)
  const latches = []
  for (const a of [-1, 1]) {
    const latch = group(lid, a * 0.491, 0.14, 0.861)
    b.box(brass, bronze, 0, -0.118, 0, 0.106, 0.254, 0.039)
    b.box(brass, gold, 0, -0.108, 0.018, 0.061, 0.199, 0.015)
    b.cyl(metal, 0x82785e, 0, 0, 0, 0.033, 0.15, 0, H)
    b.cyl(dark, black, 0, -0.176, 0.029, 0.019, 0.012, H)
    b.build(latch)
    latches.push(latch)
  }

  const prize = emitter(chest, maps, outfit, false),
    flare = halo(x, 1, z, 2.6, 0xffae35)
  const source = group(chest, 0, 0.801, 0)
  const rays = neon(null, {
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const verts = [],
    colors = []
  for (let i = 0; i < 27; i++) {
    const u = Math.sin(17 * i),
      v = Math.cos(3 * i),
      h = 0.72 + (i % 8) * 0.18
    const a = u * 0.63,
      b = v * 0.19
    verts.push(
      a - 0.03,
      0,
      b,
      a + 0.03,
      0,
      b,
      a * 1.65 + 0.14,
      h,
      b * 2.3,
      a - 0.03,
      0,
      b,
      a * 1.65 + 0.14,
      h,
      b * 2.3,
      a * 1.65 - 0.14,
      h,
      b * 2.3,
    )
    colors.push(1, 0.67, 0.19, 1, 0.58, 0.12, 0, 0, 0, 1, 0.57, 0.14, 0, 0, 0, 0, 0, 0)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const beams = mesh(source, geo, rays)
  const dust = new T.BufferGeometry(),
    n = 104,
    pos = new T.BufferAttribute(new Float32Array(n * 3), 3)
  dust.setAttribute('position', pos)
  const sparks = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xffda80,
      size: 0.019,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  sparks.frustumCulled = false
  source.add(sparks)

  const sign = texture(768, 128, () => {})
  sign.anisotropy = 4
  const label = mesh(
    chest,
    new T.PlaneGeometry(1.78, 0.297),
    new T.MeshBasicMaterial({ map: sign, transparent: true, depthWrite: false }),
    0,
    1.21,
    0,
  )
  let last = ''
  function title(text) {
    if (text === last) return
    last = text
    const c = sign.image.getContext('2d')
    c.clearRect(0, 0, 768, 128)
    c.fillStyle = 'rgba(19,12,12,.93)'
    c.beginPath()
    c.moveTo(5, 63)
    c.lineTo(44, 10)
    c.lineTo(724, 10)
    c.lineTo(763, 63)
    c.lineTo(724, 118)
    c.lineTo(44, 118)
    c.closePath()
    c.fill()
    c.strokeStyle = '#d29e54'
    c.lineWidth = 4
    c.stroke()
    c.font = '68px Anton'
    c.fillStyle = '#ffe6a0'
    c.textAlign = 'center'
    c.fillText(text, 384, 93, 664)
    sign.needsUpdate = true
  }
  const grasp = mesh(
    chest,
    new T.TorusGeometry(1, 0.035, 5, 36),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.86, depthWrite: false }),
  )
  const turnQ = new T.Quaternion()
  const target = V(),
    toward = V()
  return (s, camera, light, hand) => {
    const r = s.roll?.key === key ? s.roll : null,
      t = s.time
    chest.visible = flare.visible = !!r || Math.hypot(s.p.x - x, s.p.z - z) < 14
    if (!chest.visible) return
    const near = boxInReach(s, key)
    const opening = r?.phase === 'opening',
      taking = r?.phase === 'collect',
      ready = r?.phase === 'ready'
    const age = r?.age || 0,
      close = taking ? clamp(age / (r.side ? 0.26 : collectTime)) : 0
    const open = r ? (opening ? ease((age - 0.17) / 0.46) : 1 - ease((close - 0.31) / 0.69)) : 0
    const jiggle = opening ? Math.sin(age * 65) * 0.015 * (1 - ease(age / 0.27)) : 0
    const bounce =
      opening && age > 0.63 ? 0.124 * Math.sin((age - 0.63) * 19) * Math.exp(-7 * (age - 0.63)) : 0
    lid.rotation.x = -open * 1.69 - bounce
    lid.position.y = 0.797 + jiggle
    latches.forEach((l, i) => (l.rotation.x = -1.42 * (opening ? ease((age - i * 0.05) / 0.15) : open)))
    bulb.color.setScalar(0.68 + 0.21 * Math.sin(t * 2.7) + 0.43 * open)
    flare.material.opacity = 0.19 + 0.08 * Math.cos(t * 2.1) + open * 0.61
    flare.position.y = 0.84 + open * 0.21
    source.visible = open > 0.005
    label.visible = (!r && near && !s.roll) || ready
    if (label.visible) {
      const action = s.manualMagazines ? (ready ? 'GRIP' : 'R GRIP') : 'E'
      title(
        ready
          ? action + '   TAKE  ' + guns[r.id].name.toUpperCase()
          : action + '   ' + (!s.draws ? 'FREE DRAW' : 'DRAW   /   200 SCRAP'),
      )
      label.position.y = (ready ? 2.19 : 1.26) + 0.021 * Math.sin(t * 2.6)
      camera.getWorldPosition(target)
      label.lookAt(target)
      label.scale.setScalar(Math.min(1, 0.54 + 0.2 * Math.hypot(s.p.x - x, s.p.z - z)))
    }
    grasp.visible = false
    const item = prize.root
    item.visible = !!r && open > 0.14 && (!!r.side || close < 0.96)
    if (!r) return
    light.position.set(x, 1.23, z + 0.24)
    light.intensity = open * (ready ? 3.3 : 2.35)
    beams.rotation.y = 0.2 * Math.sin(t * 3)
    rays.opacity = open * (ready ? 0.32 : 0.205)
    sparks.material.opacity = open
    for (let j = 0; j < n; j++) {
      const u = (t * (0.43 + 0.035 * (j % 16)) + j * 0.617) % 1
      pos.setXYZ(
        j,
        Math.sin(j * 43) * 0.6 + u * 0.17 * Math.sin(j + u * 5),
        u * (1.5 + (j % 4) * 0.14),
        Math.cos(j * 5) * 0.285,
      )
    }
    pos.needsUpdate = true
    if (!item.visible) return
    const index = r.index
    const cycle = opening
      ? clamp((age - (clicks[index - 1] || 0.25)) / (clicks[index] - (clicks[index - 1] || 0.25)))
      : 1
    const flip = opening ? Math.sin(Math.PI * cycle) : 1
    const pop = opening ? ease((age - 0.38) / 0.51) : 1
    const settle = ready ? Math.sin(age * 11) * Math.exp(-age * 3) : 0
    prize.configure(opening ? prizes[(index + s.draws) % prizes.length] : r.id)
    // The changeover is edge-on. Each pass slows before the final flourish.
    const turn = opening ? H * (1 - 2 * ease(cycle)) : ready ? H * (1 - ease(age / 0.24)) : 0
    item.rotation.set(
      0.055 * Math.sin(t * 3),
      H + turn + Math.sin(t * 1.9) * 0.19 + close * 1.5,
      opening ? 0.18 * flip : settle * 0.13,
    )
    item.position.set(
      0.21 * pop * Math.cos(turn),
      0.79 + pop * (0.814 + 0.055 * Math.sin(t * 3)) + 0.17 * settle,
      0.19,
    )
    if (s.manualMagazines && r.offer) {
      const u = ease((age - 0.42) / 0.86)
      const follow = ready ? u : 1
      const highlight = ready && (r.near?.left || r.near?.right)
      const size = T.MathUtils.lerp(1.78, 0.72, follow)
      const q = item.quaternion
      if (ready) {
        target.set(0, 1, 0)
        q.slerp(turnQ.setFromAxisAngle(target, H + 0.26 * Math.sin(t * 1.5)), u)
        if (u > 0.42) label.visible = false
      } else if (r.side) {
        q.copy(r.pose)
      }
      // Place the palm socket exactly on the offer point even as the model turns.
      target.copy(r.offer)
      chest.worldToLocal(target)
      item.position.copy(target).add(toward.set(0, 0.119, -0.061).multiplyScalar(size).applyQuaternion(q))
      item.scale.setScalar(size)
      grasp.visible = ready && u > 0.52
      grasp.position.copy(target)
      grasp.scale.setScalar(highlight ? 0.081 : 0.064 + 0.005 * Math.sin(5 * t))
      grasp.material.color.setHex(highlight ? 0x97ffd2 : 0xffd780)
      camera.getWorldPosition(toward)
      grasp.lookAt(toward)
      if (taking) {
        hand.getWorldPosition(toward)
        chest.worldToLocal(toward)
        item.position.lerp(toward, ease(close))
        hand.getWorldQuaternion(turnQ)
        q.slerp(turnQ, ease(close))
        item.scale.setScalar(0.72 - 0.06 * close)
      }
      return
    }
    if (taking) {
      hand.getWorldPosition(toward)
      chest.worldToLocal(toward)
      item.position.lerp(toward, ease(close))
      item.position.y += 0.21 * Math.sin(close * Math.PI)
    }
    item.scale.setScalar(pop * (1.38 + 0.45 * flip + 0.17 * settle) * (1 - ease(close)))
  }
}

export function mystery(scene, maps, outfit, wood, halo, shade) {
  const cases = Object.keys(boxes).map((key) => {
    const [x, z] = boxes[key]
    shade(x, z, 4, 2.5)
    return makeCase(scene, key, maps, outfit, wood, halo)
  })
  const light = new T.PointLight(0xffac4f, 0, 3.8, 1.55)
  scene.add(light)
  return (s, camera, hand) => {
    light.intensity = 0
    for (const update of cases) update(s, camera, light, hand)
  }
}
