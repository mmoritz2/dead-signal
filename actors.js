import * as T from './assets/three.module.min.js'
import { Batch, lit, neon, group, mesh, gradient } from './geometry.js'

const { sin, cos, abs, PI, exp, max, min } = Math
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
// Solve a bent two-segment limb in the parent's coordinates. The pole
// swings elbows out and knees forward while the planted hand stays put.
const downAxis = new T.Vector3(0, -1, 0),
  ankle = new T.Vector3(),
  pole = new T.Vector3(),
  join = new T.Vector3(),
  axis = new T.Vector3(),
  inverse = new T.Quaternion()
function reachSurface(upper, lower, length, endLength, x, y, z, side, arm, body) {
  const target = ankle.set(x, y, z)
  pole.set(side, arm ? 0.33 : -0.45, arm ? -0.72 : 0.76)
  if (body) {
    inverse.copy(body.quaternion).invert()
    target.applyQuaternion(inverse)
    pole.applyQuaternion(inverse)
  }
  target.sub(upper.position)
  const d = max(0.05, target.length())
  axis.copy(target).multiplyScalar(1 / d)
  pole.addScaledVector(axis, -axis.dot(pole)).normalize()
  const along = min(length, (length * length - endLength * endLength + d * d) / (2 * d))
  join
    .copy(axis)
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(max(0, length * length - along * along)))
  upper.quaternion.setFromUnitVectors(downAxis, axis.copy(join).normalize())
  target.sub(join).normalize().applyQuaternion(inverse.copy(upper.quaternion).invert())
  lower.quaternion.setFromUnitVectors(downAxis, target)
}
function crawlPose(rig, m, time, eye) {
  const { root, hips, body, head, limbs } = rig
  const h = m.hunt,
    wall = !!h.side
  const wave = sin(m.stride),
    breathing = sin(time * 6 + m.id)
  const gait = h.phase === 'crawl' ? 1 : h.phase === 'coil' ? 1 - h.coil : 0
  const coil = h.coil,
    air = h.reach,
    prone = h.prone
  root.position.y = m.y
  root.rotation.set(0, m.angle, h.roll, 'YXZ')
  hips.position.set(0, 0, 0)
  hips.rotation.set(0, 0, 0)
  body.rotation.set(
    0.22 + 1.2 * prone - 0.24 * coil + 0.036 * breathing,
    0.14 * wave * gait,
    0.06 * cos(m.stride) * gait,
  )
  head.position.y = 0.7 - 0.03 * coil
  const dx = eye.x - m.x,
    dz = eye.z - m.z
  const outward = dx * cos(m.angle) - dz * sin(m.angle),
    along = dx * sin(m.angle) + dz * cos(m.angle)
  const side = outward * cos(h.roll) + (eye.y - m.y) * sin(h.roll)
  const above = (eye.y - m.y) * cos(h.roll) - outward * sin(h.roll)
  head.rotation.set(
    -body.rotation.x -
      T.MathUtils.clamp(Math.atan2(above, Math.hypot(side, along)), -0.75, 1.15) * min(1, prone + air),
    T.MathUtils.clamp(Math.atan2(side, max(0.55, along)), -0.89, 0.89) - body.rotation.y,
    (wall ? 0.16 : -0.18) * prone + 0.04 * breathing,
  )
  head.morphTargetInfluences[0] = min(1, 0.35 + 0.16 * breathing + coil + air)
  // Once airborne, the feet tuck under the pelvis instead of continuing
  // to reach for a ceiling that's now metres away.
  const recovery = h.phase === 'recover' ? smooth(h.clock, 0, 0.48) : 0
  const floor =
    (h.phase === 'recover' ? m.y : h.phase === 'leap' ? 0.469 : wall ? 0.485 : h.base - m.y) / m.scale
  for (const { a, arm, elbow, thigh, shin, boot } of limbs) {
    const cycle = (m.stride / (2 * PI) + (a === 1 ? 0.5 : 0)) % 1
    const swing = cycle > 0.5
    const advance = (swing ? smooth(cycle, 0.5, 1) - 0.5 : 0.5 - 2 * cycle) * 0.49 * gait
    const lift = abs(sin(cycle * 2 * PI)) * 0.158 * gait
    const feet = 1 - prone
    const tuck = air * (a === 1 ? 0.23 : 0.075)
    reachSurface(
      thigh,
      shin,
      0.435,
      0.374,
      a * (0.13 + 0.27 * prone + 0.048 * air),
      -floor + 0.106 + (!swing ? lift : 0) + tuck,
      (-0.4 - advance + 0.23 * coil) * prone + a * 0.205 * air,
      a,
      false,
    )
    boot.position.set(0, 0, 0)
    arm.position.y = 0.47
    reachSurface(
      arm,
      elbow,
      0.316,
      0.433,
      a * (0.3 + 0.18 * prone - 0.064 * air),
      (-floor + 0.012 + (swing ? lift : 0)) * prone + feet * 0.28 + air * (0.23 + a * 0.18) - 0.44 * recovery,
      0.68 + advance * prone - 0.33 * coil + air * 0.29 - 0.41 * recovery,
      a,
      true,
      body,
    )
    elbow.morphTargetInfluences[0] = 0.03 + 0.57 * coil + 0.22 * air
  }
}
const bell = (x, y) => exp(-x * x - y * y)

