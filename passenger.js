import * as T from './assets/three.module.min.js'
import { V, mesh, group, texture, gradient, lit, Batch, neon } from './geometry.js'
const { sin, cos, exp, abs, PI, max, min } = Math
const smooth = T.MathUtils.smoothstep
// Fractures and soot share the same face coordinates as the sculpt.
function porcelain() {
  return texture(768, 768, (c, w, h) => {
    c.fillStyle = '#c9c4ab'
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    c.scale(w / 2, -h / 2)
    function stain(x, y, a, b, base, soft) {
      c.save()
      c.translate(x, y)
      c.scale(a, b)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, base)
      g.addColorStop(0.64, soft)
      g.addColorStop(1, '#1e0e0d00')
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    for (let i = 0; i < 410; i++)
      stain(
        2 * Math.random() - 1,
        2 * Math.random() - 1,
        0.012 + Math.random() * 0.17,
        0.012 + Math.random() * 0.17,
        '#79523932',
        '#56361e0b',
      )
    for (const a of [-1, 1]) {
      stain(a * 0.81, -0.51, 0.42, 0.7, '#38291f', '#41292085')
      stain(a * 0.36, 0.12, 0.45, 0.37, '#070607', '#2e2022e5')
      for (let i = 0; i < 52; i++) {
        let x = a * (0.14 + 0.43 * Math.random()),
          y = 0.095
        const run = Math.random() ** 2 * 0.96
        c.strokeStyle = i % 4 ? '#1c091233' : '#611d1164'
        c.lineWidth = 0.004 + 0.023 * Math.random()
        c.beginPath()
        c.moveTo(x, y)
        for (let j = 0; j < 12; j++) {
          x += (Math.random() - 0.55) * 0.021
          y -= run / 12
          c.lineTo(x, y)
        }
        c.stroke()
      }
      stain(a * 0.355, 0.119, 0.33, 0.2, '#000000', '#030206')
      stain(a * 0.079, -0.179, 0.062, 0.066, '#040306', '#221214e0')
    }
    stain(0, -0.488, 0.56, 0.25, '#180208', '#581719df')
    stain(0, -0.477, 0.448, 0.151, '#020305', '#040304')
    // Craquelure with hairline forks and occasional chips.
    function crack(x, y, angle, n, width) {
      c.lineWidth = width
      c.strokeStyle = '#231613bf'
      const path = new Path2D()
      path.moveTo(x, y)
      for (let i = 0; i < n; i++) {
        const a = angle + (Math.random() - 0.5) * 1.8
        x += 0.036 * cos(a)
        y += 0.036 * sin(a)
        path.lineTo(x, y)
        if (i > 2 && n > 9 && Math.random() < 0.18) crack(x, y, a + 0.96, 7, width * 0.54)
      }
      c.stroke(path)
    }
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4
      crack(cos(a), sin(a), a + PI, 12 + 15 * Math.random(), 0.003 + 0.006 * Math.random())
    }
    for (let i = 0; i < 6200; i++) {
      c.fillStyle = i % 2 ? '#33282643' : '#fffde94d'
      c.fillRect(
        2 * Math.random() - 1,
        2 * Math.random() - 1,
        0.002 + Math.random() * 0.008,
        0.002 + Math.random() * 0.006,
      )
    }
  })
}
function sculpt(head, velvet, ivory) {
  const g = new T.SphereGeometry(1, 88, 68)
  const { position: p, uv } = g.attributes
  const scream = p.clone()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const a = abs(x),
      d = max(0, min(1, z * 3))
    const bump = (u, v, w, h) => exp(-(((a - u) / w) ** 2 + ((y - v) / h) ** 2))
    const relief =
      0.057 * bump(0, -0.095, 0.127, 0.24) +
      0.023 * bump(0.34, 0.342, 0.32, 0.1) -
      0.052 * bump(0.35, 0.117, 0.255, 0.161) +
      0.023 * bump(0.51, -0.11, 0.19, 0.14) -
      0.021 * bump(0.64, -0.38, 0.18, 0.17) -
      0.089 * bump(0, -0.477, 0.319, 0.093) +
      0.015 * bump(0.23, -0.368, 0.29, 0.052) +
      0.013 * bump(0.14, -0.571, 0.25, 0.054)
    const X = x * 0.171 * (1 + min(0, y) * 0.33),
      Y = y * 0.224,
      Z = z * 0.178 + relief * d
    uv.setXY(i, 0.5 + 0.5 * x, 0.5 + 0.5 * y)
    p.setXYZ(i, X, Y, Z)
    const pull = (1 - smooth(y, -0.56, -0.387)) * d
    scream.setXYZ(
      i,
      X * (1 - 0.28 * pull + 0.24 * bump(0, -0.47, 0.41, 0.077)),
      Y - 0.137 * pull,
      Z - 0.022 * pull,
    )
  }
  g.morphAttributes.position = [scream]
  g.computeVertexNormals()
  const map = porcelain()
  const mask = mesh(
    head,
    g,
    new T.MeshPhongMaterial({
      map,
      emissiveMap: map,
      emissive: 0x4e504a,
      bumpMap: map,
      bumpScale: 0.005,
      shininess: 32,
      specular: 0x292522,
    }),
  )
  const b = new Batch(),
    sockets = lit(null, { specular: 0x111318, shininess: 95 }),
    glint = neon()
  for (const a of [-1, 1]) {
    b.ball(sockets, 0x030407, a * 0.061, 0.026, 0.131, 0.041, 0.022, 0.026, 18)
    b.ball(glint, 0xfff6d0, a * 0.061, 0.026, 0.157, 0.0042, 0.0045, 0.002)
    b.ball(glint, 0xa8c6bf, a * 0.061 - 0.008, 0.032, 0.156, 0.0019, 0.0016, 0.002)
  }
  b.build(head)
  const jaw = group(head)
  for (const a of [1, -1]) {
    for (let i = -6; i <= 6; i++) {
      const u = i / 6,
        length = 0.014 + 0.014 * cos(i * 8.5 + a) ** 2 + 0.009 * abs(u)
      b.add(
        ivory,
        i % 3 === 0 ? 0xc9b086 : 0xe3d9b4,
        new T.CylinderGeometry(a > 0 ? 0.0058 : 0.0008, a > 0 ? 0.0008 : 0.0058, length, 5),
        u * 0.057,
        -0.106 + a * (0.021 - length * 0.35) + 0.005 * u * u,
        0.151 - 0.023 * u * u,
        0,
        0,
        -u * 0.15 + 0.18 * sin(i * 9),
      )
    }
    b.build(a > 0 ? head : jaw)
  }
  // Straggling wet fibres frame the mask and hang from the nape.
  b.ball(velvet, 0x12151a, 0, 0.038, -0.075, 0.207, 0.225, 0.18, 20)
  for (const a of [-1, 1]) {
    for (let i = 0; i < 40; i++) {
      const u = i / 39,
        r = Math.random(),
        len = 0.37 + r * 0.64,
        x = a * (0.154 + u * 0.045)
      const curve = new T.CatmullRomCurve3([
        V(0.02 * a, 0.241 - 0.024 * u, -0.036),
        V(0.135 * a, 0.172, 0.072 - 0.19 * u),
        V(x, 0.046, 0.122 - 0.29 * u),
        V(x - 0.017 * a, -0.112, 0.135 - 0.27 * u),
        V(x + a * 0.05, -len * 0.49, 0.12 - 0.36 * u),
        V(x + a * (0.075 + r * 0.114), -len, 0.2 - 0.45 * u + 0.065 * sin(i)),
      ])
      b.add(
        velvet,
        i % 4 ? 0x100e12 : 0x29161b,
        new T.TubeGeometry(curve, 11, 0.003 + 0.009 * Math.random(), 4),
        0,
        0,
        0,
      )
    }
  }
  const hair = group(head)
  b.build(hair)
  // Give the hanging strands three relative morphs. Each frame only the
  // three weights change, including when the headset renders a second eye.
  const strands = hair.children[0]
  const locks = strands.geometry,
    count = locks.attributes.position.count
  locks.morphTargetsRelative = true
  locks.morphAttributes.position = [0, 1, 2].map((axis) => {
    const delta = new T.BufferAttribute(new Float32Array(3 * count), 3)
    for (let i = 0; i < count; i++)
      delta.array[i * 3 + axis] = max(0, -locks.attributes.position.getY(i) - 0.11)
    return delta
  })
  strands.updateMorphTargets()
  return (amount) => {
    const gravity = strands.morphTargetInfluences
    gravity[0] = -sin(head.rotation.z)
    gravity[1] = 1 - cos(head.rotation.z)
    gravity[2] = sin(head.rotation.x)
    mask.morphTargetInfluences[0] = amount
    jaw.position.set(0, -0.137 * amount, -0.022 * amount)
    glint.color.setScalar(1 - 0.91 * amount)
  }
}
// One double-sided draw for the flight. Each moth has two independently
// hinged triangles per wing, and a sweeping path around the scare origin.
function moths(root) {
  const count = 116,
    g = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(count * 8 * 3), 3)
  const wing = texture(128, 128, (c) => {
    c.fillStyle = '#e9c99e'
    c.beginPath()
    c.moveTo(0, 28)
    c.bezierCurveTo(34, 12, 74, -4, 120, 4)
    c.quadraticCurveTo(122, 43, 92, 65)
    c.bezierCurveTo(118, 69, 112, 120, 61, 123)
    c.lineTo(9, 78)
    c.lineTo(5, 120)
    c.lineTo(0, 127)
    c.fill()
    c.clip()
    c.lineWidth = 1.8
    c.strokeStyle = '#34211eb3'
    for (let i = 0; i < 12; i++) {
      c.beginPath()
      c.moveTo(3, 55)
      c.quadraticCurveTo(54, 23 + i * 5, 132 - i * 4, 12 * i)
      c.stroke()
    }
    c.lineWidth = 6
    for (let x of [47, 75, 103]) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x - 21, 56)
      c.lineTo(x + 2, 134)
      c.stroke()
    }
  })
  const idx = [],
    uv = [],
    colors = [],
    seeds = []
  for (let i = 0; i < count; i++) {
    const n = i * 8
    for (let j of [n, n + 4]) idx.push(j, j + 1, j + 2, j, j + 2, j + 3)
    uv.push(0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0)
    const hue = new T.Color(i % 7 === 0 ? 0x997b63 : i % 5 === 0 ? 0x455672 : 0x17111a)
    for (let j = 0; j < 8; j++) colors.push(hue.r, hue.g, hue.b)
    seeds.push({ a: i * 2.4, y: Math.random(), r: 0.4 + Math.random(), speed: 34 + Math.random() * 19 })
  }
  g.setAttribute('position', pos)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(idx)
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const flock = mesh(root, g, neon(wing, { side: T.DoubleSide, alphaTest: 0.32 }))
  flock.frustumCulled = false
  return (h) => {
    const out = h.phase === 'scatter',
      t = h.clock
    const progress = out ? smooth(t, 0, 0.88) : 0
    seeds.forEach(({ a, y, r, speed }, i) => {
      const angle = a + h.age * 1.1 + progress * 3
      const spread = 0.16 + 0.24 * r + 2.3 * progress * r
      const cx = spread * cos(angle),
        cy = 0.16 + y * 1.96 + 0.1 * sin(angle * 3) + progress * (2.8 * y - 0.3),
        cz = (0.24 + 0.4 * progress) * sin(angle) - 0.18
      const size = (out ? 0.046 * (1 - progress ** 2) : 0.016) * r
      const beat = sin(h.age * speed + a)
      for (let k = 0; k < 2; k++) {
        const j = i * 8 + k * 4,
          x = (k * 2 - 1) * size * (1 - 0.54 * beat ** 2)
        pos.setXYZ(j, cx, cy + size * 0.45, cz)
        pos.setXYZ(j + 1, cx + x, cy + size * (0.74 + beat), cz + x * sin(angle))
        pos.setXYZ(j + 2, cx + x * 0.71, cy + size * (beat - 0.38), cz + x * sin(angle))
        pos.setXYZ(j + 3, cx, cy - size * 0.32, cz)
      }
    })
    pos.needsUpdate = true
  }
}
export function passenger(scene, cloth) {
  const root = group(scene),
    body = group(root),
    head = group(body)
  const b = new Batch(),
    velvet = lit(cloth, { specular: 0x20252d }),
    ivory = lit(null, { specular: 0x282223 })
  const gape = sculpt(head, velvet, ivory)
  const flock = moths(root)
  const shade = mesh(
    root,
    new T.PlaneGeometry(2, 2.8),
    new T.MeshBasicMaterial({ color: 0, map: gradient(), transparent: true, depthWrite: false }),
    0,
    0.043,
    0,
  )
  shade.rotation.x = -PI / 2
  // Thin, high shoulders swept into a wet, pleated coat.
  const coat = new T.CylinderGeometry(0.19, 0.42, 1.74, 72, 24)
  const p = coat.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)),
      y = p.getY(i) / 1.74 + 0.5
    const pleat = 1 + (0.17 - 0.08 * y) * cos(22 * a + y * 1.84) + 0.054 * sin(a * 7)
    const chest = 1 + 0.5 * exp(-(((y - 0.9) / 0.095) ** 2)) - 0.26 * exp(-(((y - 0.64) / 0.135) ** 2))
    p.setXYZ(
      i,
      p.getX(i) * pleat * chest,
      p.getY(i) + 0.21 * (1 - y) ** 6 * sin(17 * a),
      p.getZ(i) * pleat * chest * 0.7 - 0.36 * (1 - y) ** 4,
    )
  }
  coat.computeVertexNormals()
  b.add(velvet, 0x212331, coat, 0, 0.9, 0)
  b.cyl(velvet, 0x16141d, 0, 1.82, 0, 0.102, 0.54)
  for (let i = 0; i < 10; i++)
    b.ball(ivory, 0x8e6c4a, 0, 1.51 - i * 0.09, 0.18 - 0.045 * sin(i * 0.43), 0.013, 0.015, 0.013)
  for (const a of [-1, 1]) {
    for (let j = 0; j < 13; j++) {
      const x = a * (0.08 + j * 0.017)
      const path = new T.CatmullRomCurve3([
        V(x, 1.72, 0.01),
        V(x * 1.2, 1.54, 0.18 - j * 0.007),
        V(x * 0.95, 1.29, 0.147),
        V(x * 1.2, 0.69, 0.19),
        V(x * 1.8, 0.41 - 0.32 * Math.random(), 0.18),
      ])
      b.add(
        velvet,
        j % 3 ? 0x201e22 : 0x431f21,
        new T.TubeGeometry(path, 10, 0.009 + 0.012 * Math.random(), 4),
        0,
        0,
        0,
      )
    }
  }
  b.build(body)
  const limbs = []
  for (const a of [-1, 1]) {
    const upper = group(body, 0.267 * a, 1.61, 0),
      lower = group(upper, 0, -0.47, 0)
    b.ball(velvet, 0x282029, 0, 0, 0, 0.127, 0.14, 0.145)
    b.add(velvet, 0x342732, new T.CylinderGeometry(0.119, 0.06, 0.49, 11), 0, -0.235, 0)
    b.build(upper)
    b.ball(velvet, 0x281923, 0, 0, 0, 0.073, 0.08, 0.065)
    b.add(velvet, 0x241a21, new T.CylinderGeometry(0.071, 0.039, 0.42, 12), 0, -0.21, 0)
    b.ball(ivory, 0x403d39, 0, -0.476, 0.005, 0.057, 0.094, 0.032)
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * a
      const end = -0.708 + 0.014 * u * u + (i === 0 ? 0.044 : 0)
      const curve = new T.CatmullRomCurve3([
        V(u * 0.014, -0.453, 0.006),
        V(u * 0.023, -0.551, 0),
        V(u * 0.034, end + 0.033, -0.042),
        V(u * 0.036, end, -0.018),
        V(u * 0.033, end - 0.023, 0.024),
        V(u * 0.027, end - 0.013, 0.067),
      ])
      const digit = new T.TubeGeometry(curve, 16, 0.013, 6)
      const { position, normal, uv } = digit.attributes
      for (let v = 0; v < position.count; v++) {
        const t = uv.getX(v)
        const taper = 0.013 * (0.42 * t + 0.57 * smooth(t, 0.69, 1) - 0.08 * cos(t * PI * 7))
        position.setXYZ(
          v,
          position.getX(v) - normal.getX(v) * taper,
          position.getY(v) - normal.getY(v) * taper,
          position.getZ(v) - normal.getZ(v) * taper,
        )
      }
      b.add(ivory, 0x615449, digit, 0, 0, 0)
      b.ball(ivory, 0x4e3c37, u * 0.023, -0.551, 0, 0.013, 0.017, 0.013, 7)
    }
    b.build(lower)
    limbs.push({ upper, lower, a })
  }
  return (s, eye) => {
    const h = s.visitor
    root.visible = !!h
    if (!h) return
    const t = h.age,
      c = h.clock,
      cry = h.phase === 'cry',
      scatter = h.phase === 'scatter'
    const reveal = smooth(t, 0.16, 0.47),
      fade = scatter ? smooth(c, 0, 0.33) : 0
    const attack = cry ? smooth(c, 0, 0.17) : 0
    const gait = sin(h.step * 5),
      twitch = sin(t * 14) ** 17
    root.position.set(h.x, 0, h.z)
    root.rotation.y = Math.atan2(s.p.x - h.x, s.p.z - h.z)
    flock(h)
    body.visible = fade < 1 && reveal > 0
    if (!body.visible) return
    const height = T.MathUtils.clamp(eye.y, 1.01, 1.92)
    const crouch = h.close ? 0.94 : smooth(h.step, 0.1, 2.5) * 0.94
    const tall = 2.065 + (height - 2.065) * crouch
    body.scale.set((1 - fade) * reveal, ((1 - fade * 0.75) * tall) / 2.065, 1 - fade)
    body.position.set(0, 0.021 * sin(4 * t) + 0.035 * gait - 0.25 * fade, 0)
    head.position.set(0.04 * sin(t * 4), 2.065, 0.071 + 0.105 * crouch + 0.117 * attack)
    head.rotation.set(
      0.52 * (1 - reveal) + 0.19 * (1 - crouch) - attack * 0.08 - 0.81 * fade,
      0.13 * sin(4 * t) + 0.07 * twitch,
      h.side * (0.21 + 0.45 * smooth(h.stare, 0.21, 0.43) + 0.07 * sin(t * 4) - attack * 0.47 + fade * 1.45) +
        0.078 * twitch,
    )
    gape(attack + (1 - attack) * (0.06 + 0.08 * sin(t * 4) ** 2 + 0.28 * h.stare))
    for (const { upper, lower, a } of limbs) {
      upper.rotation.set(
        -0.22 - 0.42 * gait * a - 0.52 * attack - 0.23 * crouch,
        0.25 * a * attack,
        a * (0.21 + 0.13 * sin(3 * t + a) + 0.22 * attack),
      )
      lower.rotation.set(
        -0.31 - 0.14 * twitch - 0.28 * attack - 0.46 * crouch - 0.36 * h.stare,
        a * 0.24,
        -a * (0.09 + 0.41 * attack),
      )
    }
  }
}

