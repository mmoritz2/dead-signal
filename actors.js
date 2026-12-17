import { rescueKit } from './responder.js'
import { condensation } from './finish.js'
import { plantFoot, supportHeight } from './stride.js'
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
  pole.set(side, arm ? (body?.rotation.x < 0.9 ? -0.81 : 0.33) : -0.45, arm ? -0.72 : 0.76)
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
    elbow.morphTargetInfluences[3] = 0.22 * sin(2 * wave + a) * gait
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
    boot.rotation.set(0, 0, 0)
    arm.position.set(0.197 * a, 0.47, 0)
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
    elbow.morphTargetInfluences[1] = 0
    elbow.morphTargetInfluences[0] = 0.03 + 0.57 * coil + 0.22 * air
  }
}
// A shoulder leads the reach, with the wrist following. Target the viewer's
// shoulder line and allow the trailing arm to protect the actor's balance.
const swingArm = new T.Quaternion(),
  swingElbow = new T.Quaternion()
function snatch(arm, elbow, a, m, body, hips, eye, weight, lead) {
  if (weight <= 0.001) return
  swingArm.copy(arm.quaternion)
  swingElbow.copy(elbow.quaternion)
  const dx = (eye.x - m.x) / m.scale,
    dz = (eye.z - m.z) / m.scale
  const x = (dx * cos(m.angle) - dz * sin(m.angle)) * 0.68
  const y = T.MathUtils.clamp((eye.y - (lead ? 0.155 : 0.28)) / m.scale - hips.position.y, 0.28, 0.91)
  const z = T.MathUtils.clamp(
    dx * sin(m.angle) + dz * cos(m.angle) - hips.position.z - 0.32 / m.scale,
    0.47,
    1.04,
  )
  reachSurface(arm, elbow, 0.316, 0.426, x + a * (lead ? 0.188 : 0.254), y, z, a, true, body)
  arm.quaternion.slerp(swingArm, 1 - weight)
  elbow.quaternion.slerp(swingElbow, 1 - weight)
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
// Landmarks measured on the second 1254px makeup sheet.
const patientsUV = [
  [209, 459, 185, 333, 335, 434, 456, 620, 254],
  [841, 1073, 226, 956, 378, 471, 493, 618, 217],
  [211, 446, 846, 328, 979, 1081, 1104, 1248, 235],
  [853, 1081, 822, 961, 966, 1084, 1109, 1246, 233],
]
// Landmark positions in the rail crew's 1254px contact sheet. Keep the
// iris shader and the anatomical surface on the same calibration.
const crewUV = [
  [181, 464, 151, 321, 335, 421, 465, 619, 301],
  [803, 1099, 171, 960, 352, 439, 488, 620, 299],
  [177, 475, 788, 331, 933, 1042, 1096, 1246, 303],
  [798, 1104, 788, 949, 978, 1078, 1121, 1247, 301],
]
// The four waterlogged residents use their own measured eye and lip lines.
const drownedUV = [
  [210, 432, 219, 321, 357, 455, 484, 615, 262],
  [834, 1055, 226, 941, 352, 443, 488, 612, 267],
  [201, 446, 846, 325, 974, 1081, 1116, 1244, 269],
  [820, 1079, 855, 950, 997, 1101, 1138, 1246, 265],
]
const features = (patient) =>
  patient === 3 ? drownedUV : patient === 2 ? crewUV : patient ? patientsUV : landmarks
export function skull(id, coarse, patient = false) {
  const g = new Shell()
  const [left, right, eye, cx, nose, lip, teeth, chin, radius] = features(patient)[id]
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
        const orbitX = (half * 0.098) / radius,
          ex = (ax - orbitX) / 0.02,
          ey = (h - 0.032 + 0.05 * (ax - orbitX)) / 0.0083
        const socket = bell((ax - orbitX) / 0.025, (h - 0.032) / 0.016)
        const cornea = Math.sqrt(max(0, 1 - ex * ex - ey * ey))
        const eyelid = exp(-((Math.hypot(ex, ey) - 1) ** 2) * 11)
        const lowerLid = bell(ex, (ey + 1.55) * 2)
        const temple = bell((ax - 0.083) / 0.014, (h - 0.04) / 0.027)
        const brow = bell((ax - 0.039) / 0.036, (h - 0.053 - (ax - 0.04) * 0.25) / 0.013)
        const cheek = bell((ax - 0.065) / 0.022, (h - 0.004) / 0.017)
        const hollow = bell((ax - 0.064) / 0.021, (h + 0.044) / 0.024)
        const bridge = bell(x / 0.012, (h - 0.012) / 0.035)
        const tip = bell(x / 0.016, (h + 0.01) / 0.013)
        const nostril = bell((ax - 0.017) / 0.01, (h + 0.014) / 0.009)
        const muzzle = bell(x / 0.046, (h + 0.065) / 0.044)
        const mouthY = h + 0.062 + ax * ax * 3 + 0.0018 * sin(84 * x + id)
        const cavity = bell((ax / 0.034) ** 2, mouthY / (0.015 - 0.005 * smooth(ax, 0.016, 0.036)))
        const lid = bell((ax - 0.043) / 0.022, (h - 0.028) / 0.009)
        const lipFold = bell((ax - 0.016) / 0.021, (h + 0.047) / 0.006)
        const crease = bell((ax - 0.031 + (0.021 + h) * 0.28) / 0.005, (h + 0.034) / 0.027)
        const relief =
          0.004 * lid +
          0.0046 * lipFold -
          0.004 * crease +
          (patient ? [0.016, 0.009, 0.019, 0.012][id] : 0.013) * brow -
          0.009 * socket +
          0.01 * cheek -
          (patient ? [0.016, 0.014, 0.009, 0.019][id] : 0.011) * hollow +
          0.015 * bridge +
          0.02 * tip +
          0.013 * nostril +
          0.014 * muzzle -
          0.028 * cavity
        const tearDuct = bell((ax - orbitX) / 0.014, (h - 0.032) / 0.0083)
        const chinPad = bell(x / 0.042, (h + 0.099) / 0.019)
        const browFold = bell(x / 0.027, (h - 0.069) / 0.006)
        // The new scans have a wider jaw and deeper nasolabial fold.
        const furrow = bell((ax - 0.013 + 0.18 * (h - 0.055)) / 0.0029, (h - 0.062) / 0.014)
        const tendon = bell((ax - 0.055 - 0.31 * (h + 0.07)) / 0.008, (h + 0.075) / 0.031)
        const crewRelief =
          patient >= 2
            ? 0.0034 * tendon -
              0.0025 * furrow +
              0.0034 * cheek -
              0.0021 * crease +
              0.0023 * nostril +
              0.0043 * sin(id * 4.7 + x * 43) * brow
            : 0
        const depth =
          z +
          d * cos(a) +
          front *
            (relief +
              crewRelief +
              0.0038 * cornea +
              0.0026 * eyelid +
              0.0021 * lowerLid -
              0.0037 * temple +
              0.0061 * tearDuct +
              0.008 * chinPad -
              0.0028 * browFold +
              0.0026 * sin(x * 67 + id) * cheek)
        const jawWidth =
          patient === 3
            ? [0.97, 0.91, 1.11, 0.95][id]
            : patient
              ? [1.03, 0.875, 1.12, 0.952][id]
              : [0.972, 0.91, 1.09, 1.018][id]
        const width = 1 + (jawWidth - 1) * (1 - smooth(h, -0.093, 0.012))
        const cant = 0.0043 * sin(id * 3.7 + 2) * bell(x / 0.045, (h + 0.071) / 0.044)
        const scar = bell((x + 0.055 * sin(5 * id + 1) + 0.19 * h) / 0.003, (h + 0.024) / 0.044)
        // The back of the skull samples scalp only. Keep the black background out of the cheek and jaw.
        const back = cos(a) < 0
        const u = back ? (hairy ? mid + 202 + 25 * sin(a) : mid + sin(a) * 135) : px
        // Avoid stretching a single scan line over a bald crown.
        const scalp = smooth(h, 0.082, 0.148)
        const v = back
          ? hairy
            ? top + 42 + abs(h) * 380
            : top + 14 + (1 - h / 0.16) * 47
          : line + scalp * (34 + 31 * sin(a * 2.6 + h * 41) + 9 * sin(a * 6))
        const tint = (0.44 + 0.56 * smooth(cos(a), -0.32, 0.62)) * (0.68 + 0.32 * smooth(h, -0.134, -0.08))
        const weight =
          (1 - smooth(h, -0.072, -0.055)) * smooth(cos(a), 0.14, 0.96) * (1 - 0.42 * smooth(ax, 0.022, 0.058))
        const shade = tint * (1 - 0.993 * Math.min(1, cavity * 1.38))
        const asym = (id - 1.5) * 0.0023 * bell((x + 0.036) / 0.026, (h + 0.058) / 0.025)
        return [
          x * width + cant * front,
          h + asym + 0.003 * sin(id * 2.4) * front * tip,
          depth - front * 0.003 * scar,
          u / 1254,
          1 - v / 1254,
          [shade * (1 - 0.2 * scar), shade * (1 - 0.67 * scar), shade * (1 - 0.69 * scar)],
          weight * (long || id === 3 ? 0.021 : 0.028),
        ]
      },
      j > 0,
    )
  }
  const expressionCount = g.points.length / 3
  for (const a of [-1, 1]) {
    // A recessed dental arch follows the lower teeth as the jaw pivots.
    if (!coarse)
      for (let j = 0; j <= 4; j++) {
        const lip = sin((j * PI) / 4)
        g.ring(
          20,
          (_, angle) => [
            (0.028 + 0.005 * lip) * sin(angle),
            -0.061 + a * 0.015 + (j - 2) * 0.004,
            0.078 + (0.021 + 0.004 * lip) * cos(angle),
            (mid + 19 * sin(angle)) / 1254,
            1 - (top + 103) / 1254,
            [0.28, 0.069, 0.058],
            a < 0 ? (long || id === 3 ? 0.021 : 0.028) : 0,
          ],
          j > 0,
        )
      }
    // Two irregular rows of small teeth inside the recessed lip line.
    // The lower row shares the jaw weights, without stretching the enamel.
    if (!coarse)
      for (let tooth = -3; tooth <= 3; tooth++) {
        const x = tooth * 0.0078 + 0.0007 * sin(tooth * 4.1 + id + a),
          offset = sin(tooth * 41 + id * 5 + a)
        if (offset < -0.88 && tooth !== 0) continue
        for (let k = 0; k < 4; k++) {
          const width =
            (k === 0 || k === 3 ? 0.00303 : 0.00388) * (1.07 - 0.079 * abs(tooth) + 0.067 * offset)
          g.ring(
            6,
            (_, theta) => [
              x + width * Math.sign(sin(theta)) * abs(sin(theta)) ** 0.72 + (k - 1.5) * 0.00048 * offset,
              -0.061 +
                a * 0.006 +
                (k - 1.5) * (0.0034 + 0.00068 * offset) +
                offset * 0.0015 +
                (0.0022 * abs(tooth)) / 3,
              0.104 + 0.003 * cos(theta) - 11 * x * x,
              (mid + offset * 11) / 1254,
              1 - (top + (hairy ? 145 : 91)) / 1254,
              (a > 0 ? k === 3 : k === 0)
                ? [0.21, 0.078, 0.045]
                : [0.55 + 0.14 * offset, 0.464 + 0.1 * offset, 0.32 + 0.08 * offset],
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
  const hairStart = g.points.length / 3
  // Clumped wet fringe: root the locks at different heights underneath
  // the scalp, then follow its curvature before they touch the forehead.
  if (patient === 3 && hairy && !coarse) {
    for (let i = 0; i < 56; i++) {
      const p = (((i * 1.618) % 1) - 0.5) * 2.4
      for (let j = 0; j < 10; j++) {
        const u = j / 9,
          l = 1.344 - u * (0.927 + 0.41 * sin(5.72 * i))
        const a = p + 0.085 * sin(i * 1.7 + 3.9 * u) + 0.17 * u
        const r = 0.0028 * (1 - 0.921 * u) * (0.72 + 0.26 * cos(i * 9))
        g.ring(
          3,
          (_, q) => [
            0.111 * cos(l) * sin(a) + r * cos(q),
            0.065 + 0.108 * sin(l),
            0.128 * cos(l) * cos(a) - 0.004 + r * sin(q),
            (mid + 92 * sin(a)) / 1254,
            1 - (top + 19 + 41 * u) / 1254,
            [0.107, 0.086, 0.072],
          ],
          j > 0,
        )
      }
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
          const r = cos(extent) * (1.056 + 0.024 * cos(17 * a))
          return [
            0.102 * r * sin(a),
            0.072 + 0.103 * sin(extent),
            0.121 * r * cos(a) - 0.011,
            (mid + 92 * sin(a)) / 1254,
            1 - (top + 21 + v * 21) / 1254,
            [0.32, 0.29, 0.27],
          ]
        },
        i > 0,
      )
    }
    // Broken locks over the forehead and damp strands stuck to the face.
    if (!coarse)
      for (let i = 0; i < (long ? 48 : 19); i++) {
        const side = i % 2 ? 1 : -1
        const tuft = (i % 9) / 9
        const bend = 0.3 + 0.97 * tuft
        const len = (long ? 0.107 : 0.038) * (0.57 + tuft) + 0.022 * sin(13 * i)
        for (let j = 0; j < 9; j++) {
          const t = j / 8
          const a = side * (bend + 0.073 * sin(i * 11 + t * 4) + 0.14 * t)
          const h = (patient === 3 ? 0.147 : 0.127) - t * len
          const r =
            0.109 -
            (patient === 3 ? 0.062 : 0.022) * (1 - smooth(t, 0, 0.43)) -
            0.015 * smooth(t, 0.73, 1) * tuft
          const w = (0.0011 + 0.0019 * (1 + cos(i * 7))) * (1 - 0.96 * t)
          g.ring(
            3,
            (_, b) => [
              r * sin(a) + w * sin(b),
              h,
              0.002 + 1.16 * r * cos(a) + w * cos(b),
              (mid + 119 + 20 * sin(i)) / 1254,
              1 - (top + 29 + 32 * t) / 1254,
              [0.134, 0.109, 0.091],
            ],
            j > 0,
          )
        }
      }
    // Broken flyaways follow the existing hair morph. Give the crown
    // its own fine overlapping locks so it holds up when seen from above.
    if (!coarse) {
      for (let j = 0; j < (long ? 61 : 32); j++) {
        const angle = j * 2.39996
        const length = 0.58 + 0.38 * (0.5 + 0.5 * sin(j * 8.4)) + 0.62 * (1 - smooth(cos(angle), -0.42, 0.71))
        for (let i = 0; i < 8; i++) {
          const t = i / 7,
            e = length * t
          const a = angle + 0.39 * (1 - t) + 0.07 * sin(t * 6.2 + j * 1.3)
          const radius = sin(e) * (0.104 + 0.003 * sin(12 * j + e * 2))
          const width = (0.0024 + 0.0021 * (0.5 + 0.5 * sin(j * 14))) * (1 - 0.91 * t)
          g.ring(
            3,
            (_, q) => [
              (radius + width * sin(q)) * sin(a) + 0.003 * cos(q),
              0.067 + 0.106 * cos(e) - 0.024 * t * t + 0.003 * sin(j * 4 + t * 4) + width * cos(q),
              1.15 * (radius + width * sin(q)) * cos(a) - 0.009,
              (mid + 93 * sin(a) + 14 * cos(q)) / 1254,
              1 - (top + 22 + 29 * t) / 1254,
              [0.14, 0.13, 0.12],
            ],
            i > 0,
          )
        }
      }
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
    const flare = bell((a - 0.016) / 0.008, (y + 0.012) / 0.007)
    const tendon = bell((a - 0.039 + (y + 0.048) * 0.27) / 0.004, (y + 0.042) / 0.023)
    const scowl = bell((a - 0.026) / 0.024, (y - 0.054) / 0.017)
    const cheek = bell((a - 0.056) / 0.022, (y + 0.011) / 0.028)
    expression.setXYZ(
      i,
      (Math.sign(x) * 0.003 * flare - x * scowl * 0.19) * face,
      (0.009 * upper * (0.76 + 0.24 * sin(52 * x + id)) - 0.008 * scowl + 0.006 * cheek) * face,
      (0.003 * flare - 0.0036 * tendon + 0.004 * cheek + 0.003 * upper + 0.002 * scowl) * face,
    )
  }
  // A partial droop on one side and independent deformation of the
  // eyelids keep the orbit still while the face contracts.
  const blink = new T.BufferAttribute(new Float32Array(v.count * 3), 3)
  const sneer = new T.BufferAttribute(new Float32Array(v.count * 3), 3)
  for (let i = 0; i < expressionCount; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    const front = smooth(z, 0.048, 0.081)
    const lid = front * bell((abs(x) - (half * 0.098) / radius) / 0.022, (y - 0.033) / 0.016)
    blink.setXYZ(i, 0, -0.011 * lid * (x > 0 ? 1 : 0.84), 0.0035 * lid)
    const lip = front * bell((x - 0.024) / 0.022, (y + 0.052) / 0.019)
    const tendon = front * bell((x - 0.043) / 0.012, (y + 0.043) / 0.043)
    sneer.setXYZ(i, 0.004 * lip, 0.007 * lip - 0.003 * tendon, 0.003 * tendon)
    const jaw = geo.morphAttributes.position[0]
    // Rotate the chin back toward the ears instead of stretching it straight down.
    const down = -jaw.getY(i)
    jaw.setZ(i, -down * min(0.76, max(0.19, (-y - 0.035) * 6.6)))
  }
  const trailing = new T.BufferAttribute(new Float32Array(v.count * 3), 3)
  for (let i = hairStart; i < v.count; i++) {
    const w = smooth(0.096 - v.getY(i), 0, 0.32)
    trailing.setXYZ(i, 0.052 * w, 0.012 * w, 0.043 * w)
  }
  geo.morphAttributes.position.push(expression, trailing, blink, sneer)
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
    // Sternomastoid tendons run from behind the jaw to the collar.
    part(
      skin,
      [
        [0.526, 0.007, 0.009, 0.109, 0.021 * a],
        [0.561, 0.011, 0.012, 0.108, 0.029 * a],
        [0.615, 0.014, 0.013, 0.126, 0.046 * a],
        [0.66, 0.011, 0.011, 0.107, 0.057 * a],
        [0.701, 0.005, 0.007, 0.072, 0.061 * a],
      ],
      9,
      { tint: [0.72, 0.61, 0.57] },
    )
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
  // Pin the collar to the shoulders. Let the lower fabric swing and the
  // front compress into folds separately from breathing and head motion.
  const torso = pieces.chest
  const verts = torso.attributes.position
  const hem = new T.BufferAttribute(new Float32Array(verts.count * 3), 3)
  const pleat = new T.BufferAttribute(new Float32Array(verts.count * 3), 3)
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i),
      y = verts.getY(i),
      z = verts.getZ(i)
    const free = 1 - smooth(y, -0.12, 0.36)
    const crease = bell((y - 0.19) / 0.175, x / 0.26) * sin(y * 66 + x * 12 + sin(12 * x))
    hem.setXYZ(i, free * (0.034 + 0.006 * sin(23 * x)), 0.031 * x * free, -x * 0.31 * free)
    pleat.setXYZ(i, 0.029 * crease * x, -0.037 * free * max(0, z / 0.15), 0.147 * crease * z + 0.024 * free)
  }
  torso.morphTargetsRelative = true
  torso.morphAttributes.position = [hem, pleat]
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
      [-0.365, 0.002, 0.002],
      [-0.353, 0.048, 0.042],
      [-0.339, 0.058, 0.056],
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
    { fold: 0.066, sleeve: true, fray: 0.008 },
  )
  finish('arm')
  for (const a of [-1, 1]) {
    part(
      shirt,
      [
        [-0.134, 0.041, 0.041],
        [-0.128, 0.056, 0.054],
        [-0.114, 0.062, 0.056],
        [-0.094, 0.068, 0.064],
        [-0.08, 0.06, 0.064],
        [-0.041, 0.066, 0.067],
        [0.002, 0.067, 0.068],
        [0.026, 0.063, 0.065],
        [0.041, 0.051, 0.049],
        [0.052, 0.012, 0.019],
      ],
      16,
      { fold: 0.083, fray: 0.023, sleeve: true },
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
        [-0.034, 0.053, 0.051],
        [0.012, 0.049, 0.051],
        [0.033, 0.009, 0.011],
      ],
      12,
      { tint },
    )
    const digits = []
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.0215 * a
      const len = [0.077, 0.09, 0.083, 0.063][i]
      const z = 0.017 - 0.002 * i
      const tip = -0.351 - len,
        spread = 1.33 + 0.135 * sin(i * 2)
      const size = [1.04, 1.06, 0.96, 0.84][i]
      const end = x * spread
      const start = g.points.length / 3
      const skinTone = [1.13, 0.9, 0.83]
      const rad = 0.009 * size
      part(
        skin,
        [
          [tip - 0.004, 0.003, 0.003, z - 0.025, end],
          [tip - 0.002, 0.007 * size, 0.006, z - 0.022, end],
          [tip + 0.006, rad, 0.008, z - 0.015, end],
          [tip + 0.013, rad * 0.94, 0.0082, z - 0.008, end],
          [tip + 0.016, rad * 0.92, 0.0083, z - 0.005, end],
          [tip + 0.02, rad * 1.11, 0.0094, z - 0.002, end],
          [tip + 0.024, rad, 0.009, z + 0.001, end],
          [tip + 0.031, rad * 0.96, 0.0085, z + 0.005, end * 0.965],
          [tip + len * 0.5, rad * 1.15, 0.0103, z + 0.009, x * 1.19],
          [tip + len * 0.5 + 0.005, rad * 1.17, 0.0108, z + 0.01, x * 1.16],
          [tip + len * 0.5 + 0.011, rad * 1.02, 0.0095, z + 0.009, x * 1.13],
          [-0.365, rad * 1.16, 0.011, z + 0.006, x * 1.08],
          [-0.353, rad * 1.28, 0.014, z + 0.004, x],
          [-0.334, 0.01, 0.011, 0.009, x * 0.92],
        ],
        10,
        { tint: skinTone },
      )
      // Each nail lies on the outside of its own curved distal joint.
      const nail = g.points.length / 3
      part(
        skin,
        [
          [tip - 0.002, 0.003 * size, 0.0019, z - 0.014, end],
          [tip + 0.002, 0.006 * size, 0.002, z - 0.009, end],
          [tip + 0.01, 0.0056 * size, 0.0017, z - 0.002, end],
          [tip + 0.013, 0.003 * size, 0.001, z + 0.0008, end],
        ],
        8,
        { tint: [1.42, 1.21, 0.81] },
      )
      const rear = g.points.length / 3
      // Color and UVs follow the bone throughout the bend. Adjacent vertices
      // on opposite sides of the same joint must share a curl and a delay.
      for (let v = start; v < rear; v++) {
        digits[v] = i
        const t = g.points[3 * v + 1] - tip
        const crease = exp(-(((t - 0.016) / 0.003) ** 2)) + 0.63 * exp(-(((t - len * 0.5) / 0.0045) ** 2))
        const bruise = 1 - smooth(t, 0.007, 0.031)
        g.uv[2 * v] = 0.521 + 0.09 * i + 0.143 * (g.uv[2 * v] - 0.5)
        g.uv[2 * v + 1] = 0.064 + 0.042 * i + 0.277 * g.uv[2 * v + 1]
        if (v < nail) {
          g.colors[3 * v] *= 1 - 0.21 * crease - 0.36 * bruise
          g.colors[3 * v + 1] *= 1 - 0.51 * crease - 0.59 * bruise
          g.colors[3 * v + 2] *= 1 - 0.49 * crease - 0.41 * bruise
        }
      }
      // Extensor tendons merge with the back of the hand at the wrist.
      part(
        skin,
        [
          [-0.361, 0.003, 0.003, z + 0.013, x],
          [-0.35, 0.006, 0.004, z + 0.013, x * 0.98],
          [-0.332, 0.0041, 0.004, 0.032 - 0.003 * abs(i - 1), x * 0.83],
          [-0.302, 0.0028, 0.003, 0.03 - 0.003 * abs(i - 1), x * 0.57],
          [-0.267, 0.001, 0.001, 0.025, x * 0.46],
        ],
        6,
        { tint: [1.3, 1.14, 1.08] },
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
    const spread = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
    const hook = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
    for (let v = 0; v < pos.count; v++) {
      const d = max(0, -pos.getY(v) - 0.352)
      const x = pos.getX(v),
        digit = digits[v]
      if (digit == null) continue
      const bent = smooth(d, 0, [0.077, 0.09, 0.083, 0.063][digit])
      const claw = [0.79, 1, 0.93, 0.84][digit] * bent
      curl.setXYZ(v, -x * 0.31 * claw, 0.041 * claw, -0.047 * claw)
      const fan = [-0.93, 0.56, -0.14, 0.96][digit] * bent
      spread.setXYZ(v, 0.009 * a * fan, 0.012 * fan, 0.019 * fan)
      const lead = [-0.6, -0.31, 0.56, 0.82][digit] * bent
      hook.setXYZ(v, -0.13 * x * lead, 0.022 * lead, -0.028 * lead)
    }
    arm.morphTargetsRelative = true
    const wrist = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
    for (let v = 0; v < pos.count; v++) {
      const d = max(0, -pos.getY(v) - 0.261)
      const f = smooth(d, 0, 0.079)
      wrist.setXYZ(v, -a * 0.09 * d * f, 0.024 * d * f, -0.333 * d * f)
    }
    arm.morphAttributes.position = [curl, wrist, spread, hook]
  }
  return pieces
}

