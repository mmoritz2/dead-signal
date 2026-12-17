import * as T from './assets/three.module.min.js'
import { Batch, V, mesh, group, lit, neon, gradient } from './geometry.js'
import { bells, pews } from './survival.js'
import { skull } from './actors.js'

const { sin, cos, PI } = Math,
  H = PI / 2,
  smooth = T.MathUtils.smoothstep
const W = 0xffffff,
  black = 0x171616,
  brass = 0xb98643
// Each room is batched separately so its contents can be culled behind the train.
export function westWing(scene, maps, velvet, atlas, faces, { sign, halo, dark }) {
  const [tile, iron, paving, rock] = maps.map((t) => lit(t))
  const [rose, drawers, ceramic, sheet] = atlas.map((t) => lit(t))
  const wood = lit(velvet[2]),
    paper = lit(velvet[1]),
    rug = lit(velvet[3]),
    solid = lit(),
    light = neon()
  const skin = lit(faces, { bumpMap: faces, bumpScale: 0.003, shininess: 29 })
  const heads = [0, 1, 2, 3].map((i) => skull(i, true))
  const b = new Batch(),
    box = b.box.bind(b),
    cyl = b.cyl.bind(b)
  const rooms = [group(scene), group(scene), group(scene)]
  const mask = gradient()
  const soft = (x, z, w, d) => b.add(dark, 0, new T.PlaneGeometry(w, d), x, 0.029, z, -H)
  const glows = []
  function gleam(room, x, y, z, size, tint, opacity) {
    const s = halo(x, y, z, size, tint, opacity)
    room.add(s)
    glows.push({ s, opacity })
  }
  function strut(mat, col, start, end, r = 0.026) {
    const mid = start.clone().lerp(end, 0.5)
    b.add(
      mat,
      col,
      new T.TubeGeometry(new T.LineCurve3(start.sub(mid), end.sub(mid)), 1, r, 6),
      mid.x,
      mid.y,
      mid.z,
    )
  }
  rose.emissiveMap = atlas[0]
  rose.emissive.setHex(0xfff4e1)
  for (const mat of [ceramic, drawers, sheet, wood, paving]) {
    mat.bumpMap = mat.map
    mat.bumpScale = mat === sheet ? 0.014 : 0.046
    mat.specular.setHex(mat === paving ? 0x756755 : 0x323433)
  }
  function gate(x, z, angle, width, title, reverse) {
    const c = cos(angle),
      s = sin(angle)
    box(iron, W, x, 4.02, z, width + 0.22, 2.04, 0.83, angle, 1.3)
    for (const a of [-1, 1]) {
      const X = x + 1.49 * a * c,
        Z = z - 1.49 * a * s
      box(iron, W, X, 1.51, Z, 0.17, 3.06, 0.85, angle, 0.82)
      box(light, 0xff9843, X, 2.54, Z, 0.07, 0.52, 0.89, angle)
    }
    for (const side of [-1, 1]) {
      sign(
        side > 0 ? title : reverse,
        x + 0.49 * side * s,
        3.41,
        z + 0.49 * side * c,
        2.95,
        0.55,
        side > 0 ? angle : angle + PI,
        '#ffd19e',
      )
    }
    for (let i = -5; i <= 5; i++)
      box(solid, i % 2 ? brass : black, x + 0.25 * i * c, 0.015, z - 0.25 * i * s, 0.24, 0.018, 0.78, angle)
  }
  gate(-7.19, -6, H, 3, 'WEST  /  POSTMORTEM', 'PLATFORM  04')
  gate(-7.19, 18, H, 3, 'LOST PROPERTY', 'TICKET HALL')
  gate(-12, 0, 0, 3, 'POSTMORTEM', 'CHAPEL')
  gate(-12, 10, 0, 3, 'CHAPEL', 'LOST PROPERTY')
  b.build(scene)
  for (let i = 0; i < 3; i++) {
    const z = [-5, 5, 15.5][i],
      depth = i === 2 ? 11 : 10,
      wall = [tile, rock, paper][i],
      parent = rooms[i]
    box(i === 2 ? wood : paving, W, -12, -0.1, z, 10, 0.2, depth, 0, 2.15)
    box(rock, 0x746660, -12, 5.11, z, 10, 0.22, depth, 0, 2)
    // The west wall and its two openings belong to the service wing.
    if (i !== 1) {
      for (const [Z, D] of i === 0
        ? [
            [-8.75, 2.5],
            [-2.25, 4.5],
          ]
        : [
            [13.25, 6.5],
            [20.25, 1.5],
          ])
        box(wall, W, -7.41, 2.5, Z, 0.14, 5, D, 0, 2.4)
      // The two north entrances and their lintels belong to the intake.
    } else box(wall, W, -7.69, 2.5, 5, 0.12, 5, 10, 0, 2.7)
    for (const x of [-15.25, -8.75]) {
      for (const Z of [z - depth / 2, z + depth / 2]) {
        if (Z === -10 || Z === 21) continue
        box(wall, W, x, 2.5, Z + (Z < z ? 0.089 : -0.089), 3.5, 5, 0.18, 0, 2.75)
        for (const y of [0.18, 1.13, 4.42])
          box(iron, W, x, y, Z + (Z < z ? 0.18 : -0.18), 3.5, 0.12, 0.068, 0, 0.8)
      }
    }
    for (const u of [-1, 0, 1]) {
      box(iron, W, -12, 4.68, z + 3.45 * u, 10, 0.24, 0.26, 0, 0.86)
      if ((i === 0 && u === 1) || (i === 2 && u === -1) || (i === 1 && u === 0)) continue
      cyl(iron, W, -16.61, 2.44, z + 3.45 * u, 0.105, 4.88)
      box(iron, W, -16.81, 0.18, z + 3.45 * u, 0.37, 0.35, 0.37)
    }
    for (let j = 0; j < 5; j++)
      cyl(iron, j % 2 ? 0xbc8d65 : W, -8.41 - 0.23 * j, 4.46, z, 0.06 + 0.03 * (j % 2), depth, H)
    for (let j = 0; j < 140; j++) {
      const x = -16.64 + 9.15 * Math.random(),
        Z = z + (Math.random() - 0.5) * (depth - 0.15)
      const size = 0.017 + Math.random() ** 4 * 0.1
      box(j % 4 ? rock : paper, j % 3 ? 0x5c524a : 0xbcaa88, x, 0.013, Z, size, 0.019, size * 0.61, j * 0.71)
    }
    b.build(parent)
  }
  // Postmortem. A jointed, sheet-covered figure lies under a surgical pendant.
  const mort = rooms[0],
    table = group(mort, -12, 0, -6)
  table.rotation.y = H
  for (const x of [-0.41, 0.41]) {
    for (const z of [-0.86, 0.86]) {
      cyl(solid, 0x869a98, x, 0.46, z, 0.036, 0.7)
      cyl(solid, black, x, 0.11, z, 0.104, 0.08, 0, H)
    }
    box(iron, W, x, 0.37, 0, 0.07, 0.08, 1.8)
    cyl(solid, 0x92a196, x, 0.98, 0, 0.024, 2.26, H)
  }
  box(iron, W, 0, 0.831, 0, 1, 0.129, 2.34, 0, 0.5)
  box(sheet, W, 0, 0.921, 0, 0.88, 0.078, 2.12)
  // Pleated linen stretched across the knees, draped down the table sides.
  const drape = new T.PlaneGeometry(1, 1, 38, 28)
  const verts = drape.attributes.position
  for (let k = 0; k < verts.count; k++) {
    const u = verts.getX(k) * 2,
      v = verts.getY(k) + 0.5
    const fold = 0.021 * sin(u * 17 + v * 8) + 0.013 * sin(v * 22 - u * 10)
    const knees = 0.18 * Math.exp(-(((v - 0.39) / 0.24) ** 2)) + 0.12 * Math.exp(-(((v - 0.86) / 0.15) ** 2))
    const outline = (1 - 0.25 * v) * 0.52
    const h =
      1.08 +
      fold +
      knees * (1 - 0.32 * cos(u * 8)) -
      0.45 * smooth(Math.abs(u), 0.54, 1) -
      0.34 * smooth(v, 0.9, 1)
    verts.setXYZ(k, u * outline, h, 1.22 * v - 0.096)
  }
  drape.computeVertexNormals()
  sheet.side = T.DoubleSide
  b.add(sheet, 0xc2baaa, drape, 0, 0, 0)
  b.build(table)
  const patient = group(table, 0, 1.041, 0.035)
  const winding = new T.CylinderGeometry(0.275, 0.231, 0.61, 30, 15)
  const upper = winding.attributes.position
  for (let i = 0; i < upper.count; i++) {
    const y = upper.getY(i),
      angle = Math.atan2(upper.getX(i), upper.getZ(i))
    const crease = 1 + 0.052 * sin(27 * y + angle * 2) + 0.033 * cos(angle * 9 - 6 * y)
    upper.setXYZ(
      i,
      upper.getX(i) * crease,
      y + 0.022 * sin(angle * 3 + y * 8),
      upper.getZ(i) * crease * 0.653,
    )
  }
  winding.computeVertexNormals()
  b.add(sheet, 0xc8beba, winding, 0, 0.316, 0)
  b.ball(sheet, 0xb3ada1, 0, 0.572, 0, 0.274, 0.116, 0.169, 16)
  for (const side of [-1, 1]) {
    b.ball(sheet, 0xabb2ab, side * 0.233, 0.399, 0, 0.091, 0.249, 0.12)
    b.ball(sheet, 0x899492, side * 0.23, 0.14, 0, 0.083, 0.201, 0.109)
  }
  b.cyl(sheet, 0x7e7163, 0, 0.707, 0.02, 0.089, 0.175)
  b.build(patient)
  const face = mesh(patient, heads[3], skin, 0, 0.82, 0.066)
  face.scale.setScalar(1.16)
  soft(-12, -6, 4.87, 2.84)
  for (const z of [-8, -6, -4]) {
    box(iron, W, -16.51, 1.61, z, 0.96, 3.22, 1.95, 0, 1.4)
    for (let k = 0; k < 4; k++) {
      const y = 0.49 + 0.744 * k
      // A few buckled doors no longer sit flush with the frame.
      const x = -16 + ((k + z / 2) % 3 === 0 ? 0.055 : 0)
      box(iron, k === 1 ? 0xb4c3bd : 0xe1e3cf, x, y, z, 0.085, 0.677, 1.83, 0, 1.3 + 0.17 * k)
      box(iron, W, x + 0.103, y, z, 0.076, 0.072, 0.55)
      for (const side of [-1, 1]) {
        box(iron, 0xb2a684, x + 0.064, y, z + 0.254 * side, 0.077, 0.115, 0.063)
        box(iron, 0xada992, x + 0.05, y + 0.205 * side, z - 0.83, 0.031, 0.13, 0.112)
      }
      box(sheet, 0xe8dcba, x + 0.046, y + 0.14, z + 0.64, 0.015, 0.13, 0.27)
      box(solid, 0x434036, x + 0.055, y + 0.145, z + 0.65, 0.005, 0.018, 0.155)
    }
  }
  box(iron, W, -10.22, 1.11, -9.55, 4.8, 2.22, 0.91, 0, 1.16)
  for (let i = 0; i < 24; i++) {
    const x = -12.21 + (i % 6) * 0.775,
      y = 0.31 + Math.floor(i / 6) * 0.524,
      z = i === 9 ? -8.93 : -9.06
    box(
      iron,
      i % 5 ? 0xa6b8be : 0xe5dabb,
      x,
      y,
      (z - 9.1) * 0.5,
      0.74,
      0.495,
      z + 9.17,
      0,
      0.8 + (i % 5) * 0.18,
    )
    box(iron, W, x, y + 0.085, z + 0.071, 0.27, 0.047, 0.093)
    if (i % 4) box(sheet, 0xcdc6a9, x, y - 0.03, z + 0.04, 0.17, 0.067, 0.012)
  }
  cyl(iron, W, -12, 4, -6, 0.062, 1.8)
  cyl(iron, W, -12, 3.31, -6, 0.58, 0.24, 0, 0, 24)
  for (let i = 0; i < 10; i++)
    cyl(light, 0xc0feff, -12 + 0.41 * sin(i * 0.628), 3.185, -6 + 0.41 * cos(i * 0.628), 0.095, 0.05)
  gleam(mort, -12, 3.12, -6, 3.1, 0x93efef, 0.64)
  for (const x of [-15.45, -9.36]) {
    cyl(light, 0x9cecf3, x, 4.2, -3, 0.047, 2.7, H)
    gleam(mort, x, 4.18, -3, 3, 0xa6fffe, 0.39)
  }
  for (let j = 0; j < 9; j++) {
    const u = j * 0.357
    b.add(
      iron,
      0x25251d,
      new T.TubeGeometry(
        new T.CatmullRomCurve3([
          V(-16.72, 4.8, -4 - u),
          V(-14.2, 4 - u * 0.31, -3 - u),
          V(-11.8, 4.72, -3 - u),
        ]),
        13,
        0.014,
        5,
      ),
      0,
      0,
      0,
    )
  }
  b.build(mort)
  sign('AUTOPSY   /   07', -15.91, 3.73, -6, 3.06, 0.5, H, '#94fbfb')
  // Chapel with a backlit rose window, pews, votives and six mourners.
  const chapel = rooms[1],
    mourners = []
  box(rose, W, -16.69, 2.84, 5, 3.91, 3.91, 0.14, H)
  b.add(solid, brass, new T.TorusGeometry(1.83, 0.067, 7, 56), -16.57, 2.84, 5, 0, H)
  box(wood, W, -16.51, 0.56, 5, 0.86, 1.12, 4.42, 0, 1.21)
  box(rock, W, -16.5, 1.16, 5, 0.94, 0.105, 4.6, 0, 0.84)
  box(rug, 0x991c22, -12, 0.012, 5, 1.91, 0.017, 9.68, 0, 1.74)
  for (const a of [-1, 1]) box(solid, brass, -12 + a * 0.88, 0.024, 5, 0.025, 0.01, 9.7)
  for (let i = 0; i < 44; i++) {
    const z = 3.04 + 3.91 * (i / 44),
      x = -16.26 - 0.29 * sin(i * 3.7),
      h = 0.079 + 0.31 * Math.random()
    cyl(solid, 0xf7cd94, x, 1.21 + h * 0.5, z, 0.038, h, 0, 0, 7)
    b.ball(light, 0xffe78a, x, 1.26 + h, z, 0.022, 0.063, 0.022, 6)
    if (i % 7 === 0) gleam(chapel, x, 1.26 + h, z, 0.86, 0xff8716, 0.83)
  }
  for (const [x, z] of pews) {
    soft(x, z, 3.48, 1.55)
    box(wood, W, x, 0.48, z, 2.34, 0.1, 0.59, 0, 0.74)
    box(wood, W, x, 0.76, z + 0.274, 2.34, 0.63, 0.114, 0, 0.75)
    for (const a of [-1, 1]) box(wood, W, x + 1.08 * a, 0.46, z, 0.1, 0.92, 0.65)
    b.build(chapel)
    const mourner = group(chapel, x, 0, z)
    const robe = new T.CylinderGeometry(0.19, 0.341, 1.12, 40, 14)
    const p = robe.attributes.position
    for (let k = 0; k < p.count; k++) {
      const angle = Math.atan2(p.getX(k), p.getZ(k)),
        t = p.getY(k)
      const f = 1 + 0.11 * cos(12 * angle + t * 4) + 0.064 * sin(7 * angle - t * 7)
      p.setXYZ(k, p.getX(k) * f, t + 0.042 * cos(angle * 11), p.getZ(k) * f)
    }
    robe.computeVertexNormals()
    b.add(sheet, 0x392d2d, robe, 0, 0.695, 0)
    for (const a of [-1, 1]) b.ball(sheet, 0x352b29, a * 0.197, 0.95, 0.019, 0.096, 0.343, 0.106, 12)
    b.ball(rug, 0x291e20, 0, 1.22, 0, 0.28, 0.129, 0.198)
    b.build(mourner)
    const hood = group(mourner, 0, 1.412, 0)
    b.ball(sheet, 0x443534, 0, 0, -0.04, 0.196, 0.25, 0.18, 16)
    b.ball(solid, 0x09070a, 0, -0.02, 0.084, 0.143, 0.196, 0.103, 16)
    b.add(sheet, 0x50332e, new T.TorusGeometry(0.158, 0.029, 7, 20).scale(1, 1.28, 1), 0, -0.02, 0.101)
    b.build(hood)
    const eyes = group(hood)
    for (const a of [-1, 1]) b.ball(light, 0xffdd94, a * 0.064, 0.021, 0.18, 0.013, 0.009, 0.011, 6)
    b.build(eyes)
    mourners.push({ x, z, hood, eyes, mourner })
  }
  for (const Z of [1.21, 3.78, 6.22, 8.79]) {
    for (const a of [-1, 1]) {
      if (a < 0 && Math.abs(Z - 5) < 2) continue
      const x = -12 + a * 4.07
      box(rock, 0x978777, x, 2.28, Z, 0.34, 4.56, 0.37, 0, 1.16)
      strut(wood, W, V(x, 3.04, Z), V(-12, 4.92, Z), 0.112)
      for (const y of [0.26, 2.96, 3.25, 4.32]) box(solid, brass, x, y, Z, 0.417, 0.082, 0.45)
      cyl(solid, 0xd1ae7b, x, 1.8, Z, 0.085, 0.49)
      b.ball(light, 0xffc044, x, 2.14, Z, 0.056, 0.121, 0.056)
      gleam(chapel, x, 2.2, Z, 1.49, 0xff640f, 0.75)
    }
  }
  gleam(chapel, -16.28, 2.86, 5, 6.2, 0xff6531, 0.23)
  b.build(chapel)

  // A floor-to-ceiling wall of brass card drawers. One slides out on its own.
  const archive = rooms[2]
  for (let i = 1; i < 4; i++) {
    const z = 11.57 + i * 2.62
    box(drawers, W, -16.54, 1.69, z, 2.63, 3.38, 0.96, H)
    box(wood, W, -16.48, 3.4, z, 2.63, 0.18, 1.09, H, 0.72)
  }
  for (let i = 0; i < 2; i++) box(drawers, W, -8.49 - i * 2.6, 1.69, 20.48, 2.6, 3.38, 0.96, PI)
  for (const [x, z, w] of [
    [-13.7, 16.23, 2],
    [-9.9, 13.47, 2.71],
  ]) {
    soft(x, z, w * 1.7, 2.07)
    box(wood, W, x, 0.497, z, w, 0.95, 0.9, 0, 0.94)
    box(wood, 0xb78769, x, 1, z, w + 0.1, 0.092, 1, 0, 0.74)
    for (let j = 0; j < 14; j++)
      box(
        solid,
        0xe7d8ab,
        x + sin(j) * w * 0.326,
        1.052 + j * 0.001,
        z + 0.2 * cos(j * 2),
        0.286,
        0.005,
        0.181,
        j * 4.28,
      )
    for (const a of [-1, 1]) {
      box(solid, brass, x + a * w * 0.44, 0.53, z, 0.065, 0.86, 0.928)
      box(solid, brass, x, 0.25, z + a * 0.463, w, 0.044, 0.025)
    }
  }
  for (let j = 0; j < 18; j++) {
    const x = -9.5 + (j % 3) * 0.57,
      y = 0.154 + Math.floor(j / 3) * 0.234
    box(wood, 0x826458, x, y, 13.41, 0.55, 0.21, 0.68, 0, 0.51)
    box(solid, brass, x, y, 13.06, 0.15, 0.061, 0.013)
  }
  for (const z of [12.27, 15.26, 18.17]) {
    for (const x of [-10.91, -14.02]) {
      cyl(solid, black, x, 4, z, 0.022, 1.74)
      b.add(iron, W, new T.CylinderGeometry(0.079, 0.336, 0.212, 12), x, 3.12, z)
      b.ball(light, 0xffd07a, x, 3, z, 0.135, 0.101, 0.13)
      gleam(archive, x, 2.92, z, 2.6, 0xf7952d, 0.44)
    }
  }
  b.build(archive)
  sign('LOST PROPERTY   /   UNCLAIMED', -15.8, 3.92, 18, 4.35, 0.54, H)
  const drawer = group(archive, -16.04, 1.52, 18.4)
  for (const a of [-1, 1]) box(wood, W, -0.55, 0.02, a * 0.294, 1.12, 0.45, 0.041)
  box(wood, W, -0.55, -0.168, 0, 1.13, 0.059, 0.58)
  box(wood, W, 0, 0, 0, 0.074, 0.573, 0.612)
  box(solid, brass, 0.047, 0, 0, 0.041, 0.083, 0.156)
  b.build(drawer)
  // Fingers hook over the lip as the drawer comes towards the aisle.
  for (const a of [-1, 1]) {
    b.ball(sheet, 0xa0907f, -0.045, 0.29, 0.178 * a, 0.076, 0.05, 0.079, 12)
    for (let k = 0; k < 4; k++) {
      const z = a * 0.178 + 0.028 * (k - 1.5)
      b.add(
        sheet,
        0x938273,
        new T.TubeGeometry(
          new T.CatmullRomCurve3([
            V(-0.06, 0.298, z),
            V(0.039, 0.325, z),
            V(0.083, 0.276, z),
            V(0.073, 0.193 + 0.013 * sin(k * 4), z),
          ]),
          9,
          0.0123,
          6,
        ),
        0,
        0,
        0,
      )
    }
  }
  b.ball(rug, 0x38262a, -0.422, 0.232, 0, 0.186, 0.225, 0.224, 12)
  b.build(drawer)
  const intruder = mesh(archive, heads[1], skin)
  intruder.scale.setScalar(1.36)
  const trinkets = bells.map(({ x, z }, i) => {
    const root = group(rooms[i], x, 1.33, z)
    b.add(solid, brass, new T.CylinderGeometry(0.086, 0.182, 0.24, 20), 0, 0, 0)
    b.cyl(light, 0xffb443, 0, -0.13, 0, 0.201, 0.033)
    b.ball(solid, brass, 0, -0.158, 0, 0.051, 0.052, 0.051)
    b.add(light, 0xffdd7c, new T.TorusGeometry(0.062, 0.016, 7, 17), 0, 0.161, 0)
    b.add(light, 0xffda75, new T.TorusGeometry(0.324, 0.008, 6, 36), 0, 0, 0)
    b.build(root)
    const glow = halo(x, 1.3, z, 1.45, 0xff9729, 0.72)
    root.add(glow)
    glow.position.set(0, 0, 0)
    return root
  })
  const frustum = new T.Frustum(),
    proj = new T.Matrix4()
  const bounds = rooms.map(
    (_, i) => new T.Box3(V(-17.2, -0.5, i * 10 - 10.3), V(-6.72, 5.35, i === 2 ? 21.26 : i * 10 + 0.3)),
  )
  const openings = [-6, 0, 18].map((z) => new T.Box3(V(-7.86, -0.5, z - 1.95), V(-6.47, 3.55, z + 1.95)))
  return (s, cam) => {
    const { x, z } = s.p
    const r = s.roomShock
    const t = s.time
    frustum.setFromProjectionMatrix(proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    rooms.forEach((room, i) => {
      // No sightline from the platform to the chapel through the closed carriage.
      const visible =
        !(x < -20.82 && z > 21.28 && (i !== 2 || z < 27.7)) &&
        (x < -6.63 || (i !== 1 && frustum.intersectsBox(openings[i]) && (i === 2 ? z > 9.3 : z < 10)))
      room.visible = visible && frustum.intersectsBox(bounds[i])
    })
    if (!rooms.some((room) => room.visible)) return
    const age = (i) => (r?.index === i ? r.age : -1)
    const rise = age(0)
    const snap = smooth(rise, 0.65, 0.88) * (1 - smooth(rise, 2.29, 3.02))
    patient.rotation.x = -H + snap * (1.71 + 0.061 * sin(t * 9))
    face.rotation.set(
      -0.11 + 0.12 * snap,
      Math.atan2(-6 - z, x + 12) * snap,
      0.27 + 0.09 * snap * sin(t * 14),
    )
    face.morphTargetInfluences[0] = snap
    const chapelAge = age(1)
    mourners.forEach(({ x: X, z: Z, hood, eyes, mourner }, i) => {
      const a = chapelAge - (i % 3) * 0.086
      const turn = smooth(a, 0.77, 0.94) * (1 - smooth(a, 2.38, 2.89))
      const target = Math.atan2(x - X, z - Z)
      const diff = target + H
      mourner.rotation.y = -H + Math.atan2(sin(diff), cos(diff)) * turn
      hood.rotation.set(0.46 - turn * 0.48, 0, 0.35 * turn * sin(i * 9.1))
      eyes.visible = turn > 0.6
      mourner.position.y = turn * 0.175
    })
    const j = age(2)
    const open = smooth(j, 0.52, 0.71) * (1 - smooth(j, 2.25, 2.56))
    drawer.visible = intruder.visible = j > 0 && j < 2.58 && open > 0.1
    drawer.position.x = -16.04 + open * 1.19 + 0.057 * sin(j * 28) * Math.exp(-5 * Math.max(0, j - 0.7))
    intruder.position.set(drawer.position.x - 0.41, 1.54 + 0.505 * open, 18.4)
    intruder.rotation.set(0.23, Math.atan2(x - intruder.position.x, z - 18.4), 0.44 * sin(j * 6))
    intruder.morphTargetInfluences[0] = open
    const power = (s.dark ? 0.32 : 1) * (1 - s.dread * 0.73)
    rose.emissiveIntensity = (0.54 + 0.88 * power) * (0.98 + 0.055 * sin(t * 3))
    for (let i = 0; i < glows.length; i++) {
      const { s: glow, opacity } = glows[i]
      glow.material.opacity = opacity * power * (0.9 + 0.1 * cos(t * 11 + i))
    }
    light.color.setScalar(power)
    trinkets.forEach((root, i) => {
      root.visible = !s.bells.includes(i)
      root.rotation.set(0.13 * sin(t * 4), t * 1.21, 0.18 * sin(3 * t))
      root.position.y = 1.33 + 0.057 * sin(2.4 * t)
    })
  }
}