// The hit lands on the pane the player was looking at. The two sheets sit
// inside the existing metal frame, with the fractures closest to the viewer.
export function trainGlass(scene, windowMap) {
  const cracks = texture(768, 576, (c, w, h) => {
    c.translate(0.676 * w, 0.58 * h)
    function fracture(x, y, angle, n, width) {
      c.lineWidth = width
      c.strokeStyle = width > 1 ? '#cbecf2c0' : '#bbe2f294'
      const path = new Path2D()
      path.moveTo(x, y)
      for (let j = 0; j < n; j++) {
        const theta = angle + (Math.random() - 0.5) * 0.85
        x += 14 * cos(theta)
        y += 14 * sin(theta)
        path.lineTo(x, y)
        if (n > 8 && Math.random() < 0.17) fracture(x, y, theta + 1.22, 5, 0.84)
      }
      c.stroke(path)
    }
    for (let j = 0; j < 21; j++) {
      const angle = j * 2.4,
        length = 4 + Math.random() ** 2 * 25
      fracture(3 * cos(angle), 3 * sin(angle), angle, length, 1 + Math.random())
    }
    for (let i = 0; i < 120; i++) {
      const a = Math.random() * PI * 2,
        r = 8 + Math.random() ** 2 * 114
      c.fillStyle = '#e8eff7ad'
      c.fillRect(cos(a) * r, sin(a) * r, 1.5 + r / 51, 2)
    }
  })
  const pane = group(scene)
  pane.rotation.y = PI / 2
  function layer(map, z) {
    const m = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
    const plate = mesh(pane, new T.PlaneGeometry(1.444, 1.09), m, 0, 0, z)
    plate.renderOrder = z ? 4 : 3
    return m
  }
  const image = layer(windowMap, 0),
    splinter = layer(cracks, 0.003)
  return (s) => {
    pane.visible = !!s.train
    if (!s.train) return
    const t = s.train.age
    const bang = t - 0.45
    const shake = bang > 0 ? Math.exp(-bang * 13) * Math.sin(87 * bang) : 0
    pane.position.set(-6.759 + 0.004 * shake, 2.32 + 0.008 * shake, s.train.z)
    image.opacity = smooth(t, 0.24, 0.46) * (1 - smooth(t, 1.61, 2.14))
    image.color.setScalar(1.24 + 2.81 * Math.exp(-Math.max(0, bang) * 6))
    splinter.opacity = (s.train.hit ? 0.94 : 0) * (1 - smooth(t, 2.37, 2.96))
  }
}