// Append indexed rings to a single mesh. All coordinates are in metres.
class Shell {
  points = []
  uv = []
  colors = []
  index = []
  jaw = []
  ring(n, sample, connect = true) {
    for (let i = 0; i <= n; i++) {
      const k = this.points.length / 3
      const [x, y, z, u, v, c, drop = 0] = sample(i / n, (i / n - 0.5) * 2 * PI, i)
      this.points.push(x, y, z)
      this.uv.push(u, v)
      this.colors.push(...c)
      this.jaw.push(0, -drop, -drop * 0.36)
      if (i && connect) this.index.push(k - n - 2, k - n - 1, k, k, k - 1, k - n - 2)
    }
  }
  build(morph = false) {
    const g = new T.BufferGeometry()
    for (const [key, data, size] of [
      ['position', this.points, 3],
      ['uv', this.uv, 2],
      ['color', this.colors, 3],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(data, size))
    g.setIndex(this.index)
    g.computeVertexNormals()
    if (morph) {
      g.morphTargetsRelative = true
      g.morphAttributes.position = [new T.Float32BufferAttribute(this.jaw, 3)]
    }
    return g
  }
}

// Pixel landmarks of the four portraits. The eyes, nose, teeth and chin stay
// registered to the sculpt even when each skull has different proportions.
const landmarks = [
  [222, 414, 226, 322, 354, 438, 465, 596, 218],
  [858, 1046, 238, 951, 353, 432, 459, 558, 215],
  [220, 421, 863, 322, 969, 1070, 1101, 1222, 211],
  [858, 1054, 871, 958, 985, 1066, 1098, 1220, 211],
]
export function skull(id, coarse) {
  const g = new Shell()
  const [left, right, eye, cx, nose, lip, teeth, chin, radius] = landmarks[id]
  const top = id < 2 ? 6 : 633,
    hairy = id === 1 || id === 2,
    long = id === 1
  const half = (right - left) * 0.5,
    mid = left + half
  const n = coarse ? 25 : 66,
    rows = coarse ? 20 : 54
  // Height, lateral & sagittal radii, depth offset, texture scan line.
  const profile = [
    [-0.134, 0.001, 0.001, 0.068, chin],
    [-0.125, 0.038, 0.043, 0.052, chin - 18],
    [-0.103, 0.064, 0.073, 0.029, teeth + 66],
    [-0.082, 0.072, 0.084, 0.018, teeth + 20],
    [-0.069, 0.075, 0.087, 0.014, teeth],
    [-0.06, 0.077, 0.087, 0.015, (lip + teeth) / 2],
    [-0.047, 0.078, 0.091, 0.011, lip],
    [-0.023, 0.082, 0.097, 0.007, nose + 17],
    [-0.006, 0.092, 0.105, 0.004, nose - 9],
    [0.013, 0.098, 0.112, 0.001, eye + 41],
    [0.032, 0.096, 0.112, 0, eye],
    [0.056, 0.099, 0.118, -0.002, eye - 44],
    [0.099, 0.094, 0.114, -0.009, top + 66],
    [0.13, 0.078, 0.095, -0.011, top + 21],
    [0.149, 0.049, 0.065, -0.012, top + 6],
    [0.16, 0.001, 0.001, -0.012, top],
  ]
  for (let j = 0; j <= rows; j++) {
    const h = -0.134 + (0.294 * j) / rows
    const k = profile.findIndex((p, i) => i > 0 && p[0] >= h - 1e-6)
    const prev = profile[k - 1],
      next = profile[k]
    const [, w, d, z, line] = prev.map((p, i) =>
      T.MathUtils.lerp(p, next[i], (h - prev[0]) / (next[0] - prev[0])),
    )
    g.ring(
      n,
      (_, a) => {
        const front = smooth(cos(a), 0.04, 0.55)
        const x = w * sin(a),
          ax = abs(x)
        const px = mid + (cx - mid) * (1 - smooth(h, -0.04, 0.036)) + (x * radius) / 0.098
        const socket = bell((ax - 0.042) / 0.025, (h - 0.032) / 0.016)
        const brow = bell((ax - 0.039) / 0.036, (h - 0.053 - (ax - 0.04) * 0.25) / 0.013)
        const cheek = bell((ax - 0.065) / 0.022, (h - 0.004) / 0.017)
        const hollow = bell((ax - 0.064) / 0.021, (h + 0.044) / 0.024)
        const bridge = bell(x / 0.012, (h - 0.012) / 0.035)
        const tip = bell(x / 0.016, (h + 0.01) / 0.013)
        const nostril = bell((ax - 0.017) / 0.01, (h + 0.014) / 0.009)
        const muzzle = bell(x / 0.046, (h + 0.065) / 0.044)
        const cavity = (1 - smooth(ax, 0.022, 0.038)) * bell(0, (h + 0.062 + ax * ax * 3) / 0.013)
        const lid = bell((ax - 0.043) / 0.022, (h - 0.028) / 0.009)
        const lipFold = bell((ax - 0.016) / 0.021, (h + 0.047) / 0.006)
        const crease = bell((ax - 0.031 + (0.021 + h) * 0.28) / 0.005, (h + 0.034) / 0.027)
        const relief =
          0.004 * lid +
          0.0046 * lipFold -
          0.004 * crease +
          0.013 * brow -
          0.009 * socket +
          0.01 * cheek -
          0.011 * hollow +
          0.015 * bridge +
          0.02 * tip +
          0.013 * nostril +
          0.014 * muzzle -
          0.028 * cavity
        const depth = z + d * cos(a) + front * relief
        // The back of the skull samples scalp only. Keep the black background out of the cheek and jaw.
        const back = cos(a) < 0
        const u = back ? (hairy ? mid + 202 + 25 * sin(a) : mid + sin(a) * 135) : px
        const v = back ? (hairy ? top + 42 + abs(h) * 380 : top + 14 + (1 - h / 0.16) * 47) : line
        const tint = (0.44 + 0.56 * smooth(cos(a), -0.32, 0.62)) * (0.68 + 0.32 * smooth(h, -0.134, -0.08))
        const weight = (1 - smooth(h, -0.072, -0.055)) * smooth(cos(a), 0.14, 0.96)
        const shade = tint * (1 - 0.993 * Math.min(1, cavity * 1.38))
        const asym = (id - 1.5) * 0.0023 * bell((x + 0.036) / 0.026, (h + 0.058) / 0.025)
        return [
          x,
          h + asym,
          depth,
          u / 1254,
          1 - v / 1254,
          [shade, shade, shade],
          weight * (long || id === 3 ? 0.021 : 0.028),
        ]
      },
      j > 0,
    )
  }
  const expressionCount = g.points.length / 3
  for (const a of [-1, 1]) {
    // Two irregular rows of small teeth inside the recessed lip line.
    // The lower row shares the jaw weights, without stretching the enamel.
    if (!coarse)
      for (let tooth = -3; tooth <= 3; tooth++) {
        const x = tooth * 0.0078,
          offset = sin(tooth * 41 + id * 5 + a)
        if (offset < -0.88 && tooth !== 0) continue
        for (let k = 0; k < 4; k++) {
          const width = k === 0 || k === 3 ? 0.0019 : 0.00363
          g.ring(
            6,
            (_, theta) => [
              x + width * sin(theta),
              -0.061 + a * 0.006 + (k - 1.5) * 0.0032 + offset * 0.0013,
              0.104 + 0.003 * cos(theta) - 12 * x * x,
              (mid + offset * 11) / 1254,
              1 - (top + (hairy ? 145 : 91)) / 1254,
              [0.73, 0.66, 0.54],
              a > 0 ? 0 : long || id === 3 ? 0.021 : 0.028,
            ],
            k > 0,
          )
        }
      }
    // Folds of the outer ear.
    for (let j = 0; j <= 8; j++) {
      const t = j / 8,
        rad = sin(t * PI)
      g.ring(
        8,
        (_, angle) => {
          const x = 0.095 + 0.011 * sin(angle) * rad + 0.013 * t
          const v = eye + 154 - 157 * t
          return [
            a * x,
            0.011 + (t - 0.5) * 0.075,
            a * 0.017 * cos(angle) * rad - 0.01,
            (mid + a * (206 + 27 * t + sin(angle) * 13)) / 1254,
            1 - v / 1254,
            [0.54, 0.51, 0.5],
          ]
        },
        j > 0,
      )
    }
  }
  // Tapered locks sweep down the back and across the temples.
  if (hairy) {
    // Scalp beneath the loose locks. Lower the hairline at the temples.
    for (let i = 0; i <= 9; i++) {
      const v = i / 9
      g.ring(
        coarse ? 20 : 36,
        (_, a) => {
          const extent =
            (1 - v) * (long ? -0.55 : 0.12) +
            v * 1.57 +
            (1 - v) * (long ? 1.14 : 0.62) * smooth(cos(a), 0.15, 0.81) +
            (1 - v) * (0.104 * sin(a * 12) + 0.086 * sin(21 * a + 2) + 0.061 * cos(33 * a))
          const r = cos(extent) * (1 + 0.021 * cos(17 * a))
          return [
            0.101 * r * sin(a),
            0.07 + 0.102 * sin(extent),
            0.115 * r * cos(a) - 0.014,
            (mid + 92 * sin(a)) / 1254,
            1 - (top + 21 + v * 21) / 1254,
            [0.32, 0.29, 0.27],
          ]
        },
        i > 0,
      )
    }
    const count = long ? (coarse ? 14 : 46) : coarse ? 10 : 26
    for (let i = 0; i < count; i++) {
      const a = (long ? 0.81 : 1.07) + ((long ? 4.66 : 4.14) * i) / count
      const len = long ? 0.24 + 0.12 * sin(i * 3.61) : -0.046 + 0.016 * cos(i * 1.63)
      const l = long ? 8 : 5
      for (let j = 0; j <= l; j++) {
        const t = j / l,
          b = a + 0.12 * t * sin(7 * t + i)
        const r = 0.016 + 0.082 * sin(min(1, t * (long ? 2.05 : 1.17)) * 1.57) + 0.004 * sin(i + t * 5)
        const size = (coarse ? 0.023 : 0.012) * (long ? 1 : 0.68) * (1 - t ** 2)
        g.ring(
          4,
          (_, angle) => [
            sin(b) * (r + 0.006 * sin(t * 6 + i)) - size * sin(angle),
            0.152 + 0.011 * sin(t * 4) + 0.005 * cos(i * 13) - t * (0.14 + len) + 0.006 * sin(i * 3),
            cos(b) * r * 1.14 + size * cos(angle) - 0.008,
            (mid + 185 + sin(angle) * 26) / 1254,
            1 - (top + 42 + 98 * t) / 1254,
            [0.26, 0.26, 0.28],
          ],
          j > 0,
        )
      }
    }
  }
  // A snarl is independent of the lower jaw. Raise the lip and cheek on
  // one side, compress the inner brow and tighten the bridge of the nose.
  const geo = g.build(true),
    v = geo.attributes.position
  const expression = new T.BufferAttribute(new Float32Array(v.count * 3), 3)
  for (let i = 0; i < expressionCount; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      a = abs(x),
      face = smooth(v.getZ(i), 0.046, 0.08)
    const upper = bell((a - 0.022) / 0.034, (y + 0.045) / 0.014)
    const scowl = bell((a - 0.026) / 0.024, (y - 0.054) / 0.017)
    const cheek = bell((a - 0.056) / 0.022, (y + 0.011) / 0.028)
    expression.setXYZ(
      i,
      -x * scowl * 0.19 * face,
      (0.009 * upper * (0.76 + 0.24 * sin(52 * x + id)) - 0.008 * scowl + 0.006 * cheek) * face,
      (0.004 * cheek + 0.003 * upper + 0.002 * scowl) * face,
    )
  }
  geo.morphAttributes.position.push(expression)
  return geo
}

// Cross sections are [height, width radius, depth radius, forward offset,
// lateral offset]. Pack the whole limb into one draw, including fingers.
function clothes(blouse) {
  let g = new Shell()
  const pieces = {}
  function finish(key) {
    pieces[key] = g.build()
    g = new Shell()
  }
  const shirt = blouse ? 1 : 0,
    cloth = 2,
    skin = 3
  function part(
    tile,
    rows,
    n = 12,
    { tint = [1, 1, 1], front = false, sleeve = false, fray = 0, fold = 0 } = {},
  ) {
    rows.forEach(([h, w, d, z = 0, x = 0], j) => {
      const v = (h - rows[0][0]) / (rows.at(-1)[0] - rows[0][0])
      g.ring(
        n,
        (u, a, i) => {
          const rip = (i % n) * 37.58
          const crumple =
            sin(a * 4 + v * 7) * sin(a * 3 - v * 16) + 0.62 * cos(11 * a + 8 * v) * sin(31 * v + sin(a * 5))
          const width = 1 + fold * crumple
          const y = h + (j === 0 ? fray * (sin(rip) * 0.6 - 0.4) : fold * 0.06 * cos(3 * a + j))
          const shade = (0.9 + 0.1 * cos(a) + fold * 2 * crumple) * (j === 0 ? 0.64 : 1)
          let tx = front ? 0.5 + 0.485 * sin(a) : u
          if (sleeve) tx = 0.025 + 0.27 * abs(2 * u - 1)
          if (front && cos(a) < 0) tx = 0.02 + 0.21 * abs(sin(a))
          return [
            x + w * width * sin(a),
            y,
            z + d * width * cos(a),
            ((tile % 2) + 0.014 + 0.972 * tx) * 0.5,
            (tile < 2 ? 0.5 : 0) + 0.5 * (0.014 + 0.972 * v),
            tint.map((c) => c * shade),
          ]
        },
        j > 0,
      )
    })
  }
  part(
    shirt,
    [
      [-0.104, 0.199, 0.147],
      [-0.04, 0.193, 0.139],
      [0.016, 0.19, 0.133],
      [0.06, 0.176, 0.118],
      [0.12, 0.18, 0.128],
      [0.17, 0.167, 0.118],
      [0.23, 0.175, 0.129],
      [0.32, 0.196, 0.143],
      [0.4, 0.215, 0.141],
      [0.48, 0.22, 0.125],
      [0.521, 0.211, 0.109],
      [0.555, 0.164, 0.097],
      [0.58, 0.091, 0.078],
      [0.586, 0.035, 0.041],
    ],
    40,
    { front: true, fold: 0.071, fray: 0.09 },
  )
  part(
    skin,
    [
      [0.52, 0.103, 0.096, 0.019],
      [0.57, 0.085, 0.088, 0.034],
      [0.63, 0.065, 0.076, 0.072],
      [0.705, 0.069, 0.077, 0.1],
    ],
    16,
    { tint: [0.55, 0.52, 0.49] },
  )
  for (const a of [-1, 1]) {
    part(
      shirt,
      [
        [0.419, 0.005, 0.006, 0.128, 0.074 * a],
        [0.504, 0.047, 0.018, 0.112, 0.097 * a],
        [0.563, 0.053, 0.029, 0.075, 0.092 * a],
        [0.606, 0.027, 0.048, 0.006, 0.081 * a],
      ],
      10,
      { sleeve: true },
    )
    for (let j = 0; j < 3; j++) {
      const x = a * (0.085 + j * 0.039),
        z = 0.149 * cos(x * 5)
      part(
        shirt,
        [
          [-0.149 - 0.061 * sin(j * 9 + a), 0.001, 0.001, z + 0.016, x + 0.033 * a],
          [-0.086, 0.012, 0.004, z + 0.005, x],
          [0.026, 0.008, 0.005, z - 0.018, x],
        ],
        5,
        { sleeve: true },
      )
    }
  }
  // Separate raised lapels, a placket and a frayed pocket on the work coat.
  if (!blouse) {
    for (const a of [-1, 1]) {
      part(
        shirt,
        [
          [0.293, 0.005, 0.006, 0.142, 0.06 * a],
          [0.419, 0.034, 0.014, 0.135, 0.072 * a],
          [0.525, 0.055, 0.018, 0.097, 0.116 * a],
          [0.575, 0.016, 0.009, 0.079, 0.084 * a],
        ],
        8,
        { sleeve: true, fold: 0.043 },
      )
    }
    part(
      shirt,
      [
        [0.198, 0.048, 0.007, 0.093, -0.11],
        [0.23, 0.059, 0.012, 0.107, -0.11],
        [0.33, 0.056, 0.011, 0.118, -0.117],
        [0.35, 0.059, 0.008, 0.121, -0.114],
      ],
      10,
      { sleeve: true, fray: 0.009 },
    )
    part(
      shirt,
      [
        [0.293, 0.045, 0.009, 0.131, -0.114],
        [0.316, 0.061, 0.013, 0.133, -0.114],
        [0.353, 0.06, 0.014, 0.126, -0.114],
      ],
      10,
      { sleeve: true, tint: [0.73, 0.74, 0.74] },
    )
    for (let i = 0; i < 5; i++) {
      const y = 0.024 + 0.094 * i,
        z = 0.129 + 0.016 * sin(i * 0.57)
      part(
        shirt,
        [
          [y - 0.009, 0.003, 0.004, z, -0.043],
          [y, 0.009, 0.008, z, -0.043],
          [y + 0.009, 0.003, 0.004, z, -0.043],
        ],
        8,
        { sleeve: true, tint: [1.94, 1.44, 0.74] },
      )
    }
  }
  finish('chest')
  part(
    cloth,
    [
      [-0.49, 0.017, 0.029],
      [-0.448, 0.068, 0.07],
      [-0.4, 0.082, 0.086],
      [-0.362, 0.077, 0.076],
      [-0.32, 0.08, 0.09],
      [-0.206, 0.09, 0.101],
      [-0.09, 0.099, 0.108],
      [0.045, 0.091, 0.096],
    ],
    12,
    { fold: 0.061 },
  )
  finish('thigh')
  part(
    cloth,
    [
      [-0.345, 0.069, 0.063],
      [-0.299, 0.073, 0.072],
      [-0.272, 0.064, 0.062],
      [-0.214, 0.067, 0.077, -0.01],
      [-0.14, 0.082, 0.088, -0.016],
      [-0.049, 0.074, 0.076],
      [0.01, 0.078, 0.078],
      [0.061, 0.039, 0.05],
    ],
    12,
    { fold: 0.072, fray: 0.032 },
  )
  finish('shin')
  part(
    cloth,
    [
      [-0.475, 0.067, 0.142, 0.047],
      [-0.448, 0.079, 0.149, 0.047],
      [-0.414, 0.075, 0.143, 0.045],
      [-0.38, 0.07, 0.098, 0.018],
      [-0.355, 0.068, 0.075],
      [-0.285, 0.072, 0.074],
      [-0.264, 0.071, 0.069],
    ],
    14,
    { tint: [0.31, 0.25, 0.22] },
  )
  finish('boot')
  part(
    shirt,
    [
      [-0.363, 0.034, 0.045],
      [-0.31, 0.059, 0.06],
      [-0.26, 0.065, 0.062],
      [-0.22, 0.058, 0.066],
      [-0.151, 0.074, 0.074],
      [-0.066, 0.078, 0.08],
      [0.003, 0.087, 0.095],
      [0.049, 0.074, 0.073],
      [0.067, 0.049, 0.051],
      [0.08, 0.001, 0.001],
    ],
    14,
    { fold: 0.07, sleeve: true, fray: 0.046 },
  )
  finish('arm')
  for (const a of [-1, 1]) {
    part(
      shirt,
      [
        [-0.131, 0.063, 0.054],
        [-0.094, 0.068, 0.064],
        [-0.08, 0.06, 0.064],
        [-0.041, 0.066, 0.067],
        [0.026, 0.053, 0.053],
        [0.052, 0.012, 0.019],
      ],
      16,
      { fold: 0.083, fray: 0.079, sleeve: true },
    )
    const tint = [1.03, 0.97, 0.91]
    part(
      skin,
      [
        [-0.368, 0.041, 0.017, 0.016],
        [-0.343, 0.047, 0.022, 0.011],
        [-0.31, 0.041, 0.023, 0.008],
        [-0.268, 0.031, 0.027],
        [-0.223, 0.038, 0.032],
        [-0.148, 0.047, 0.046, -0.006],
        [-0.072, 0.056, 0.055],
        [-0.034, 0.043, 0.041],
      ],
      12,
      { tint },
    )
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.0215 * a
      const len = [0.078, 0.092, 0.086, 0.071][i]
      const z = 0.017 - 0.002 * i
      const tip = -0.351 - len,
        spread = 1.36 + 0.16 * sin(i * 2)
      part(
        skin,
        [
          [tip - 0.006, 0.002, 0.002, z - 0.031, x * spread],
          [tip - 0.003, 0.007, 0.007, z - 0.026, x * spread],
          [tip + 0.006, 0.0081, 0.008, z - 0.017, x * spread],
          [tip + 0.016, 0.0085, 0.0085, z - 0.009, x * spread],
          [tip + 0.023, 0.009, 0.0095, z - 0.004, x * spread],
          [tip + 0.034, 0.008, 0.009, z + 0.003, x * spread],
          [tip + 0.047, 0.0102, 0.0107, z + 0.011, x * 1.18],
          [-0.366, 0.0094, 0.011, z + 0.006, x * 1.08],
          [-0.352, 0.011, 0.012, z, x],
          [-0.334, 0.01, 0.01, 0.009, x * 0.94],
        ],
        8,
        { tint },
      )
      part(
        skin,
        [
          [tip - 0.005, 0.002, 0.001, z - 0.036, x * spread],
          [tip - 0.003, 0.005, 0.0018, z - 0.033, x * spread],
          [tip + 0.004, 0.0056, 0.0018, z - 0.028, x * spread],
          [tip + 0.009, 0.003, 0.001, z - 0.023, x * spread],
        ],
        6,
        { tint: [0.57, 0.46, 0.34] },
      )
    }
    part(
      skin,
      [
        [-0.381, 0.002, 0.003, -0.047, -0.087 * a],
        [-0.371, 0.01, 0.009, -0.043, -0.091 * a],
        [-0.349, 0.012, 0.014, -0.022, -0.083 * a],
        [-0.332, 0.017, 0.016, -0.014, -0.055 * a],
        [-0.31, 0.022, 0.017, 0, -0.025 * a],
      ],
      8,
      { tint },
    )
    finish('forearm' + a)
    // Curl the fingers progressively at their second and third joints.
    const arm = pieces['forearm' + a],
      pos = arm.attributes.position
    const curl = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
    for (let v = 0; v < pos.count; v++) {
      const d = max(0, -pos.getY(v) - 0.352)
      const bent = smooth(d, 0, 0.097)
      curl.setXYZ(v, -pos.getX(v) * 0.34 * bent, 0.043 * bent, -0.051 * bent)
    }
    arm.morphTargetsRelative = true
    arm.morphAttributes.position = [curl]
  }
  return pieces
}