// Fresnel edge picks up the overhead blue light in both eyes.
function edgeLight(material, salvage, id, canvas, coat, shift, skinTexture) {
  material.customProgramCacheKey = () => 'infected-clothing'
  material.onBeforeCompile = (shader) => {
    addRim(shader)
    shader.uniforms.skinTexture = { value: skinTexture }
    shader.uniforms.uniformCloth = { value: coat }
    shader.uniforms.uniformMix = { value: shift }
    shader.uniforms.canvasFibres = { value: canvas }
    shader.uniforms.salvage = { value: salvage }
    shader.uniforms.wornCoat = { value: id === 0 ? 0.61 : id === 2 ? 0.16 : id === 1 ? 0.053 : 0.24 }
    shader.fragmentShader =
      'uniform sampler2D skinTexture,salvage,canvasFibres,uniformCloth;uniform float wornCoat,uniformMix;\n' +
      shader.fragmentShader
        .replace(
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
      vec3 fray=texture2D(canvasFibres,local*vec2(2.13,1.69)+wornCoat).rgb;
      float damp=1.-smoothstep(.025,.24,fray.g);
      float cotton=step(.5,vMapUv.x)*fabricMask;
      diffuseColor.rgb*=mix(vec3(.89),vec3(.47)+fray*1.8,fabricMask);
      diffuseColor.rgb+=cotton*fray*.127*vColor.rgb;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.79,.57,.53),damp);
      vec3 epidermis=texture2D(skinTexture,local*vec2(1.65,1.21)+wornCoat).rgb;
      float pore=smoothstep(.12,.52,epidermis.g);
      vec3 mottled=mix(vec3(.38,.42,.46),vec3(.86,.85,.82),pore);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.46+epidermis*mottled*.58*vColor.rgb,skinMask);
      vec3 uniformTex=texture2D(uniformCloth,local).rgb;
      float tape=smoothstep(.055,.25,uniformTex.r-uniformTex.b)*smoothstep(.1,.34,uniformTex.r);
      vec3 stained=uniformTex*(.81+.47*fray+.18*(1.-damp))*vColor.rgb*diffuse;
      diffuseColor.rgb=mix(diffuseColor.rgb,stained,fabricMask*uniformMix);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.07,.96,.99),skinMask*.69);
      float blotch=smoothstep(.039,.191,epidermis.r-epidermis.g);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.78,.42,.51),skinMask*blotch);
      diffuseColor.rgb+=epidermis*vec3(.075,.066,.059)*skinMask*vColor.rgb;
      totalEmissiveRadiance+=uniformMix*tape*uniformTex*.037*fabricMask;
    `,
        )
        .replace(
          '#include <specularmap_fragment>',
          `
      #include <specularmap_fragment>
      specularStrength*=.26+1.18*damp+(.24+.78*pore)*skinMask+uniformMix*tape*fabricMask*1.86;

    `,
        )
  }
}
function addRim(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float rim = pow(1.0-saturate(dot(normal,normalize(vViewPosition))),3.0);
    // Keep pores and weave visible on the shaded sides of near figures.
    float fill=1.-smoothstep(1.2,4.4,length(vViewPosition));
    outgoingLight+=diffuseColor.rgb*vec3(.073,.086,.092)*fill*(.78+.22*normal.y);
    outgoingLight += rim*vec3(.012,.034,.047)*smoothstep(-.15,.7,normal.y+.26);
    #include <opaque_fragment>
  `,
  )
}
function eyeLight(material, id, patient) {
  const [l, r, y] = features(patient)[id]
  const power = { value: 1 },
    tint = { value: new T.Color(0xffffff) }
  power.tint = tint.value
  power.gaze = new T.Vector3()
  material.customProgramCacheKey = () => 'revenant'
  material.onBeforeCompile = (shader) => {
    addRim(shader)
    shader.uniforms.lipHeight = { value: features(patient)[id][5] - y }
    shader.uniforms.cheek = { value: id * 0.173 }
    shader.uniforms.eyes = { value: new T.Vector3(l, r, y) }
    shader.uniforms.glare = power
    shader.uniforms.irisTint = tint
    shader.uniforms.gaze = { value: power.gaze }
    shader.fragmentShader =
      'uniform vec3 eyes, gaze; uniform float glare,cheek,lipHeight; uniform vec3 irisTint;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec2 pixel=vec2(vMapUv.x,1.-vMapUv.y)*1254.;
        float nearEye=step(.5*(eyes.x+eyes.y),pixel.x);
        vec2 orbit=pixel-vec2(mix(eyes.x,eyes.y,nearEye),eyes.z);
        float edge=length(orbit*vec2(.61,1.19));
        float sclera=1.-smoothstep(13.,24.,edge);
        vec2 shift=gaze.xy+vec2((.5-nearEye)*2.,0.);
        vec2 lid=orbit-shift*sclera;
        vec2 coords=vMapUv+vec2(-shift.x,shift.y)*sclera/1254.;
        vec3 pigment=texture2D(map,coords).rgb;
        float shadow=1.-smoothstep(14.,50.,edge);
        float lip=1.-smoothstep(3.,25.,abs(pixel.y-eyes.z-lipHeight));
        float bruise=exp(-.0007*dot(orbit-vec2(0.,24.),orbit-vec2(0.,24.)));
        vec2 faceUV=vec2(.04+cheek*.19,.923)+.057*fract(vMapUv*3.+cheek);
        vec3 skinNoise=texture2D(map,faceUV).rgb;
        float pore=smoothstep(.043,.375,skinNoise.g);
        // Moisture around the eyes follows the lower lid, with separate
        // specular response for the oily brow and the drier hollow cheeks.
        // Narrow capillary lines follow the lower orbit. Fine detail falls
        // away with distance to keep both eyes steady during a lunge.
        float detail=1.-smoothstep(.89,3.75,length(vViewPosition));
        float capillary=abs(orbit.x-13.*sin(orbit.y*.033+cheek*8.)-3.*sin(orbit.y*.18)+11.);
        float skinMask=smoothstep(19.,39.,orbit.y)*(1.-smoothstep(57.,118.,orbit.y));
        pigment*=1.-vec3(.14,.46,.32)*exp(-.29*capillary*capillary)*skinMask*detail;
        float trail=orbit.x+12.*sin((orbit.y+cheek*90.)*.034)+8.;
        float tear=exp(-.092*trail*trail)*smoothstep(9.,26.,orbit.y)*(1.-smoothstep(43.,93.,orbit.y));
        float browOil=exp(-.00056*dot(orbit+vec2(0.,47.),orbit+vec2(0.,47.)));
        float eyelid=smoothstep(0.,1.,gaze.z)*sclera;
        pigment=mix(pigment,texture2D(map,vMapUv+vec2(0.,.013)).rgb,eyelid);
        pigment*=mix(vec3(1.),vec3(.86,.58,.69),bruise);
        pigment*=mix(.89,1.1,pore)*(1.-.28*tear);

        diffuseColor.rgb*=pigment*(1.12-.11*shadow);
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.07,.81,.79),max(shadow,lip*.46));
      `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
        float radius=length(lid);
        float waterline=exp(-abs(edge-12.)*.47)*smoothstep(4.,10.,orbit.y);
        float vein=smoothstep(.59,.91,sin(orbit.y*.62+sin(orbit.x*.41)*1.3));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.96,.59,.52),sclera*vein*.34);

        float iris=1.-smoothstep(10.,13.,radius);
        float pupil=1.-smoothstep(3.6,6.2,radius);
        float arcus=smoothstep(6.,10.,radius)*(1.-smoothstep(10.,12.,radius));
        float scleralRed=exp(-.044*abs(orbit.x-29.))*.44;
        float spoke=.5+.5*sin(atan(lid.y,lid.x)*32.+radius*.69+sin(lid.y));
        float limbic=exp(-abs(radius-11.3)*.86);
        float openEye=sclera*(1.-gaze.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.092,.124,.107)*(.65+spoke*.59),iris*openEye*.59);
        diffuseColor.rgb*=1.-limbic*openEye*.62;
        diffuseColor.rgb*=1.-vec3(.07,.36,.32)*scleralRed*openEye;
        diffuseColor.rgb+=vec3(.051,.068,.065)*arcus*openEye;
        float slit=1.-smoothstep(10.-gaze.z*10.,15.-gaze.z*10.,edge);
        vec2 glint=lid-vec2(-3.5,-4.)-normalize(vViewPosition).xy*6.;
        float wet=exp(-.154*dot(glint,glint))+.2*exp(-.6*abs(orbit.y-10.));
        diffuseColor.rgb*=1.-sclera*(.82*pupil+.76*gaze.z*(1.-pupil));
        totalEmissiveRadiance+=irisTint*glare*slit*(vec3(.056,.079,.076)*iris*(1.-pupil)*(.71+.54*spoke)+vec3(.84,.95,1.)*wet+vec3(.022,.014,.01));
        // Tear film on the cornea and a narrow reflection of the overhead
        // tube. Both are view dependent, even with the flashlight off.
        vec2 catchPos=lid-vec2(1.,-4.1)-normalize(vViewPosition).xy*6.;
        float tube=exp(-abs(catchPos.y+.235*catchPos.x)*1.32)*(1.-smoothstep(1.,7.,abs(catchPos.x)));
        totalEmissiveRadiance+=vec3(.22,.28,.31)*tube*openEye*detail;
        totalEmissiveRadiance+=vec3(.062,.041,.034)*waterline*(1.-gaze.z);
      `,
        )
        .replace(
          '#include <specularmap_fragment>',
          `
        #include <specularmap_fragment>
        float sheen=detail*max(tear,browOil*.8);
        specularStrength*=.26+sheen+.53*pore+.66*lip+1.56*sclera+1.32*tear+.36*browOil;
      `,
        )
    condensation(shader, 'vMapUv*vec2(74.,95.)', '(1.-sclera)*(.26+.65*browOil+.48*tear)', '0.29')
  }
  return power
}

