import * as T from './assets/three.module.min.js'
import { Batch, group, mesh, lit, gradient, texture, V } from './geometry.js'
import { coils, recharge } from './survival.js'

// Enamelled housings, ceramic insulators and a band of luminous warning signs.
// The four coils share geometry. Only the status lamp and flare need to change.
function generator(scene, wear) {
  const frame = group(scene),
    b = new Batch()
  const paint = lit(wear, { specular: 0x45494e, shininess: 31, emissive: 0x151008 })
  const collar = (dy, r, h, color) => b.cyl(paint, color, 0, dy, 0, r, h, 0, 0, 16)
  b.box(paint, 0x625747, 0, -0.31, 0, 0.55, 0.08, 0.55, 0, 0.42)
  for (const side of [-1, 1]) {
    collar(side * 0.222, 0.238, 0.078, 0xe4a13d)
    collar(side * 0.265, 0.248, 0.021, 0x333531)
    collar(side * 0.18, 0.212, 0.02, 0xbdb4a0)
    for (const j of [-1, 1]) {
      const x = j * 0.187,
        z = side * 0.187
      b.cyl(paint, 0x403932, x, -0.052, z, 0.021, 0.47, 0, 0, 7)
      for (const y of [-0.23, 0.16]) b.cyl(paint, 0xe1ab41, x, y, z, 0.033, 0.068, 0, 0, 7)
      b.cyl(paint, 0xc5b699, x, 0.204, z, 0.025, 0.024, 0, 0, 6)
    }
    for (let i = 0; i < 3; i++)
      b.cyl(paint, 0xe4d2af, side * 0.107, 0.273 + i * 0.023, 0, 0.045, 0.017, 0, 0, 10)
    b.cyl(paint, 0xab6a32, side * 0.107, 0.31, 0, 0.024, 0.084)
  }
  b.build(frame)
  const panel = texture(1024, 256, (c) => {
    c.fillStyle = '#2eebff'
    c.fillRect(0, 0, 1024, 256)
    for (let x = 0; x < 1024; x += 256) {
      c.save()
      c.translate(x, 0)
      c.fillStyle = '#07202b'
      c.fillRect(6, 0, 16, 256)
      c.fillRect(234, 0, 16, 256)
      c.beginPath()
      for (const [x, y] of [
        [128, 27],
        [224, 191],
        [32, 191],
      ])
        c.lineTo(x, y)
      c.closePath()
      c.fill()
      c.beginPath()
      for (const [x, y] of [
        [124, 82],
        [154, 82],
        [132, 121],
        [158, 121],
        [106, 180],
        [122, 139],
        [98, 139],
      ])
        c.lineTo(x, y)
      c.fillStyle = '#cbffff'
      c.fill()
      c.font = 'bold 36px monospace'
      c.textAlign = 'center'
      c.fillStyle = '#071720'
      c.fillText('ARC', 128, 233)
      c.restore()
    }
    for (let i = 0; i < 256; i += 4) {
      c.fillStyle = '#07202b26'
      c.fillRect(0, i, 1024, 1)
    }
  })
  const core = mesh(
    frame,
    new T.CylinderGeometry(0.194, 0.194, 0.35, 24, 1, true),
    new T.MeshBasicMaterial({ map: panel }),
  )
  core.rotation.y = Math.PI / 4
  const haze = gradient()
  const flare = new T.Sprite(
    new T.SpriteMaterial({ map: haze, color: 0x17dfff, blending: T.AdditiveBlending, depthWrite: false }),
  )
  frame.add(flare)
  flare.scale.set(1.65, 1.99, 1)
  const pool = mesh(
    frame,
    new T.PlaneGeometry(1.46, 1.04),
    new T.MeshBasicMaterial({
      map: haze,
      color: 0x1adfff,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  pool.rotation.x = -Math.PI / 2
  pool.position.y = -0.323
  return coils.map((c, i) => {
    const g = i ? frame.clone() : frame
    if (i) scene.add(g)
    g.position.copy(c)
    const lights = g.children.slice(-3).map((part) => (part.material = part.material.clone()))
    return { g, lights }
  })
}

function arcCloud(scene) {
  // A single streaming mesh for all the bright cores, jagged halos and sparks.
  const geom = new T.BufferGeometry(),
    capacity = 27000
  const attr = (name) => {
    const a = new T.BufferAttribute(new Float32Array(3 * capacity), 3).setUsage(T.DynamicDrawUsage)
    geom.setAttribute(name, a)
    return a
  }
  const position = attr('position'),
    color = attr('color')
  const strips = mesh(
    scene,
    geom,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  strips.frustumCulled = false
  const a = V(),
    b = V(),
    axis = V(),
    toEye = V(),
    tint = new T.Color()
  let i, eye
  function vertex(q, w, k) {
    position.setXYZ(i, q.x + axis.x * w, q.y + axis.y * w, q.z + axis.z * w)
    color.setXYZ(i++, tint.r * k, tint.g * k, tint.b * k)
  }
  function segment(w, k) {
    if (i + 6 > capacity) return
    axis.subVectors(a, b).cross(toEye.subVectors(eye, b)).normalize()
    vertex(a, w, k)
    vertex(a, -w, k)
    vertex(b, -w, k)
    vertex(b, -w, k)
    vertex(b, w, k)
    vertex(a, w, k)
  }
  return (s, viewer) => {
    strips.visible = !!s.zaps.length
    if (!strips.visible) return
    i = 0
    eye = viewer
    for (const z of s.zaps) {
      const { o, age, ends, kind } = z
      const energy = 1 - age / 0.57
      const arc = kind === 'discharge',
        ricochet = kind === 'rebound'
      tint.setHex(arc ? 0x60ddff : ricochet ? 0xffdc83 : 0xff7034)
      if (arc || ricochet) {
        const jitter = arc ? 0.119 : 0.008
        const n = arc ? 16 : 2
        if (age < (arc ? 0.39 : 0.17))
          for (const end of ends) {
            b.copy(o)
            const seed = end.x * 45 + end.z * 13
            for (let j = 1; j <= n; j++) {
              a.copy(b)
              const t = j / n,
                amp = j === n ? 0 : jitter
              b.copy(o).lerp(end, t)
              b.x += Math.sin(j * 7.89 + age * 64 + seed) * amp
              b.y += Math.sin(j * 8.61 + age * 52 - seed) * amp
              b.z += Math.cos(j * 5.4 + age * 62 + seed) * amp
              segment(0.047, energy * 0.12)
              segment(0.01, energy * 2.1)
            }
          }
      }
      // Hot fragments trace ballistic paths away from the point of impact.
      for (let j = 0; j < (ricochet ? 9 : 62); j++) {
        const angle = j * 2.39996,
          speed = 1.1 + (j % 11) * 0.57
        const t = age + 0.015,
          d = speed * t,
          lift = 2.46 * Math.sin(j * 13.3) + 0.4
        b.set(o.x + Math.sin(angle) * d, o.y + lift * t - 5.4 * t * t, o.z + Math.cos(angle) * d)
        a.copy(b).lerp(o, 0.13)
        a.y += 0.75 * t * t
        segment(0.008 + energy * 0.007, energy * 2.7)
      }
    }
    geom.setDrawRange(0, i)
    for (const attr of [position, color]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, i * 3)
      attr.needsUpdate = true
    }
  }
}

export function grid(scene, wear) {
  const devices = generator(scene, wear),
    bolts = arcCloud(scene)
  const spark = new T.Sprite(
    new T.SpriteMaterial({ map: gradient(), depthWrite: false, blending: T.AdditiveBlending }),
  )
  scene.add(spark)
  return (s, eye) => {
    devices.forEach(({ g, lights: [core, flare, pool] }, i) => {
      g.visible = eye.distanceToSquared(g.position) < 24 * 24
      if (!g.visible) return
      const left = s.coilTimers[i]
      const k = left ? 0.04 + 0.12 * (1 - left / recharge) : 0.87 + 0.13 * Math.sin(5 * s.time + i)
      core.color.setScalar(k)
      flare.opacity = k * 0.64
      pool.opacity = k * 0.66
    })
    bolts(s, eye)
    const z = s.zaps.at(-1)
    spark.visible = !!z && z.age < 0.31
    if (!spark.visible) return
    spark.position.copy(z.o)
    spark.material.color.setHex(z.kind === 'discharge' ? 0x65eaff : 0xff8837)
    spark.scale.setScalar(z.kind === 'rebound' ? 0.66 : 2.3 + 4 * z.age)
    spark.material.opacity = 1 - z.age / 0.31
  }
}