// Fresnel edge picks up the overhead blue light in both eyes.
function edgeLight(material, salvage, id) {
  material.customProgramCacheKey = () => 'infected-clothing'
  material.onBeforeCompile = (shader) => {
    addRim(shader)
    shader.uniforms.salvage = { value: salvage }
    shader.uniforms.wornCoat = { value: id === 0 ? 0.61 : id === 2 ? 0.16 : id === 1 ? 0.053 : 0.24 }
    shader.fragmentShader =
      'uniform sampler2D salvage;uniform float wornCoat;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 local=fract(vMapUv*2.);
      float skinMask=(1.-step(.5,vMapUv.y))*step(.5,vMapUv.x);
      float fabricMask=step(.5,vMapUv.y);
      vec2 quadrant=vec2(1.-skinMask,fabricMask);
      vec3 details=texture2D(salvage,(quadrant+local)*.5).rgb;
      float blend=mix(.69,wornCoat,fabricMask);
      diffuseColor.rgb=mix(diffuseColor.rgb,details*diffuse*vColor.rgb,blend);
      diffuseColor.rgb*=mix(.89,1.13,smoothstep(.0,.25,details.r));
    `,
      )
  }
}
function addRim(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float rim = pow(1.0-saturate(dot(normal,normalize(vViewPosition))),3.0);
    outgoingLight += rim*vec3(.014,.044,.058)*smoothstep(-.15,.7,normal.y+.26);
    #include <opaque_fragment>
  `,
  )
}
function eyeLight(material, id) {
  const [l, r, y] = landmarks[id]
  const power = { value: 1 },
    tint = { value: new T.Color(0xffffff) }
  power.tint = tint.value
  material.customProgramCacheKey = () => 'revenant'
  material.onBeforeCompile = (shader) => {
    addRim(shader)
    shader.uniforms.eyes = { value: new T.Vector3(l, r, y) }
    shader.uniforms.glare = power
    shader.uniforms.irisTint = tint
    shader.fragmentShader =
      'uniform vec3 eyes; uniform float glare; uniform vec3 irisTint;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
       vec2 pixel = vec2(vMapUv.x,1.-vMapUv.y)*1254.;
       vec2 dist = vec2(min(abs(pixel.x-eyes.x),abs(pixel.x-eyes.y)),(pixel.y-eyes.z)*1.32);
       float d2 = dot(dist,dist);
       float rimIris=exp(-.037*pow(abs(sqrt(d2)-11.),2.));
       vec2 pearl=dist-vec2(5.,-6.)-normalize(vViewPosition).xy*4.;
       float eyeLens=1.-smoothstep(8.,25.,length(dist));
       diffuseColor.rgb*=1.-.74*exp(-.084*d2);
       totalEmissiveRadiance += irisTint*glare*(vec3(.07,.098,.087)*rimIris+
           vec3(.83,.93,.91)*exp(-.147*dot(pearl,pearl))+
           vec3(.042,.053,.047)*eyeLens*(1.-exp(-.025*d2)));
      `,
      )
  }
  return power
}

export function infected(scene, faces, tatters, salvage) {
  for (const map of [faces, tatters]) {
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
  }
  const shadow = new T.MeshBasicMaterial({
    map: gradient(),
    color: 0,
    transparent: true,
    depthWrite: false,
    opacity: 0.97,
  })
  // One shared draw for soft contact under both boots and the trailing shadow.
  const stamps = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), shadow, 128)
  stamps.frustumCulled = false
  stamps.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(stamps)
  const stamp = new T.Object3D()
  function shade(m, x, z, width, length) {
    if (stamps.count >= stamps.instanceMatrix.count) return
    const c = cos(m.angle),
      s = sin(m.angle)
    stamp.position.set(m.x + m.scale * (x * c + z * s), 0.035, m.z + m.scale * (z * c - x * s))
    stamp.rotation.y = m.angle
    stamp.scale.set(width * m.scale, 1, length * m.scale)
    stamp.updateMatrix()
    stamps.setMatrixAt(stamps.count++, stamp.matrix)
  }
  const costumes = [clothes(false), clothes(true)]
  const heads = landmarks.map((_, id) => [skull(id, false), skull(id, true)])
  const pools = landmarks.map(() => []),
    active = new Map()
  const cap = new T.Group(),
    regalia = new T.Group(),
    brass = lit(),
    leather = lit(),
    badge = new Batch()
  badge.add(
    leather,
    0x251f1b,
    new T.CylinderGeometry(0.149, 0.104, 0.085, 24).scale(1, 1, 0.93),
    0,
    0.125,
    -0.012,
    0.15,
  )
  badge.cyl(brass, 0xc48a42, 0, 0.101, -0.006, 0.121, 0.009, 0.14, 0, 26)
  badge.ball(leather, 0x1c1511, 0, 0.077, 0.101, 0.103, 0.012, 0.082)
  badge.cyl(brass, 0xfdd57d, 0, 0.121, 0.12, 0.022, 0.009, PI / 2)
  badge.build(cap)
  for (const a of [-1, 1]) {
    badge.ball(leather, 0x412215, a * 0.202, 0.515, 0, 0.091, 0.071, 0.113)
    for (let j = 0; j < 6; j++) {
      badge.cyl(brass, 0xc39456, a * 0.059, 0.427 - j * 0.069, 0.13, 0.01, 0.018, PI / 2)
      badge.cyl(brass, 0xb08241, a * (0.147 + j * 0.019), 0.55, 0.056, 0.008, 0.089, 0.32)
    }
  }
  badge.build(regalia)
  function model(id) {
    const root = group(scene),
      hips = group(root),
      body = group(hips)
    const costume = costumes[id % 2]
    const fabric = lit(tatters, { bumpMap: tatters, bumpScale: 0.0024, specular: 0x22201c, shininess: 24 })
    const skin = lit(faces, { bumpMap: faces, bumpScale: 0.0023, specular: 0x433931, shininess: 54 })
    const eyes = eyeLight(skin, id)
    edgeLight(fabric, salvage, id)
    const head = mesh(body, heads[id][0], skin, 0, 0.699, 0.119)
    const chest = mesh(body, costume.chest, fabric)
    const limbs = []
    for (const a of [-1, 1]) {
      const thigh = mesh(hips, costume.thigh, fabric, a * 0.092, 0, 0)
      const shin = mesh(thigh, costume.shin, fabric, 0, -0.435, 0)
      const boot = mesh(shin, costume.boot, fabric)
      const arm = mesh(body, costume.arm, fabric, 0.197 * a, 0.48, 0)
      const elbow = mesh(arm, costume['forearm' + a], fabric, 0, -0.316, 0)
      limbs.push({ a, thigh, shin, boot, arm, elbow })
    }

    root.traverse((obj) => {
      if (obj.isMesh) obj.castShadow = obj.receiveShadow = true
    })
    return { id, root, body, hips, head, limbs, skin, fabric, eyes, chest }
  }

  return (s, eye) => {
    stamps.count = 0
    const all = [...s.mobs, ...s.dead]
    if (s.fright?.age >= 0) all.push(s.fright)
    for (const [m, rig] of active)
      if (!all.includes(m)) {
        active.delete(m)
        rig.root.visible = false
        pools[rig.id].push(rig)
      }
    for (const m of all) {
      if (!active.has(m)) {
        const id = m.breed ? (m.breed === 'Skitter' ? 2 : 0) : m.boss ? 3 : [0, 2, 1, 3][m.id % 4]
        active.set(m, pools[id].pop() || model(id))
      }
      const rig = active.get(m)
      const { root, hips, body, head, limbs, skin, fabric, eyes, id } = rig
      if (m.boss && cap.parent !== head) {
        head.add(cap)
        body.add(regalia)
      }
      if (cap.parent === head) cap.visible = regalia.visible = !!m.boss
      root.visible = true
      const nightmare = m === s.fright
      const vanish = m.fade || 0
      root.position.set(
        m.x,
        nightmare ? m.lift + Math.min(0.31, Math.max(-0.48, eye.y - 1.49)) * 0.92 - vanish ** 2 * 1.87 : 0,
        m.z,
      )
      root.rotation.set(0, m.angle, 0, 'YXZ')
      root.scale.set(m.scale * (1 - 0.73 * vanish), m.scale, m.scale)
      const range = Math.hypot(eye.x - m.x, eye.z - m.z)
      head.geometry = heads[id][range > 4.2 * m.scale ? 1 : 0]
      const time = (rig.time = !s.effects.freeze || m.down ? s.time : (rig.time ?? s.time))
      const walk = m.moving ?? 1,
        pace = m.pace ?? 1
      const run = smooth(pace, 1.5, 3.4)
      const turn = T.MathUtils.clamp(m.turn || 0, -0.72, 0.72)
      const wave = sin(m.stride) * walk,
        sway = cos(m.stride) * walk
      const favor = m.id % 2 ? 1 : -1
      const limp = (m.fast ? 0.18 : m.heavy ? 0.31 : 0.52 + 0.12 * (m.id % 3)) * walk
      const load = limp * max(0, favor * wave)
      const seed = m.id * 17.82
      const stumble = walk * max(0, sin(time * 1.87 + seed)) ** 18
      const shudder = sin(17 * time + seed) * stumble
      const breath = sin(time * ((m.fast ? 5.8 : 3.3) + 0.26 * cos(seed)) + m.id * 3)
      const twitch = Math.pow(max(0, cos(time * 3.8 + m.id * 7)), 18)
      const fall = smooth(m.down || 0, 0, 0.57)
      // 570 ms from the snarl to impact. Wind back, then snap forward and recover.
      const elapsed = 1.65 - m.attack
      const wind = smooth(elapsed, 0, 0.33) * (1 - smooth(elapsed, 0.33, 0.52))
      const strike = smooth(elapsed, 0.32, 0.57) * (1 - smooth(elapsed, 0.57, 1.04)) * (1 - fall)
      const reach = smooth(range, 1.06, 1.8)
      const slump = m.stun ? 0.46 : 0
      const fold = smooth(m.down || 0, 0.04, 0.34) * (1 - smooth(m.down || 0, 0.34, 0.74))
      const sideFall = m.id % 3 === 0 ? 0.63 * favor : 0
      const height =
        0.875 -
        0.047 * sway ** 2 -
        0.032 * load -
        0.025 * run -
        0.062 * strike -
        0.022 * stumble -
        0.014 * slump
      const shift = 0.032 * wave + 0.023 * load * favor
      hips.position.set(
        shift + sideFall * fall * 0.31,
        height - (height - 0.152) * fall - max(0, (m.down || 0) - 1) * 0.56,
        -0.073 * wind + 0.086 * strike,
      )
      hips.rotation.set(-fall * 1.51 + 0.28 * fold, 0, sideFall * fall)
      const lean =
        0.138 +
        0.045 * id +
        0.095 * run +
        0.042 * breath +
        0.078 * load +
        0.175 * stumble +
        slump +
        0.255 * strike -
        0.21 * wind -
        2.8 * m.flash
      const twist = -0.142 * sway + 0.128 * turn + favor * 0.36 * (strike - wind)
      body.rotation.set(
        lean * (1 - fall) - fold * 0.28,
        twist,
        (0.085 * wave + 0.11 * load * favor + 0.035 * breath + 0.115 * shudder - 0.12 * turn) * (1 - fall),
      )
      rig.chest.scale.set(1 + 0.012 * breath, 1 + 0.008 * breath, 1 + 0.022 * breath)
      const look = Math.atan2(1.55 * m.scale - eye.y, max(0.68, range))
      const neckLag = sin(m.stride - 0.68) * walk
      head.rotation.set(
        -lean * 0.9 +
          0.041 * breath -
          0.112 * twitch +
          0.105 * strike +
          0.56 * slump +
          max(-0.39, min(0.53, look)) +
          0.138 * shudder +
          0.25 * fold,
        -0.75 * twist + 0.61 * turn + 0.051 * breath + 0.057 * neckLag + 0.095 * twitch * favor,
        [0.073, -0.162, -0.074, 0.18][id] +
          0.04 * breath +
          0.126 * twitch -
          0.23 * wind -
          0.09 * neckLag +
          fold * 0.43 * favor,
      )
      head.position.set(
        -0.009 * turn,
        0.683 + 0.004 * breath - 0.021 * stumble,
        0.119 + 0.018 * wind + 0.032 * strike,
      )
      head.morphTargetInfluences[0] = min(
        1,
        0.099 + 0.093 * breath + 0.18 * twitch + 0.67 * wind + 0.9 * strike + 0.5 * fall,
      )
      if (nightmare) {
        head.rotation.z += 0.26 * sin(7 * m.age) + 0.05 * sin(m.age * 72)
        head.morphTargetInfluences[0] = Math.min(1, m.age * 6)
        head.scale.y = 1.12
        body.rotation.z += 0.18 * sin(m.age * 10)
        if (m.kind === 3) {
          const crawl = 1 - smooth(m.age, 0.36, 0.55)
          hips.position.y -= 0.56 * crawl
          body.rotation.x += 0.92 * crawl
          head.rotation.x -= 0.88 * crawl
        }
        if (m.kind === 4) head.rotation.z += 0.85 * m.side * (1 - smooth(m.age, 0.22, 0.49))
        if (m.kind === 1) body.rotation.z -= m.side * 0.29 * (1 - vanish)
        if (m.kind === 2) {
          head.rotation.z += 0.56 * (1 - vanish)
          body.rotation.x += 0.42 * (1 - smooth(m.age, 0.18, 0.5))
        }
      } else head.scale.y = 1
      if (!m.hunt || m.hunt.phase === 'recover') shade(m, 0, -0.18, 1.35, 2.44)
      const breadth = m.heavy ? 1.24 : id === 1 ? 0.85 : id === 3 ? 0.93 : 1
      body.scale.x = breadth
      head.scale.x = (m.heavy ? 1.025 : 0.882) / breadth
      head.scale.y *= 0.921
      head.scale.z = 0.925
      head.morphTargetInfluences[1] = min(
        1,
        0.13 + 0.21 * twitch + 0.22 * (1 - reach) + 0.64 * wind + 0.68 * strike + (m.hunt?.coil ?? 0) * 0.62,
      )

      if (m.hunt) crawlPose(rig, m, time, eye)
      else
        for (const { arm, elbow, thigh, shin, boot, a } of limbs) {
          // Derive hip and knee angles from a planted foot and a lifted return arc.
          const p = (m.stride / (2 * PI) + (a > 0 ? 0.5 : 0)) % 1
          const limbLength = m.fast ? 1.52 : m.heavy ? 1.14 : 1.23
          const drag = a === favor ? limp : 0
          const swing = smooth(p, 0.5, 1)
          const z = (p < 0.5 ? 0.25 - p : swing * 0.5 - 0.25) * limbLength * walk + 0.092 * a * (1 - walk)
          const lift = p > 0.5 ? sin((p - 0.5) * 2 * PI) * (0.103 + 0.071 * run - 0.107 * drag) * walk : 0
          const y = height - 0.104 - lift
          const len = Math.hypot(y, z)
          const upper = 0.435,
            lower = 0.374
          const bend = Math.acos(min(1, (len * len + upper ** 2 - lower ** 2) / (2 * upper * len)))
          thigh.rotation.set(
            (-Math.atan2(z, y) - bend) * (1 - fall) - 0.25 * fall,
            a * 0.054 + 0.28 * turn,
            a * (0.048 + 0.25 * fall) - shift * 0.94,
          )
          shin.rotation.set(0, 0, 0)
          shin.rotation.x =
            (bend + Math.asin((upper * sin(bend)) / lower)) * (1 - fall) + 0.34 * fall + 0.56 * fold
          // Rotate about the ankle so the sole is flat during the planted phase.
          const flex = (boot.rotation.x =
            -(thigh.rotation.x + shin.rotation.x) * (1 - fall) + lift * (1.65 + drag * 1.86))
          boot.position.set(0, lower * (cos(flex) - 1), lower * sin(flex))
          if (fall < 0.6) shade(m, a * 0.136 + 0.026 * wave, z + 0.04, 0.46 + lift, 0.73 + lift)
          const lead = a === favor
          const reachWeight = 1 - reach
          const loose = lead ? 0.4 + 0.13 * id : 0.17 + 0.04 * id
          const raise = loose + reachWeight * (lead ? 0.73 : 0.46)
          const drive = -a * (0.48 + 0.31 * run) * cos(m.stride - 0.28) * walk
          const lurch = stumble * (lead ? 0.51 : -0.15)
          arm.position.y = 0.471 + 0.017 * a * wave + 0.034 * wind + 0.014 * twitch
          arm.rotation.set(
            -raise +
              drive +
              0.083 * breath +
              0.95 * slump -
              lurch -
              wind * (lead ? 0.93 : -0.16) -
              strike * (lead ? 0.54 : 1.04) +
              fall * 0.71,
            -a * (0.13 + 0.09 * sway + 0.16 * strike + 0.115 * shudder),
            a * (0.145 + 0.09 * breath + 0.36 * wind + 0.52 * fall + 0.085 * load) + 0.164 * turn,
          )
          elbow.rotation.set(
            -0.43 -
              0.31 * run +
              0.19 * drive -
              0.135 * breath -
              0.18 * twitch -
              0.36 * wind +
              0.34 * strike -
              0.18 * fold,
            a * (0.21 * breath + 0.29 * wind + 0.09 * shudder),
            -a * (0.124 + 0.21 * wind),
          )
          elbow.morphTargetInfluences[0] = T.MathUtils.clamp(
            0.44 + 0.31 * sin(time * 2.4 + seed + a) + 0.35 * wind - 0.64 * strike + 0.23 * twitch,
            0,
            1,
          )
        }
      fabric.color.setHex(
        m.boss ? 0xb8553f : m.heavy ? 0xdaa776 : m.fast ? 0xc99a84 : id === 3 ? 0xb9ada2 : 0xffffff,
      )
      const ceiling = m.breed === 'Skitter'
      skin.color.setHex(ceiling ? 0xc8eadc : m.breed ? 0xf1c3ab : 0xffffff)
      if (m.breed) fabric.color.setHex(ceiling ? 0xacbfbb : 0xce8861)
      for (const mat of [skin, fabric]) {
        mat.emissive.setRGB(m.flash * 1.45, m.flash * 0.29, m.flash * 0.1)
        if (nightmare) {
          const gleam = 0.014 + 0.029 * strike
          if (m.kind === 2) mat.emissive.setRGB(0.004, 0.011, gleam)
          else mat.emissive.setRGB(gleam, 0.003, 0.001)
        }
        if (m.breed && !fall) {
          const v = (m.hunt?.exposure || 0) * 0.043 + (m.hunt?.coil || 0) * 0.012 + 0.003
          if (ceiling) mat.emissive.addScalar(v * 0.38)
          else mat.emissive.r += v
        }
        if (m.burning > 0) mat.emissive.setRGB(0.29 + 0.09 * sin(time * 19), 0.034, 0.003)
        if ((s.effects.freeze || m.ice) && !fall) mat.emissive.setRGB(0.03, 0.23, 0.36)
      }
      eyes.tint.setHex(ceiling ? 0x86ffdb : m.breed ? 0xff7645 : 0xffffff)
      eyes.value =
        (m.breed ? 1.75 : 0) * (1 - fall) +
        (nightmare ? 0.63 : 0) +
        (1 - fall) * (0.39 + 0.09 * breath + 0.7 * wind + (m.heavy ? 0.62 : 0) + min(0.58, range * 0.09))
    }
    stamps.instanceMatrix.needsUpdate = true
  }
}