// Trace the brow and jaw of the full-resolution skull, bridging the open
// mouth. The porcelain stays rigid and can separate from the moving face.
function castMask(skull) {
  const shell = new T.PlaneGeometry(1, 1, 28, 47)
  const { position, uv } = shell.attributes,
    scan = skull.attributes.position
  for (let i = 0; i < position.count; i++) {
    const source = (50 - Math.floor(i / 29)) * 67 + 19 + (i % 29)
    const x = scan.getX(source),
      y = scan.getY(source),
      z = scan.getZ(source)
    const bridge = 0.026 * bell(x / 0.039, (y + 0.061) / 0.018)
    position.setXYZ(i, x * 1.112, y, z + 0.016 + bridge)
    uv.setXY(i, 0.5 + 3.84 * x, 0.5 + (y - 0.009) * 3.62)
  }
  shell.computeVertexNormals()
  return shell
}
function glaze(map) {
  const mat = new T.MeshPhongMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.0012,
    specular: 0x56534c,
    shininess: 61,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
    // Cut through the dark sockets so the pupils can track the viewer.
    if(diffuseColor.r<.009 && abs(vMapUv.y-.59)<.115)discard;
    `,
    )
  }
  return mat
}

export function infected(
  scene,
  faces,
  tatters,
  salvage,
  masks,
  canvas,
  patients,
  nightshift,
  crew,
  rescue,
  drowned,
) {
  for (const map of [faces, tatters, patients, crew, drowned]) {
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
  // Two lengths of cable follow the inverted figure's ankles under tension.
  const cords = new T.InstancedMesh(
    new T.CylinderGeometry(0.012, 0.014, 1, 8),
    new T.MeshPhongMaterial({ color: 0x403934 }),
    2,
  )
  cords.frustumCulled = false
  scene.add(cords)
  const tether = new T.Object3D(),
    end = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const costumes = [clothes(false), clothes(true)]
  const heads = [...landmarks, ...patientsUV, ...crewUV, ...drownedUV].map((_, slot) => [
    skull(slot % 4, false, slot >> 2),
    skull(slot % 4, true, slot >> 2),
  ])
  const porcelain = castMask(heads[0][0]),
    glazes = masks.map(glaze)
  // These figures occupy the washer, cells and switchboard desk.
  // Pool them like the crowd without adding targets to the wave.
  const trapped = {
    id: 27,
    x: -23.85,
    z: -8.48,
    angle: 0,
    scale: 1.21,
    stride: 0,
    pace: 0,
    moving: 0,
    flash: 0,
    stun: 0,
    attack: 0,
  }
  const figures = [0, 1, 2, 3].map((i) => ({
    id: 24 + i,
    mask: i === 1 ? 2 : i === 3 ? 0 : undefined,
    x: i === 3 ? -24.52 : -26.66,
    z: i === 3 ? 17.12 : 1.88 + i * 3.12,
    angle: i === 3 ? PI : PI / 2,
    scale: i === 3 ? 1.074 : 1.03,
    stride: 0,
    pace: 0,
    moving: 0,
    flash: 0,
    stun: 0,
    attack: 0,
  }))
  const drownedInRooms = [1, 2, 0, 3].map((id, i) => ({
    ...trapped,
    id: 64 + id,
    drowned: true,
    abduction: i,
    scale: i === 1 ? 1.074 : 1.041,
  }))
  const crewInRooms = [2, 0, 1, 3].map((id, i) => ({
    ...trapped,
    id: id + 48,
    platform: true,
    scale: i === 0 ? 1.02 : 1.09,
  }))
  const patientsInRooms = [0, 2, 1].map((n) => ({ ...trapped, id: 32 + n, scale: 1.06, clinic: true }))
  const suit = rescueKit(rescue)
  const pools = Array.from({ length: heads.length * 2 }, () => []),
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
  function model(slot, worker) {
    const id = slot % 4,
      portrait = [faces, patients, crew, drowned][slot >> 2]
    const root = group(scene),
      hips = group(root),
      body = group(hips)
    const costume = costumes[id % 2]
    const fabric = lit(tatters, { bumpMap: tatters, bumpScale: 0.0024, specular: 0x22201c, shininess: 24 })
    const skin = lit(portrait, {
      bumpMap: portrait,
      bumpScale: slot >= 4 ? 0.0022 : 0.0033,
      specular: 0x493732,
      shininess: 43,
    })
    const eyes = eyeLight(skin, id, slot >> 2)
    edgeLight(
      fabric,
      salvage,
      id,
      canvas,
      worker ? rescue[0] : nightshift[id % 2],
      worker ? 1 : slot >= 4 ? 0.94 : 0.071,
      rescue[1],
    )
    const head = mesh(body, heads[slot][0], skin, 0, 0.699, 0.119)
    const mask = mesh(head, porcelain, glazes[0])
    mask.visible = false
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

    const gear = worker ? suit(head, body) : null
    root.traverse((obj) => {
      if (obj.isMesh) obj.castShadow = obj.receiveShadow = true
    })
    return {
      id,
      slot,
      gear,
      pool: slot + (worker ? heads.length : 0),
      root,
      body,
      hips,
      head,
      mask,
      limbs,
      skin,
      fabric,
      eyes,
      chest,
    }
  }

  return (s, eye) => {
    stamps.count = 0
    cords.visible = false
    const all = [...s.mobs, ...s.dead]
    if (s.fright?.age >= 0) {
      all.push(s.fright)
      if (s.fright.chorus)
        for (const extra of s.fright.chorus) if (!extra.hidden && extra.fade < 1) all.push(extra)
    }
    const r = s.roomShock
    if (r?.index >= 12) {
      const which = r.index - 12
      // A curtain snaps open, a body drops through a ceiling grate, or an
      // apparent retreat at the intake lets the second figure close in.
      for (const n of which === 2 ? [2, 3] : [which]) {
        const m = drownedInRooms[n],
          t = r.age - r.hit - (n === 3 ? 0.39 : 0)
        const rise =
          smooth(t, 0, n === 1 ? 0.107 : 0.19) * (1 - smooth(t, n === 2 ? 0.37 : 1.08, n === 2 ? 0.68 : 1.53))
        if (!rise) continue
        const dx = eye.x - r.x,
          dz = eye.z - r.z,
          dist = Math.hypot(dx, dz)
        if (dist < 1.06 || dz < 0.41) continue
        const lunge =
          smooth(t, [0.127, 0.386, 0.085, 0.137][n], [0.451, 0.726, 0.29, 0.449][n]) *
          (1 - smooth(t, 0.91, 1.42))
        const run = min(dist - 1.391, n === 2 ? 0.45 : 3.7) * lunge
        const stagger = (n === 2 ? 0.71 : n === 3 ? -0.58 : 0) * (1 - lunge)
        m.x = r.x + (dx / dist) * run + stagger
        m.z = r.z + (dz / dist) * run
        m.angle = Math.atan2(eye.x - m.x, eye.z - m.z)
        m.surge = lunge
        m.step = t
        m.reveal = rise
        m.attack = 1.65 - 0.52 * lunge
        m.stride = run * 5.35
        m.moving = sin(lunge * PI)
        m.pace = m.moving * 2.83
        all.push(m)
      }
    }
    if (r?.index >= 9 && r.index < 12) {
      const which = r.index - 9
      // The carriage first reveals a passenger retreating into the aisle.
      // The second actor breaks through the steam half a second later.
      for (const n of which === 2 ? [2, 3] : [which]) {
        const f = crewInRooms[n],
          dt = r.age - r.hit - [0.079, 0.214, 0, 0.51][n]
        const appear =
          smooth(dt, -0.047, 0.17) * (1 - smooth(dt, n === 2 ? 0.2 : 0.89, n === 2 ? 0.46 : 1.48))
        if (appear <= 0) continue
        const charge = smooth(dt, 0.034, n === 3 ? 0.407 : 0.3) * (1 - smooth(dt, 0.65, 1.31))
        const dx = eye.x - r.x,
          dz = eye.z - r.z
        const distance = Math.hypot(dx, dz)
        if (distance < 0.96 || (which === 2 && dx <= 0.8)) continue
        const angle = Math.atan2(dx, dz)
        const stride = Math.max(0, Math.min(distance - 1.47, [1.34, 1.46, 0, 3.04][n]))
        const approach = stride * charge
        f.angle = angle
        f.surge = charge
        f.reveal = appear
        f.step = dt
        f.x =
          r.x + sin(angle) * approach - (n === 2 ? 0.85 + 0.89 * charge : n === 3 ? 0.77 * (1 - charge) : 0)
        f.z = r.z + cos(angle) * approach + (n === 2 ? 0.42 : n === 3 ? -0.27 * (1 - charge) : 0)
        f.attack = max(0, 1.36 - dt)
        f.stride = approach * 5.46
        f.moving = n === 3 || n === 0 ? sin(charge * PI) : 0
        f.vault = n === 0
        all.push(f)
      }
    }
    if (r?.index >= 6 && r.index < 9) {
      const i = r.index - 6,
        actor = patientsInRooms[i],
        t = r.age - r.hit
      const rise = smooth(t, -0.061, i === 1 ? 0.21 : 0.152) * (1 - smooth(t, 0.96, 1.63))
      const grab = smooth(t, 0.08, 0.33) * (1 - smooth(t, 0.54, 1.18))
      if (rise > 0) {
        const dx = eye.x - r.x,
          dz = eye.z - r.z,
          dist = Math.hypot(dx, dz)
        // Keep the waist inside the hatch, couch or tank as the shoulders
        // reach forward. Retreat if a room-scale player leans over the edge.
        const advance = Math.max(0, Math.min(dist - 1.08, [0.154, 0.338, 0.61][i]))
        actor.rise = rise
        actor.grab = grab
        actor.angle = Math.atan2(dx, dz)
        actor.x = r.x + sin(actor.angle) * advance * grab
        actor.z = r.z + cos(actor.angle) * advance * grab
        actor.lift = [0.258, 0, 0.082][i] * rise
        actor.attack = max(0, 1.09 - t)
        all.push(actor)
      }
    }
    if (r?.index === 3) {
      const push = smooth(r.age, 0.64, 0.94) * (1 - smooth(r.age, 1.78, 2.65))
      if (push > 0) {
        trapped.z = -10.74 + 2.36 * push
        trapped.attack = max(0, 1.09 - r.age + 0.96)
        all.push(trapped)
      }
    }
    if (r && (r.index === 4 || r.index === 5)) {
      for (const [i, f] of figures.entries()) {
        if ((i === 3) !== (r.index === 5)) continue
        const elapsed = r.age - r.hit - (i === 3 ? 0 : 0.113 * abs(1 - i))
        const bolt = smooth(elapsed, -0.19, 0.07) * (1 - smooth(elapsed, 0.68, 1.68))
        f.crouch = 1 - bolt
        f.attack = elapsed < -0.56 ? 0 : max(0, 1.09 - elapsed)
        if (i !== 3) f.x = -26.95 + 0.216 * bolt
        all.push(f)
      }
    }
    for (const [m, rig] of active)
      if (!all.includes(m)) {
        active.delete(m)
        rig.root.visible = false
        rig.mask.visible = false
        rig.head.add(rig.mask)
        pools[rig.pool].push(rig)
      }
    for (const m of all) {
      if (!active.has(m)) {
        const id = m.drowned
          ? m.id % 4
          : m.responder
            ? m.kind === 10
              ? 0
              : Math.floor(m.id / 4) % 2
                ? 3
                : 0
            : m.breed
              ? m.breed === 'Skitter'
                ? 2
                : 0
              : m.boss
                ? 3
                : [0, 2, 1, 3][m.id % 4]
        const worker =
          m.platform ||
          (!m.clinic && !m.extra && (m.kind === 8 || m.kind === 9 || m.id % 3 === 1 || m.id % 12 === 0))
        const slot =
          id +
          (m.drowned
            ? 12
            : m.responder || worker
              ? 8
              : m.clinic || m.kind >= 6 || Math.floor(m.id / 4) % 2 === 0
                ? 4
                : 0)
        const actor = pools[slot + (m.responder ? heads.length : 0)].pop() || model(slot, m.responder)
        for (const leg of actor.limbs) {
          leg.plant = null
          leg.thigh.visible = true
        }
        actor.time = s.time
        active.set(m, actor)
      }
      const rig = active.get(m)
      const { root, hips, body, head, limbs, skin, fabric, eyes, id } = rig
      if (m.boss && cap.parent !== head) {
        head.add(cap)
        body.add(regalia)
      }
      if (cap.parent === head) cap.visible = regalia.visible = !!m.boss
      root.visible = true
      const nightmare = m === s.fright || m.extra
      const inverted = nightmare && m.kind === 6
      const vigil = nightmare && m.kind === 7 && (m.extra || m.phase !== 'rush')
      const vanish = m.fade || 0
      root.position.set(
        m.x,
        nightmare
          ? m.lift +
              (m.kind === 7 || m.extra ? 0 : Math.min(0.31, Math.max(-0.48, eye.y - 1.49)) * 0.92) -
              vanish ** 2 * 1.87
          : 0,
        m.z,
      )
      root.rotation.set(0, m.angle, inverted ? PI + 0.085 * sin(m.age * 7) * m.side : 0, 'YXZ')
      root.scale.set(m.scale * (1 - 0.73 * vanish), m.scale, m.scale)
      const range = Math.hypot(eye.x - m.x, eye.z - m.z)
      head.geometry = heads[rig.slot][range > 4.2 * m.scale ? 1 : 0]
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
      const stumble = (m.balance?.knee || 0) * walk
      const spill = (m.balance?.chest || 0) * walk
      const neckDrop = (m.balance?.neck || 0) * walk
      const brace = (m.balance?.brace || 0) * walk
      const shudder = sin(17 * time + seed) * stumble
      const breath = sin(time * ((m.fast ? 5.8 : 3.3) + 0.26 * cos(seed)) + m.id * 3)
      const twitch = Math.pow(max(0, cos(time * 3.8 + m.id * 7)), 18)
      const fall = smooth(m.down || 0, 0, m.heavy ? 0.69 : 0.57)
      rig.gear?.(m, time, fall, range)
      const hit = m.reaction
      const offset = hit ? hit.chest * hit.direction : 0
      const shock = hit ? hit.neck * hit.direction : 0
      const rotation = hit ? hit.twist * hit.chest : 0
      const drop = hit?.sink || 0
      const plant = m.pivot
      const advance = plant?.look || 0
      const sweepBody = plant?.shoulder || 0
      const dragHip = plant?.waist || 0
      const impact = (m.flash || 0) / (hit?.age >= 0 ? 0.29 : 0.12)
      const jolt = impact * impact * (m.heavy ? 0.5 : 1)
      // The head trails the shoulder on impact, then tips forward as the
      // knees buckle. The arms lose tension at slightly different times.
      const buckle = sin(PI * fall)
      const settle = sin(PI * smooth(m.down || 0, m.heavy ? 0.67 : 0.56, m.heavy ? 0.88 : 0.77))
      // 570 ms from the snarl to impact. Wind back, then snap forward and recover.
      const elapsed = 1.65 - m.attack
      const wind = smooth(elapsed, 0, 0.33) * (1 - smooth(elapsed, 0.33, 0.52))
      const strike = smooth(elapsed, 0.32, 0.57) * (1 - smooth(elapsed, 0.57, 1.04)) * (1 - fall)
      const reach = smooth(range, 1.06, 1.8)
      const slump = m.stun ? 0.46 : 0
      const fold = smooth(m.down || 0, 0.04, 0.34) * (1 - smooth(m.down || 0, 0.34, 0.74))
      const sideFall = m.collapse ?? (m.id % 3 === 0 ? 0.63 * favor : 0)
      const balance = m.balance
      const weightDrop = balance?.drop || 0,
        pivot = balance?.twist || 0,
        bank = balance?.bank || 0
      const height =
        supportHeight(m, walk, run) -
        0.146 * drop -
        0.041 * (plant?.plant || 0) +
        weightDrop -
        0.006 * sway ** 2 -
        0.032 * load -
        0.025 * run -
        0.062 * strike -
        0.136 * stumble -
        0.014 * slump
      const shift = -0.041 * wave - 0.018 * load * favor + 0.077 * bank + 0.048 * stumble * favor
      hips.position.set(
        shift - (hit?.side || 0) * drop * 0.059 + sideFall * fall * 0.31,
        height - (height - 0.152) * fall - 0.071 * buckle + 0.024 * settle - max(0, (m.down || 0) - 1) * 0.56,
        -0.063 * offset - 0.073 * wind + 0.086 * strike + 0.038 * stumble,
      )
      hips.rotation.set(
        -fall * 1.51 + 0.28 * fold,
        (-0.18 * dragHip + 0.063 * rotation) * (1 - fall),
        sideFall * fall,
      )
      const lean =
        0.138 -
        0.29 * offset +
        0.29 * drop -
        0.078 * (plant?.plant || 0) +
        (balance?.tilt || 0) +
        0.52 * spill +
        0.045 * id +
        0.095 * run +
        0.042 * breath +
        0.078 * load +
        0.128 * stumble +
        slump +
        0.255 * strike -
        0.21 * wind -
        0.225 * jolt
      const sag = (0.035 + 0.024 * (m.id % 4)) * favor * (1 - run * 0.45)
      const lag = sin(m.stride - 0.56) * walk
      const twist =
        0.31 * sweepBody +
        0.37 * rotation -
        pivot +
        0.24 * spill * favor +
        0.236 * jolt * favor -
        0.18 * sway +
        0.128 * turn +
        favor * 0.36 * (strike - wind)
      body.rotation.set(
        lean * (1 - fall) - fold * 0.28,
        twist,
        (sag -
          bank -
          0.24 * spill * favor -
          0.177 * rotation +
          0.071 * lag +
          0.108 * load * favor +
          0.025 * breath +
          0.115 * shudder -
          0.12 * turn) *
          (1 - fall),
      )
      rig.chest.morphTargetInfluences[0] = T.MathUtils.clamp(
        0.53 * lag - 0.87 * turn + 0.68 * spill * favor + 0.74 * strike * favor,
        -1,
        1,
      )
      rig.chest.morphTargetInfluences[1] = min(
        1,
        0.29 * load + 0.24 * run + 0.62 * stumble + 0.44 * strike + 0.19 * abs(sway),
      )
      rig.chest.scale.set(1 + 0.012 * breath, 1 + 0.008 * breath, 1 + 0.022 * breath)
      const look = Math.atan2(1.55 * m.scale - eye.y, max(0.68, range))
      const bearing = Math.atan2(eye.x - m.x, eye.z - m.z) - m.angle
      const track = T.MathUtils.clamp(Math.atan2(sin(bearing), cos(bearing)), -0.96, 0.96) * (1 - fall)
      const neckLag = sin(m.stride - 0.68) * walk
      head.rotation.set(
        -lean * 0.9 -
          0.43 * shock +
          0.18 * offset +
          0.44 * neckDrop -
          0.09 * spill +
          0.91 * (balance?.head || 0) +
          0.041 * breath -
          0.112 * twitch +
          0.105 * strike +
          0.56 * slump +
          max(-0.39, min(0.53, look)) +
          0.138 * shudder +
          0.25 * fold +
          0.16 * jolt +
          0.23 * buckle -
          0.18 * settle,
        -0.8 * twist +
          0.49 * track +
          0.31 * advance +
          0.18 * dragHip -
          0.23 * rotation +
          0.28 * turn +
          0.31 * pivot +
          0.051 * breath +
          0.057 * neckLag +
          0.095 * twitch * favor,
        [0.073, -0.162, -0.074, 0.18][id] +
          0.04 * breath +
          0.126 * twitch -
          0.23 * wind -
          0.09 * neckLag +
          fold * 0.43 * favor,
      )
      head.position.set(
        -0.009 * turn + 0.012 * lag - 0.023 * neckDrop * favor,
        0.683 + 0.004 * breath - 0.021 * stumble,
        0.119 + 0.018 * wind + 0.032 * strike,
      )
      head.morphTargetInfluences[0] = min(
        1,
        0.099 + 0.34 * neckDrop + 0.093 * breath + 0.18 * twitch + 0.67 * wind + 0.9 * strike + 0.5 * fall,
      )
      head.morphTargetInfluences[2] = 0.38 * neckLag + 0.37 * turn - 0.46 * strike + 0.25 * shudder
      const snap = sin(4.7 * time + seed)
      const squint = max(0, sin(1.82 * time + seed)) ** 132
      const dart = sin(seed + time * 15) * max(0, snap) ** 6
      eyes.gaze.set(
        13 * (track - head.rotation.y - twist) + dart * 4,
        T.MathUtils.clamp(11 * (look - head.rotation.x - lean) + 2 * dart, -6, 6),
        max(0.91 * squint * (1 - strike), slump, fall, min(1, abs(shock) * 0.86)),
      )
      head.morphTargetInfluences[3] = eyes.gaze.z
      head.morphTargetInfluences[4] = (0.13 + 0.54 * twitch + 0.28 * wind + 0.11 * breath) * (1 - fall)
      const witness = nightmare && m.kind === 5
      const waiting = witness && m.phase !== 'rush'
      if (nightmare && m.kind >= 10) {
        const wake = m.reveal,
          bolt = m.unfold,
          wait = 1 - bolt
        const prone = m.kind === 11
        const floor = prone ? 1 - m.pivotUp : 0
        const up = 1 - floor
        const spring = sin(PI * m.pivotUp)
        // A collapsed passenger lies face down with feet behind the waist.
        // First the chin comes up, then the pelvis follows the push-off.
        hips.position.y = (0.139 + 0.024 * wake) * floor + hips.position.y * up - 0.093 * spring
        hips.rotation.set(1.49 * floor, 0, 0.146 * floor * m.side)
        body.rotation.set(
          0.08 + 0.25 * bolt + 0.27 * spring + 0.04 * breath,
          0.22 * m.side * wait * (1 - wake),
          0.16 * m.side * floor,
        )
        head.rotation.set(
          prone ? -0.32 - wake * 0.97 * floor - 0.26 * spring : 0.19 - 0.4 * wake - 0.24 * bolt,
          0.23 * wait * sin(m.age * 5),
          m.side * (0.14 + 0.54 * wake * wait) + 0.055 * sin(time * 14),
        )
        head.morphTargetInfluences[0] = 0.058 + 0.19 * wake + 0.67 * bolt + 0.053 * sin(17 * time)
        eyes.gaze.set(2.2 * sin(18 * time), 0, (1 - wake) * (prone ? 1 : 0.19))
        head.morphTargetInfluences[3] = eyes.gaze.z
        head.scale.y = 1
      } else if (nightmare && m.kind >= 8) {
        head.scale.y = 1
        const twin = m.kind === 9
        if (m.extra) {
          // The lure looks back, then drops at the knees.
          hips.position.y -= 0.54 * m.fold
          body.rotation.set(0.16 + 0.93 * m.fold, -0.85 * m.side * m.turn, 0.32 * m.fold * m.side)
          head.rotation.set(
            0.43 - 0.58 * m.turn + 0.37 * m.fold,
            -1.24 * m.side * m.turn,
            -m.side * (0.21 + 0.34 * m.turn),
          )
          head.morphTargetInfluences[0] = 0.02 + 0.74 * m.turn
        } else {
          const held = 1 - m.unfold,
            swipe = sin(m.age * 12) * 0.043
          const dip = twin ? 0.43 : 0.21
          hips.position.y -= dip * held
          body.rotation.set(
            (twin ? 0.83 : 0.31) * held + 0.31 * strike + 0.034 * breath,
            0.24 * m.side * (1 - held) * sway,
            -m.side * (0.15 * held + 0.12 * strike),
          )
          head.rotation.set(
            (twin ? -0.72 : 0.21) * held - 0.29 * strike - 0.09 * m.unfold,
            swipe,
            m.side * (0.38 * m.reveal - 0.59 * m.unfold),
          )
          head.morphTargetInfluences[0] = 0.048 + 0.91 * m.unfold + 0.036 * sin(m.age * 32)
          head.morphTargetInfluences[3] = held * (1 - m.reveal)
          eyes.gaze.set(-3.2 * m.side * held, 0, held * (1 - m.reveal))
        }
      } else if (inverted) {
        // The hips lead the fall, then the spine uncoils toward the viewer.
        hips.position.set(0, 0.876, 0)
        body.rotation.set(0.14 + 0.19 * m.pull, 0.11 * m.side * sin(m.age * 9), 0.046 * breath)
        head.rotation.set(-0.04 - 0.27 * m.reveal, 0.16 * sin(m.age * 5), m.side * (0.78 - 0.91 * m.reveal))
        head.scale.y = 1
        head.morphTargetInfluences[0] = 0.04 + 0.89 * m.pull
        eyes.gaze.set(0, 0, 1 - m.reveal)
      } else if (vigil) {
        const turn = m.reveal
        const stoop = m.extra ? (m.side === 1 ? 0.42 : 0.18) : 0
        hips.position.y -= stoop * 0.34
        body.rotation.set(
          0.38 - 0.34 * turn + stoop,
          0.19 * stoop * m.side,
          m.side * (0.24 - 0.2 * turn) + stoop * 0.39 * m.side,
        )
        head.rotation.set(
          0.64 - 0.72 * turn - stoop * 0.88,
          -0.53 * m.side * (1 - turn),
          m.side * (0.36 - (0.71 + stoop) * turn),
        )
        head.scale.y = 1
        head.morphTargetInfluences[0] = 0.01
        eyes.gaze.set(0, 0, 1 - turn)
      } else if (waiting) {
        const glance = smooth(m.reveal, 0, 0.27),
          turn = smooth(m.reveal, 0.34, 0.9)
        const lookBack = glance * (1 - turn)
        body.rotation.set(
          0.29 - 0.27 * glance + 0.13 * turn,
          -0.69 * lookBack * m.side,
          0.16 * m.side * (1 - turn),
        )
        head.rotation.set(
          0.54 - 0.78 * glance + 0.13 * turn,
          -1.24 * lookBack * m.side,
          m.side * (0.31 - 0.61 * glance),
        )
        head.morphTargetInfluences[0] = 0.032 + 0.24 * turn
        head.scale.y = 1
        eyes.gaze.set(-5 * m.side * lookBack, 0, 1 - glance)
      } else if (nightmare) {
        head.rotation.z += 0.26 * sin(7 * m.age) + 0.05 * sin(m.age * 72)
        head.morphTargetInfluences[0] = witness ? Math.min(1, 0.33 + strike * 1.3) : Math.min(1, m.age * 6)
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
      if (!inverted && !m.clinic && (!m.hunt || m.hunt.phase === 'recover')) shade(m, 0, -0.18, 1.35, 2.44)
      const breadth = m.heavy ? 1.24 : id === 1 ? 0.85 : id === 3 ? 0.93 : 1
      body.scale.x = breadth
      head.scale.x = (m.heavy ? 1.025 : 0.882) / breadth
      head.scale.y *= 0.921
      head.scale.z = 0.925
      head.morphTargetInfluences[1] = min(
        1,
        0.13 + 0.21 * twitch + 0.22 * (1 - reach) + 0.64 * wind + 0.68 * strike + (m.hunt?.coil ?? 0) * 0.62,
      )

      if (m.abduction != null) {
        const t = m.step,
          q = m.surge,
          k = m.reveal,
          drop = m.abduction === 1
        const impact = drop ? sin(PI * smooth(t, 0.347, 0.659)) : 0
        const fall = drop ? 2.91 * (1 - smooth(t, 0, 0.415)) : 0
        root.position.y = fall - (1 - k) * (drop && t < 0.4 ? 0 : 1.91)
        hips.position.y = 0.94 - 0.41 * impact - 0.026 * q
        body.rotation.set(
          0.15 + 0.41 * q + 0.63 * impact,
          0.27 * sin(12 * t) * q,
          0.21 * (1 - q) + 0.047 * sin(27 * t),
        )
        head.rotation.set(
          -body.rotation.x + 0.21 * (1 - q),
          0.28 * cos(t * 10) * (1 - q),
          0.56 * (1 - q) + 0.079 * sin(21 * t),
        )
        if (drop) {
          // Keep one knee below the hip as the landing turns into a low tackle.
          hips.position.y -= 0.19 * q
          body.rotation.x += 0.19 * q
          body.rotation.z -= 0.24 * q
          head.rotation.x -= 0.34 * q
          head.rotation.z += 0.16 * q
        } else if (m.abduction === 2) {
          head.rotation.z -= 0.76 * q
          body.rotation.y += 0.46 * q
        } else if (m.abduction === 3) {
          // The second face snaps upright midway through the gate rush.
          head.rotation.z -= 0.96 * smooth(t, 0.027, 0.219) * (1 - smooth(t, 0.326, 0.53))
          body.rotation.z += 0.12 * q
          body.rotation.y += 0.14 * q
          head.rotation.y -= 0.09 * q
        }
        head.morphTargetInfluences[0] = 0.034 + 0.91 * q + 0.038 * sin(21 * t)
        head.morphTargetInfluences[1] = 0.96 * q
        eyes.gaze.set(1.7 * sin(t * 21), 1.12 * cos(t * 10), 1 - k)
      } else if (m.platform) {
        const q = m.surge,
          k = m.reveal
        const retreat = m === crewInRooms[2]
        if (m.vault) {
          // Start behind the tray, fold the legs underneath the pelvis,
          // then land in a bent-knee crouch on the near side.
          const high = sin(q * PI)
          hips.position.y = 0.87 + 0.24 * k + 0.41 * high - 0.17 * q
          hips.rotation.x = -0.28 * high
        } else hips.position.y -= 0.41 * (1 - k)
        root.position.y -= (m.vault ? 0.93 : 1.23) * (1 - k)
        body.rotation.set(
          (1 - k) * 0.9 + (retreat ? 0.29 : m.vault ? 0.49 * q : 0.43 * q) + 0.047 * sin(9 * time),
          0.092 * sin(time * 6),
          0.052 * cos(time * 11),
        )
        head.rotation.set(
          -body.rotation.x - 0.04 + 0.072 * sin(time * 12),
          0.18 * sin(m.step * 8),
          retreat ? -0.68 : 0.65 * (1 - q) + 0.067 * sin(time * 21),
        )
        head.morphTargetInfluences[0] = retreat ? 0.11 : 0.37 + 0.54 * q + 0.06 * sin(time * 22)
        head.morphTargetInfluences[1] = 0.96
        eyes.gaze.set(1.7 * sin(time * 19), 0, 1 - k)
      }
      if (m.clinic) {
        const k = m.rise,
          q = m.grab,
          table = m === patientsInRooms[1]
        // Pivot the seated patient from the sheet. The other two surge
        // from behind the counter or through the bath surface.
        const dive = m === patientsInRooms[0]
        const stretch = Math.min(1, Math.max(0, (range - 0.58) / 0.8))
        const lean = (dive ? 0.96 : table ? 0.71 : 0.61) * stretch
        hips.position.set(0.036 * sin(time * 14), table ? 0.83 + 0.183 * k : 0.038 + k * (0.91 + m.lift), 0)
        body.rotation.set(
          (table ? -1.53 * (1 - k) : 0) + lean * q + 0.094 * sin(time * 9),
          0.14 * sin(time * 8),
          0.087 * sin(time * 11),
        )
        head.rotation.set(
          -lean * q - 0.088 + 0.05 * breath,
          0.12 * sin(time * 11),
          (0.59 - 0.49 * q) * cos(time * 6),
        )
        head.morphTargetInfluences[0] = 0.48 + 0.42 * q + 0.087 * sin(time * 21)
        head.morphTargetInfluences[1] = 0.95
        if (table) head.rotation.x += 0.4 * (1 - k)
      }
      if (m === trapped) {
        hips.position.set(0.03 * sin(time * 6), 0.828, 0)
        body.rotation.set(0.862 + 0.046 * breath, 0, 0.09 * sin(time * 8))
        head.rotation.set(-0.9 + 0.06 * breath, 0.21 * sin(time * 6), 0.49 + 0.12 * sin(13 * time))
        head.morphTargetInfluences[0] = 0.8 + 0.19 * sin(16 * time)
      }
      if (m.crouch != null) {
        hips.position.y -= 0.47 * m.crouch
        body.rotation.x += 0.63 * m.crouch
        head.rotation.x += 0.59 * m.crouch
        head.rotation.z += 0.47 * favor * (1 - m.crouch)
      }
      const mask = rig.mask
      const gap = m.unmasked == null ? 0 : max(0, time - m.unmasked)
      mask.visible = m.mask != null && gap < 0.596
      if (m.mask != null) {
        const tilt = smooth(m.listen || 0, 0.02, 0.55) * (1 - smooth(gap, 0, 0.15)) * (1 - fall)
        head.rotation.z += favor * 0.7 * tilt
        head.rotation.y += 0.09 * tilt * sin(time * 27)
        if (m.unmasked != null) {
          const scream = smooth(gap, 0, 0.17) * (1 - smooth(gap, 0.54, 1.31)) * (1 - fall)
          head.rotation.x -= 0.39 * scream
          head.morphTargetInfluences[0] = max(head.morphTargetInfluences[0], scream)
        }
        if (mask.visible) {
          mask.material = glazes[m.mask]
          if (m.unmasked == null) {
            mask.position.setScalar(0)
            mask.quaternion.identity()
            mask.scale.setScalar(1)
          } else {
            // Detach in world space so the falling shell cannot follow a turn.
            if (mask.parent === head) {
              scene.attach(mask)
              rig.release = mask.position.clone()
              rig.releaseAngle = m.angle
            }
            mask.position.copy(rig.release)
            mask.position.y += 0.14 * gap - 4.9 * gap * gap
            mask.position.x += sin(rig.releaseAngle) * gap * 1.84
            mask.position.z += cos(rig.releaseAngle) * gap * 1.84
            mask.rotation.set(-gap * 7, rig.releaseAngle, gap * favor * 3, 'YXZ')
          }
        }
      }
      for (const leg of limbs) leg.elbow.morphTargetInfluences[2] = 0
      if (m.hunt) crawlPose(rig, m, time, eye)
      else
        for (const leg of limbs) {
          const { arm, elbow, thigh, shin, boot, a } = leg
          // The washer only exposes a torso. A pooled leg must be restored
          // when the same mesh is next occupied by a walker.
          thigh.visible = !m.clinic && m !== trapped
          const drag = a === favor ? limp : 0
          plantFoot(leg, m, walk, run, drag, hips.position, fall, fold)
          thigh.rotation.set(leg.thighPitch, 0, leg.tilt, 'ZXY')
          shin.rotation.set(leg.knee, 0, 0)
          // Undo both joint rotations about the ankle, not the shin origin.
          inverse.multiplyQuaternions(thigh.quaternion, shin.quaternion).invert()
          boot.rotation.set(leg.roll, leg.yaw, 0, 'YXZ')
          boot.quaternion.premultiply(inverse)
          boot.position.set(0, 0.374, 0).applyQuaternion(boot.quaternion)
          boot.position.y -= 0.374
          if (!inverted && !m.clinic && m !== trapped && fall < 0.6)
            shade(m, leg.soleX, leg.soleZ + 0.04, 0.46 + leg.lift, 0.73 + leg.lift)
          const lead = a === (m.swing % 2 === 0 ? -favor : favor)
          const flinch = hit ? hit.arm * (0.51 + 0.43 * a * hit.side) : 0
          const reachWeight = 1 - reach
          const loose = lead ? 0.4 + 0.13 * id : 0.17 + 0.04 * id
          const raise = loose + reachWeight * (lead ? 0.73 : 0.46)
          const drive =
            -a * (0.35 + 0.081 * (id % 3) + 0.24 * run) * cos(m.stride - (lead ? 0.22 : 0.58)) * walk
          const claw = lead ? strike : smooth(elapsed, 0.48, 0.73) * (1 - smooth(elapsed, 0.74, 1.19))
          const sweep = (1 - fall) * (m.stun ? 0 : claw * (lead ? 0.94 : 0.8))
          const hanging = !lead && (id === 1 || id === 2)
          const slack = hanging ? reach * 0.48 : 0
          const lurch = stumble * (lead ? 0.51 : -0.15)
          arm.position.set(
            a * (0.197 - 0.023 * sweep),
            0.477 +
              0.022 * a * lag +
              0.034 * wind +
              0.012 * twitch -
              0.046 * slack +
              0.011 * breath -
              0.013 * load * a * favor,
            0.064 * sweep - 0.041 * sway * a + 0.044 * a * pivot,
          )
          arm.rotation.set(
            -0.58 * flinch -
              raise -
              brace * (lead ? 0.84 : 1.65) +
              (balance?.arm || 0) * (lead ? 1 : 1.43) +
              slack +
              drive +
              0.083 * breath +
              0.95 * slump -
              lurch -
              wind * (lead ? 0.93 : -0.16) -
              strike * (lead ? 0.54 : 1.04) +
              fall * 0.71 -
              0.34 * buckle * (lead ? 1 : 0.45) +
              0.32 * jolt * a,
            -a * (0.47 * flinch + 0.13 + 0.09 * sway + 0.16 * strike + 0.115 * shudder),
            a *
              (0.54 * flinch +
                brace * (lead ? 0.61 : 0.22) +
                0.145 +
                0.09 * breath +
                0.36 * wind +
                (lead ? 0.76 : 0.37) * fall +
                0.085 * load +
                0.28 * jolt) +
              0.164 * turn,
          )
          elbow.rotation.set(
            -0.43 -
              0.31 * brace -
              0.41 * (balance?.arm || 0) -
              0.31 * run +
              0.19 * drive +
              0.43 * slack -
              0.135 * breath -
              0.18 * twitch -
              0.36 * wind +
              0.34 * strike -
              0.18 * fold,
            a * (0.21 * breath + 0.29 * wind + 0.09 * shudder),
            -a * (0.124 + 0.21 * wind),
          )
          if (waiting) {
            arm.rotation.set(
              -0.064 + 0.031 * breath - 0.37 * m.reveal,
              a * 0.09,
              a * (0.13 + 0.18 * m.reveal),
            )
            elbow.rotation.set(-0.172 - 0.056 * breath - 0.4 * m.reveal, a * 0.18, 0.055 * lag)
          }
          if (nightmare && m.kind >= 10) {
            const open = m.unfold
            const prone = m.kind === 11
            const rest = prone ? 1 - m.pivotUp : 0
            const raised = a === m.side
            const warn = (1 - open) * (1 - m.reveal * 0.49)
            // One palm signals for help, or both elbows thrust off the floor.
            if (prone) {
              thigh.rotation.x *= 1 - rest
              thigh.rotation.z += a * rest * 0.16
              shin.rotation.x = 0.051 * rest + (1 - rest) * shin.rotation.x
              boot.rotation.x *= 1 - rest
              boot.position.set(0, 0.374, 0).applyQuaternion(boot.quaternion)
              boot.position.y -= 0.374
            }
            const extension = prone ? 0.46 + 0.51 * rest : raised ? 0.42 + 1.79 * warn : 0.16
            arm.rotation.set(
              -extension * (1 - open) - open * (1.66 + 0.19 * a) - 0.23 * rest,
              0.17 * a,
              a * (0.28 + 0.86 * rest + 0.24 * warn),
            )
            elbow.rotation.set(-0.16 - 0.72 * (1 - open) - 0.24 * rest, 0.25 * a, -0.22 * a)
            snatch(arm, elbow, a, m, body, hips, eye, open * (0.34 + 0.55 * strike), raised)
          } else if (nightmare && m.kind >= 8) {
            if (m.extra) {
              arm.rotation.set(-0.17 - 1.2 * m.fold + 0.15 * a, 0, a * (0.08 + 0.72 * m.fold))
              elbow.rotation.set(-0.26 - 0.35 * m.turn, 0, -0.12 * a)
            } else {
              // Solve each palm relative to the face, stagger the release
              // and then reach toward the two sides of the viewer.
              const open = smooth(m.unfold + (lead ? 0.092 : -0.056), 0, 0.93)
              if (m.kind === 8) {
                const spread = 0.047 + 0.37 * open + 0.035 * m.reveal
                reachSurface(
                  arm,
                  elbow,
                  0.316,
                  0.36,
                  a * spread,
                  0.612 - 0.24 * open + 0.011 * sin(18 * m.age + a),
                  0.462 + 0.228 * open,
                  a,
                  true,
                  body,
                )
              } else {
                arm.rotation.set(-0.73 - 0.86 * open - 0.41 * a * m.side, 0.37 * a, a * (0.47 + 0.39 * open))
                elbow.rotation.set(-0.48 - 0.15 * open, 0, -0.23 * a)
              }
              snatch(arm, elbow, a, m, body, hips, eye, open * (0.17 + (lead ? 0.83 : 0.57) * strike), lead)
            }
          } else if (inverted) {
            const catchUp = smooth(m.age, a === m.side ? 0.45 : 0.58, 0.91)
            arm.rotation.set(
              -2.94 + catchUp * (a === m.side ? 1.31 : 0.69) + 0.115 * sin(m.age * 11 + a),
              -0.07 * a,
              a * (0.17 + 0.13 * breath),
            )
            elbow.rotation.set(-0.17 - 0.33 * catchUp, -a * 0.07, -0.14 * a)
            thigh.rotation.set(-0.28 + 0.16 * sin(m.age * 7 + a), 0, a * 0.093)
            shin.rotation.set(0.38, 0, 0)
            boot.rotation.set(0.09, 0, 0)
            boot.position.set(0, 0, 0)
          } else if (vigil) {
            arm.rotation.set(
              -0.09 - 0.22 * m.reveal - (m.extra && a === m.side ? 0.89 : 0) * m.reveal,
              0,
              a * (0.07 + 0.12 * m.reveal),
            )
            elbow.rotation.set(-0.21 - 0.08 * m.reveal, 0, 0)
          } else if (m.abduction != null) {
            const q = m.surge,
              hang = m.abduction === 1 ? 1 - smooth(m.step, 0.24, 0.485) : 0
            const grip = smooth(q, a < 0 ? 0.05 : 0.18, 0.89)
            const drag = 0.28 * sin(m.step * 9 + a)
            arm.rotation.set(
              -0.43 - body.rotation.x - 1.23 * grip - 1.84 * hang + drag,
              0.21 * a,
              a * (0.61 - 0.31 * grip),
            )
            elbow.rotation.set(
              -0.8 + 0.71 * grip - 0.31 * hang + 0.07 * cos(17 * m.step),
              -0.13 * a,
              a * -0.13,
            )
            if (m.abduction === 1) {
              const h = sin(PI * smooth(m.step, 0.17, 0.64))
              thigh.rotation.x -= (0.81 + 0.43 * a) * h
              shin.rotation.x += 1.23 * h
              thigh.rotation.x -= (0.63 - 0.26 * a) * q
              shin.rotation.x += 1.08 * q
              if (a === 1) {
                arm.rotation.x += 1.24 * q
                elbow.rotation.x -= 0.39 * q
              } else arm.rotation.z += 0.18 * q
            } else if (m.abduction === 3) {
              // One hand stays on the shutter as the other sweeps across.
              if (a < 0) {
                arm.rotation.x += 0.53 * q
                arm.rotation.z -= 0.27 * q
                elbow.rotation.x -= 0.27 * q
              } else {
                arm.rotation.z += 0.038 * q
                elbow.rotation.x += 0.18 * q
              }
            }
          } else if (m.platform) {
            const q = m.surge,
              brace = m === crewInRooms[2]
            if (m.vault) {
              const spring = sin(PI * q)
              thigh.rotation.x -= (0.86 + 0.24 * a) * spring
              shin.rotation.x += 1.36 * spring
            }
            const reach = brace ? 0.1 : q * smooth(m.step, a === 1 ? 0.034 : 0.115, 0.32)
            arm.rotation.set(
              -0.83 - body.rotation.x - reach * (a < 0 ? 0.81 : 1.06) + 0.083 * sin(time * 13 + a),
              0.096 * a,
              a * (0.39 - 0.07 * reach),
            )
            elbow.rotation.set(-0.69 + 0.56 * reach + 0.14 * cos(time * 17 + a), 0.12 * a, -0.11 * a)
          } else if (m.clinic) {
            const armLift =
              m === patientsInRooms[2] && a === -1 ? 0.84 : m === patientsInRooms[1] && a === 1 ? 0.59 : 0.21
            arm.rotation.set(
              -1.16 - body.rotation.x - armLift * m.grab - 0.13 * a + 0.16 * sin(time * 11 + a),
              0.16 * a,
              a * (0.37 - 0.21 * m.grab),
            )
            elbow.rotation.set(-0.74 + 0.57 * m.grab + 0.14 * sin(time * 13), 0, -a * 0.24)
          } else if (m === trapped) {
            arm.rotation.set(-2.23 + 0.19 * sin(time * 9 + a), a * 0.18, a * 0.26)
            elbow.rotation.set(-0.39 + 0.21 * sin(time * 7), 0, -a * 0.13)
          } else snatch(arm, elbow, a, m, body, hips, eye, sweep, lead)
          // Outside fingers lead into a grasp, then the index finger catches
          // up as the hand pulls back, with a softer movement while walking.
          elbow.morphTargetInfluences[3] =
            (1 - fall) * (0.19 * sin(time * 6.1 + seed + a) + 0.69 * sweep * sin((elapsed - 0.33) * 9.5))
          elbow.morphTargetInfluences[2] =
            (1 - fall) * (0.45 * sin(time * 4.8 + seed + a) + 0.29 * cos(time * 8 + a))
          elbow.morphTargetInfluences[1] = 0.52 + 0.28 * sin(time * 3.95 + seed + 2 * a) + 0.2 * sweep
          elbow.morphTargetInfluences[0] = T.MathUtils.clamp(
            0.44 +
              0.31 * sin(time * 2.4 + seed + a) +
              0.35 * wind -
              0.74 * claw +
              0.43 * smooth(elapsed, 0.65, 0.93) * (1 - smooth(elapsed, 0.93, 1.19)) +
              0.23 * twitch,
            0,
            1,
          )
        }
      if (inverted) {
        cords.visible = true
        for (const [i, leg] of limbs.entries()) {
          leg.shin.localToWorld(tether.position.set(0, -0.31, 0))
          end.set(m.fromX + 0.23 * leg.a, 7.69, m.fromZ).sub(tether.position)
          tether.position.addScaledVector(end, 0.5)
          tether.scale.y = end.length()
          tether.quaternion.setFromUnitVectors(up, end.normalize())
          tether.updateMatrix()
          cords.setMatrixAt(i, tether.matrix)
        }
        cords.instanceMatrix.needsUpdate = true
      }
      fabric.color.setHex(
        m.boss ? 0xb8553f : m.heavy ? 0xdaa776 : m.fast ? 0xc99a84 : id === 3 ? 0xb9ada2 : 0xffffff,
      )
      const ceiling = m.breed === 'Skitter'
      skin.color.setHex(ceiling ? 0xc8eadc : m.breed ? 0xf1c3ab : rig.slot >= 4 ? 0xe1edf1 : 0xffffff)
      if (m.drowned) fabric.color.setHex([0x99b3b5, 0x91aeb8, 0xbb956a, 0x9c9983][id])
      if (m.clinic) fabric.color.setHex(0xadd9cd)
      if (m.breed) fabric.color.setHex(ceiling ? 0xacbfbb : 0xce8861)
      for (const mat of [skin, fabric]) {
        mat.emissive.setRGB(m.flash * 0.42, m.flash * 0.141, m.flash * 0.059)
        if (nightmare) {
          const gleam = 0.014 + 0.029 * strike
          if (m.kind >= 6) {
            const sheen = mat === skin ? 0.004 : 0.0008
            mat.emissive.setRGB(sheen * 0.77, sheen, sheen * 1.21)
          } else if (witness) mat.emissive.setRGB(0.0008, 0.001, 0.0012 + 0.001 * m.reveal)
          else if (m.kind === 2) mat.emissive.setRGB(0.004, 0.011, gleam)
          else mat.emissive.setRGB(gleam, 0.003, 0.001)
        }
        if (m.abduction != null) mat.emissive.setRGB(0.004, 0.006, 0.007)
        if (m.platform) mat.emissive.addScalar(mat === skin ? 0.004 : 0.001)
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
