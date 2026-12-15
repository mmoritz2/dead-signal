import * as T from './assets/three.module.min.js'
import { mesh, group, texture, gradient } from './geometry.js'
import { reels, powers } from './survival.js'

const film = { name: 'Film reel', color: 0xffd67e }
function icon(type) {
  return texture(256, 256, (c) => {
    c.translate(128, 128)
    c.strokeStyle = c.fillStyle = '#fff'
    c.lineWidth = 12
    c.lineJoin = c.lineCap = 'round'
    function circle(x, y, r) {
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.fill()
    }
    function path(xy) {
      c.beginPath()
      for (let j = 0; j < xy.length; j += 2) c.lineTo(xy[j], xy[j + 1])
    }
    c.beginPath()
    c.arc(0, 0, 113, 0, Math.PI * 2)
    c.stroke()
    if (type === 'surge') {
      path([15, -88, -61, 11, -9, 11, -28, 86, 62, -18, 12, -18, 33, -88])
      c.fill()
    } else if (type === 'shield') {
      path([0, -77, 66, -54, 59, 14, 36, 52, 0, 80, -36, 52, -59, 14, -66, -54, 0, -77])
      c.stroke()
      path([0, -50, 43, -38, 35, 12, 0, 53])
      c.fill()
    } else if (type === 'film') {
      circle(0, 0, 84)
      c.globalCompositeOperation = 'destination-out'
      circle(0, 0, 12)
      for (let j = 0; j < 5; j++) {
        circle(0, -50, 21)
        c.rotate((2 * Math.PI) / 5)
      }
    } else {
      for (let i = 0; i < 6; i++) {
        path([0, 0, 0, -83])
        c.stroke()
        path([-24, -62, 0, -40, 24, -62])
        c.stroke()
        c.rotate(Math.PI / 3)
      }
    }
  })
}
export function encounters(scene) {
  const artwork = {},
    fuzz = gradient()
  for (const [type, info] of Object.entries({ ...powers, film })) {
    const label = texture(512, 82, (c) => {
      c.fillStyle = '#040909dd'
      c.fillRect(0, 0, 512, 82)
      c.font = 'bold 49px Inter, sans-serif'
      c.fillStyle = '#fff'
      c.textAlign = 'center'
      c.fillText(info.name.toUpperCase(), 256, 60, 470)
    })
    artwork[type] = { label, disc: icon(type), color: info.color }
  }
  const disc = new T.PlaneGeometry(0.47, 0.47),
    nameplate = new T.PlaneGeometry(1.08, 0.17)
  const hoop = new T.RingGeometry(0.31, 0.33, 32)
  const pools = {}
  function model(type) {
    const { color, label, disc: map } = artwork[type]
    const root = group(scene),
      face = group(root)
    const tint = new T.MeshBasicMaterial({ color, transparent: true, side: T.DoubleSide })
    mesh(root, hoop, tint, 0, 0.05, 0).rotation.x = -Math.PI / 2
    mesh(face, new T.CircleGeometry(0.21, 30), new T.MeshBasicMaterial({ color: 0x081216 }), 0, 0, -0.005)
    mesh(face, disc, new T.MeshBasicMaterial({ map, color, transparent: true }))
    mesh(face, nameplate, new T.MeshBasicMaterial({ map: label, color, transparent: true }), 0, 0.4, 0)
    const haze = new T.MeshBasicMaterial({
      map: fuzz,
      color,
      transparent: true,
      blending: T.AdditiveBlending,
      opacity: 0.52,
      depthWrite: false,
    })
    mesh(face, new T.PlaneGeometry(1.7, 1.7), haze, 0, 0, -0.028)
    mesh(root, new T.PlaneGeometry(1.8, 1.8), haze, 0, 0.043, 0).rotation.x = -Math.PI / 2
    const sparks = new T.BufferGeometry()
    const pos = []
    for (let j = 0; j < 23; j++) pos.push(0.31 * Math.sin(2.4 * j), j * 0.052, 0.31 * Math.cos(j * 2.4))
    sparks.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    root.add(new T.Points(sparks, new T.PointsMaterial({ color, size: 0.025 })))
    return { root, face }
  }
  const hazard = group(scene)
  const red = new T.MeshBasicMaterial({
    color: 0xff391d,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const warning = mesh(hazard, new T.RingGeometry(0.92, 1, 64), red)
  warning.rotation.x = -Math.PI / 2
  const countdown = mesh(hazard, new T.RingGeometry(0.965, 1, 64), red)
  countdown.rotation.x = -Math.PI / 2
  const ground = mesh(hazard, new T.CircleGeometry(1, 64), red.clone())
  ground.rotation.x = -Math.PI / 2
  const curtain = mesh(hazard, new T.CylinderGeometry(1, 1, 1, 48, 1, true), red.clone())
  const boltMaterial = new T.MeshBasicMaterial({
    color: 0xffa549,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const flash = mesh(hazard, new T.CylinderGeometry(0.44, 0.14, 5, 16), boltMaterial, 0, 2.5, 0)
  const trailGeometry = new T.BufferGeometry()
  const points = new T.BufferAttribute(new Float32Array(3 * 3 * 2 * 12), 3)
  trailGeometry.setAttribute('position', points)
  const arcs = new T.LineSegments(
    trailGeometry,
    new T.LineBasicMaterial({ color: 0xcaff51, transparent: true, blending: T.AdditiveBlending }),
  )
  arcs.frustumCulled = false
  scene.add(arcs)
  const fragments = new T.InstancedMesh(
    new T.OctahedronGeometry(0.038),
    new T.MeshBasicMaterial({ color: 0x94e6ff }),
    36,
  )
  fragments.frustumCulled = false
  scene.add(fragments)
  const piece = new T.Object3D()
  return (s, eye) => {
    arcs.visible = s.arcTime > 0 && s.arcs.length > 1
    if (arcs.visible) {
      let j = 0
      for (let i = 1; i < s.arcs.length; i++) {
        const a = s.arcs[i - 1],
          b = s.arcs[i]
        for (let k = 0; k <= 12; k++) {
          const f = k / 12
          const jitter = Math.sin(f * Math.PI) * 0.14
          const x = a.x + (b.x - a.x) * f + jitter * Math.sin(k * 17 + s.time * 85)
          const y = 1.28 + jitter * Math.cos(k * 29 + s.time * 64)
          const z = a.z + (b.z - a.z) * f + jitter * Math.sin(k * 5 + s.time * 78)
          points.setXYZ(j++, x, y, z)
          if (k && k < 12) points.setXYZ(j++, x, y, z)
        }
      }
      points.needsUpdate = true
      trailGeometry.setDrawRange(0, j)
      arcs.material.opacity = Math.min(1, s.arcTime * 13)
    }
    const burst = s.shards || s.drain || s.relicBurst
    fragments.visible = !!burst
    if (burst) {
      const drain = burst === s.drain
      const f = 1 - burst.left / (drain ? 0.45 : 0.42)
      fragments.material.color.setHex(burst.color || (drain ? 0xff3567 : 0x94e6ff))
      for (let i = 0; i < 36; i++) {
        const a = i * 2.4 + f * 5
        const r = drain ? 0.36 * (1 - f) : (burst.inward ? 1 - f : f) * (0.4 + (i % 7) * 0.16)
        const t = drain ? f * 0.89 : 0
        piece.position.set(
          burst.x + (eye.x - burst.x) * t + Math.cos(a) * r,
          drain ? 1.23 + (eye.y - 1.36) * t + 0.2 * Math.sin(a) : 1.4 + Math.sin(i) * f - 1.2 * f * f,
          burst.z + (eye.z - burst.z) * t + Math.sin(a) * r,
        )
        piece.scale.setScalar(1 - f)
        piece.scale.y *= drain ? 1 : 3
        piece.rotation.set(a, i * 3, f * 6)
        piece.updateMatrix()
        fragments.setMatrixAt(i, piece.matrix)
      }
      fragments.instanceMatrix.needsUpdate = true
    }
    const count = {}
    function item(type, { x, z, left = 20 }) {
      const index = count[type] || 0
      count[type] = index + 1
      const pool = (pools[type] ??= [])
      const { root, face } = (pool[index] ??= model(type))
      root.visible = true
      root.position.set(x, 0, z)
      root.rotation.y = s.time * 1.4
      face.position.y = 0.94 + 0.067 * Math.sin(s.time * 2.9 + x)
      face.lookAt(eye)
      root.scale.setScalar(Math.min(1, left / 1.5))
    }
    reels.forEach((r, i) => {
      if (!s.film.includes(i)) item('film', r)
    })
    for (const d of s.drops) item(d.type, d)
    for (const [type, pool] of Object.entries(pools))
      for (let j = count[type] || 0; j < pool.length; j++) pool[j].root.visible = false
    const zone = s.warning || s.blastZone
    hazard.visible = !!zone
    if (!zone) return
    const blast = !!s.blastZone,
      progress = blast ? 1 : 1 - zone.left / 1.85
    hazard.position.set(zone.x, 0.058, zone.z)
    hazard.scale.set(zone.radius, 1, zone.radius)
    countdown.scale.setScalar(progress)
    ground.material.opacity = blast ? zone.left * 0.9 : 0.12 + 0.18 * progress
    curtain.material.opacity = blast ? zone.left : 0.15
    curtain.scale.y = blast ? zone.left * 4 : 0.15 + 0.4 * progress
    curtain.position.y = curtain.scale.y / 2
    red.opacity = blast ? zone.left * 1.9 : 0.92
    flash.visible = blast
    boltMaterial.opacity = zone.left * 1.7
  }
}
