import * as T from './assets/three.module.min.js'
import { Batch, group, lit, mesh, gradient, V } from './geometry.js'
const H = Math.PI / 2,
  { sin, cos } = Math

// Shared kit, with just the lamp and loose tag animated per wearer.
export function rescueKit([coat, skin, hide, metal]) {
  const hat = new T.Group(),
    harness = new T.Group(),
    tag = new T.Group()
  const steel = lit(metal, { bumpMap: metal, bumpScale: 0.0032, shininess: 54, specular: 0x766756 })
  const rubber = lit(hide, { bumpMap: hide, bumpScale: 0.003, shininess: 21 })
  const paint = lit(coat, { bumpMap: metal, bumpScale: 0.0034, shininess: 39, specular: 0x5c5349 })
  const soot = 0x3c3b36,
    tin = 0xc7c6b9,
    brass = 0xe6ab64
  const b = new Batch(),
    box = b.box.bind(b),
    cyl = b.cyl.bind(b)
  const cable = (mat, color, points, r) =>
    b.add(
      mat,
      color,
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), 12, r, 6),
      0,
      0,
      0,
    )
  const rim = (mat, color, y, rx, rz, thickness) => {
    b.add(mat, color, new T.TorusGeometry(rx, thickness, 6, 36).scale(1, rz / rx, 1), 0, y, -0.008, H)
  }
  // Asymmetric lineman's helmet with a flared brim. The shell clears the
  // skull at its widest point, with a low back and a raised front.
  const dome = new T.SphereGeometry(1, 34, 13, 0, 2 * Math.PI, 0, 1.68)
  const p = dome.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const flare = 1 + 0.104 * Math.max(0, 0.3 - y) * 3
    p.setXYZ(i, x * 0.122 * flare, y * 0.131 + 0.083 + 0.012 * z, z * 0.147 * flare - 0.009)
  }
  dome.computeVertexNormals()
  b.add(paint, 0xffd59f, dome, 0, 0, 0)
  rim(steel, tin, 0.072, 0.134, 0.16, 0.007)
  rim(rubber, soot, 0.079, 0.131, 0.155, 0.006)
  rim(steel, 0x6a685e, 0.107, 0.123, 0.145, 0.014)
  b.ball(steel, 0x929189, 0, 0.074, 0.115, 0.114, 0.009, 0.075, 18)
  for (const a of [-1, 1]) {
    cable(
      steel,
      brass,
      [
        [a * 0.057, 0.091, 0.121],
        [a * 0.048, 0.186, 0.069],
        [a * 0.043, 0.214, -0.014],
        [a * 0.055, 0.16, -0.111],
        [a * 0.063, 0.073, -0.14],
      ],
      0.005,
    )
    box(steel, soot, a * 0.126, 0.026, -0.021, 0.019, 0.114, 0.039, 0, 0, a * 0.086)
    b.ball(rubber, soot, a * 0.121, 0.005, -0.027, 0.025, 0.057, 0.046, 14)
    b.ball(steel, 0xbca781, a * 0.138, 0.002, -0.023, 0.017, 0.043, 0.037, 12)
    cyl(steel, tin, a * 0.151, 0.012, -0.019, 0.011, 0.01, 0, H)
    for (let k = -2; k <= 2; k++) box(steel, soot, a * 0.154, 0.019 + 0.006 * k, -0.02, 0.002, 0.002, 0.025)
    cable(
      rubber,
      0x786245,
      [
        [a * 0.116, 0.068, 0.056],
        [a * 0.103, 0.015, 0.048],
        [a * 0.092, -0.049, 0.065],
        [a * 0.074, -0.109, 0.063],
      ],
      0.0054,
    )
  }
  box(rubber, soot, 0, 0.115, 0.145, 0.081, 0.039, 0.036)
  for (let i = 0; i < 5; i++)
    cyl(
      rubber,
      i === 4 ? 0x7f7364 : i % 2 ? 0x5a504a : 0x232420,
      0,
      0.118,
      0.158 + i * 0.008,
      0.033 + 0.003 * (i % 2),
      0.01,
      H,
      0,
      24,
    )
  cyl(rubber, 0x332c28, 0, 0.118, 0.196, 0.028, 0.005, H)
  b.add(steel, brass, new T.TorusGeometry(0.024, 0.0018, 5, 28), 0, 0.118, 0.198)
  b.build(hat)
  // Harness follows the chest, below the animated jaw. Distress radio,
  // curved shoulder webbing, reinforced buckles, and a coiled flex.
  for (const a of [-1, 1]) {
    for (let j = -1; j <= 1; j++) {
      const x = a * 0.143 + j * 0.011
      cable(
        rubber,
        j ? 0x4e3e31 : 0x362f28,
        [
          [x, 0.047, 0.078],
          [x * 0.94, 0.22, 0.107],
          [x, 0.398, 0.124],
          [x * 0.89, 0.525, 0.072],
          [x * 0.89, 0.558, -0.037],
          [x, 0.426, -0.121],
          [x, 0.214, -0.104],
          [x, 0.012, -0.084],
        ],
        0.0095,
      )
    }
    for (const y of [0.166, 0.203]) box(steel, tin, a * 0.139, y, 0.116, 0.051, 0.006, 0.009)
    for (const side of [-1, 1]) box(steel, tin, a * 0.139 + side * 0.023, 0.184, 0.116, 0.006, 0.044, 0.01)
    box(steel, soot, a * 0.171, 0.047, 0.065, 0.079, 0.096, 0.059, a * 0.46)
    box(steel, 0xa49475, a * 0.171, 0.066, 0.079, 0.084, 0.061, 0.055, a * 0.46)
  }
  box(steel, 0x696763, -0.119, 0.366, 0.138, 0.081, 0.144, 0.048)
  box(rubber, soot, -0.119, 0.366, 0.163, 0.074, 0.135, 0.014)
  for (let i = 0; i < 7; i++) box(steel, 0xa0a19a, -0.119, 0.345 + i * 0.008, 0.172, 0.06, 0.0034, 0.004)
  box(steel, 0xe8a75d, -0.119, 0.415, 0.171, 0.047, 0.011, 0.004)
  cyl(rubber, soot, -0.141, 0.491, 0.143, 0.006, 0.132)
  for (let i = 0; i < 13; i++)
    b.add(steel, 0x575a5b, new T.TorusGeometry(0.009, 0.003, 4, 8), -0.168, 0.264 + i * 0.011, 0.13, H)
  cable(
    steel,
    0x77766a,
    [
      [-0.169, 0.269, 0.13],
      [-0.214, 0.19, 0.096],
      [-0.23, 0.165, 0.041],
      [-0.173, 0.082, 0.069],
    ],
    0.005,
  )
  b.build(harness)
  for (const a of [-1, 1])
    cable(
      steel,
      0x97806c,
      [
        [a * 0.04, 0, 0],
        [a * 0.023, -0.066, 0.021],
        [0, -0.116, 0.033],
      ],
      0.002,
    )
  box(steel, 0xf5d3a4, 0, -0.138, 0.035, 0.041, 0.051, 0.006, 0, 0, 0.22)
  for (let i = 0; i < 4; i++)
    box(steel, soot, 0.001, -0.129 - 0.006 * i, 0.039, 0.028, 0.002, 0.001, 0, 0, 0.22)
  b.build(tag)
  const glow = gradient()
  return (head, body) => {
    const helmet = hat.clone(),
      vest = harness.clone(),
      chain = tag.clone()
    head.add(helmet)
    body.add(vest, chain)
    chain.position.set(0.015, 0.467, 0.135)
    const bulb = mesh(helmet, new T.CircleGeometry(0.021, 24), new T.MeshBasicMaterial(), 0, 0.118, 0.199)
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: 0xcceaff,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    halo.scale.setScalar(0.48)
    halo.position.set(0, 0.118, 0.215)
    helmet.add(halo)
    return (m, time, fall, range) => {
      const call = m.kind === 10
      helmet.rotation.set(0.035 + 0.017 * sin(time * 2), -0.063, 0.083 + 0.048 * fall)
      const power =
        (1 - fall) *
        (call
          ? (1 - m.reveal) * (0.83 + 0.17 * sin(m.age * 9)) + 0.29 * m.unfold
          : 0.12 + 0.07 * sin(time * 2.7 + m.id))
      halo.visible = power > 0.03
      halo.material.opacity = 0.72 * power
      halo.material.color.setHex(call && m.unfold > 0.5 ? 0xff4c21 : 0xc7edff)
      bulb.material.color.copy(halo.material.color).multiplyScalar(0.035 + 1.82 * power)
      chain.visible = range < 4.6
      chain.rotation.set(
        -0.18 - 0.44 * (m.balance?.chest || 0) - 0.13 * sin(m.stride * 2) * (m.moving || 0),
        0,
        0.26 * sin(time * 3.9) + 0.32 * (m.turn || 0),
      )
    }
  }
}
