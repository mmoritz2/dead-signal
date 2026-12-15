import * as T from './assets/three.module.min.js'
import { Batch, group, lit, mesh } from './geometry.js'

// Local frame: fingers extend down -Z, the thumb is uppermost and the
// palm closes around the origin. Mirror the whole rig for the left glove.
export function glove(parent, alloy, left = false) {
  const root = group(parent),
    hand = group(root)
  if (left) hand.scale.x = -1
  const leather = lit(alloy[3], { bumpMap: alloy[3], bumpScale: 0.0015, shininess: 26, specular: 0x443e36 }),
    weave = lit(alloy[2], { bumpMap: alloy[2], bumpScale: 0.0018, shininess: 13, specular: 0x252522 }),
    metal = lit(alloy[1])
  const b = new Batch(),
    bone = new T.Bone(),
    bones = [bone],
    digits = []
  const positions = [],
    colors = [],
    uv = [],
    indices = [],
    joints = [],
    weights = []
  // Continuous leather surfaces blend into the next joint at the knuckle.
  function ring(n, connect, x, y, z, rx, ry, v, tint, first = 0, second = 0, weight = 0) {
    for (let i = 0; i <= n; i++) {
      const a = (i * 2 * Math.PI) / n,
        k = positions.length / 3
      positions.push(x + rx * Math.sin(a), y + ry * Math.cos(a), z)
      uv.push(i / n, v)
      const stitch = i === 3 || i === n - 3 ? 1.24 : 1
      colors.push(tint * stitch, tint * stitch, tint * stitch)
      joints.push(first, second, 0, 0)
      weights.push(1 - weight, weight, 0, 0)
      if (i && connect) indices.push(k - n - 2, k - n - 1, k, k, k - 1, k - n - 2)
    }
  }
  // Wrist, heel of the hand, broad thenar pad and tapered knuckles.
  ;[
    [0.123, 0.013, -0.034, 0.026, 0.031],
    [0.095, 0.017, -0.019, 0.031, 0.034],
    [0.075, 0.018, -0.009, 0.03, 0.036],
    [0.057, 0.022, -0.003, 0.027, 0.041],
    [0.041, 0.027, 0, 0.024, 0.046],
    [0.018, 0.032, 0, 0.019, 0.048],
    [0.002, 0.033, 0.002, 0.017, 0.047],
    [-0.012, 0.033, 0.003, 0.014, 0.043],
    [-0.021, 0.032, 0.006, 0.007, 0.032],
    [-0.023, 0.033, 0.009, 0.002, 0.016],
  ].forEach(([z, x, y, rx, ry], i) => ring(24, i > 0, x, y, z, rx, ry, i / 8, 0.94))
  for (let j = 0; j < 5; j++) {
    const thumb = j === 4
    const x = thumb ? 0.021 : 0.034 - (j === 3 ? 0.004 : 0)
    const y = thumb ? 0.023 : 0.033 - j * 0.022
    const z = thumb ? 0.054 : [-0.014, -0.017, -0.012, -0.003][j]
    const lengths = [
      [0.04, 0.026, 0.023],
      [0.044, 0.029, 0.023],
      [0.041, 0.027, 0.022],
      [0.034, 0.021, 0.018],
      [0.035, 0.029, 0.026],
    ][j]
    const width = [0.0116, 0.012, 0.011, 0.0097, 0.0145][j]
    const chain = []
    let anchor = bone,
      offset = 0
    for (let k = 0; k < 3; k++) {
      const joint = new T.Bone()
      if (!k) joint.position.set(x, y, z)
      else joint.position.z = -lengths[k - 1]
      anchor.add(joint)
      anchor = joint
      const index = bones.length
      bones.push(joint)
      chain.push(joint)
      const r = width * (1 - 0.087 * k)
      const profile =
        k === 2
          ? [
              [0, 1, 0.88],
              [0.18, 0.93, 0.72],
              [0.39, 0.97, 1],
              [0.66, 0.94, 0.95],
              [0.87, 0.7, 0.85],
              [0.98, 0.35, 0.8],
              [1, 0.001, 0.72],
            ]
          : [
              [0, 1.06, 0.95],
              [0.14, 1, 0.81],
              [0.28, 0.99, 0.98],
              [0.61, 0.955, 1],
              [0.81, 0.94, 0.75],
              [0.89, 0.965, 0.62],
            ]
      for (const [t, radius, tone] of profile) {
        const prev = k ? index - 1 : 0
        const blend = t === 0 ? 0.52 : t === 0.14 ? 0.15 : 0
        const next = k !== 2 && t > 0.8
        ring(
          12,
          k > 0 || t > 0,
          x,
          y,
          z - offset - lengths[k] * t,
          r * radius,
          r * radius * 0.97,
          (k + t) * 0.55,
          tone,
          index,
          next ? index + 1 : prev,
          next ? (t > 0.86 ? 0.28 : 0.08) : blend,
        )
      }
      offset += lengths[k]
    }
    digits.push(chain)
  }
  const geo = new T.BufferGeometry()
  for (const [key, data, size] of [
    ['position', positions, 3],
    ['uv', uv, 2],
    ['color', colors, 3],
    ['skinWeight', weights, 4],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(data, size))
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const skin = new T.SkinnedMesh(geo, leather)
  skin.add(bone)
  skin.bind(new T.Skeleton(bones))
  skin.frustumCulled = false
  hand.add(skin)
  // Reinforced knuckles, seams and a cinched wrist strap.
  for (let j = 0; j < 4; j++) {
    const y = 0.032 - j * 0.021
    b.ball(weave, 0x8b9195, 0.046, y, 0.004 + j * 0.003, 0.009, 0.0115, 0.018, 10)
    b.ball(leather, 0xb2b3b5, 0.052, y, 0.006 + j * 0.003, 0.005, 0.009, 0.013, 8)
    b.ball(weave, 0xc4c3bf, 0.045, y * 0.87, 0.033, 0.008, 0.009, 0.019, 8)
  }
  b.ball(leather, 0xdad9d4, 0.009, 0.017, 0.049, 0.02, 0.025, 0.024, 12)
  for (let j = 0; j < 12; j++) {
    const t = j / 11
    b.ball(
      metal,
      0x897d65,
      0.043,
      0.034 - t * 0.07,
      0.053 + 0.007 * Math.sin(Math.PI * t),
      0.0012,
      0.0018,
      0.0012,
      5,
    )
  }
  const slope = 2.05
  b.add(
    weave,
    0xaaaeb2,
    new T.CylinderGeometry(0.042, 0.036, 0.055, 24).scale(0.9, 1, 1),
    0.014,
    -0.026,
    0.103,
    slope,
  )
  for (let i = 0; i < 3; i++) {
    const t = i - 1
    b.cyl(
      leather,
      i === 1 ? 0xa3a6a8 : 0x57575a,
      0.014,
      -0.026 - 0.011 * t,
      0.103 + 0.021 * t,
      0.043 + 0.002 * t,
      i === 1 ? 0.032 : 0.006,
      slope,
      0,
      24,
    )
  }
  b.box(weave, 0x989998, 0.014, 0.011, 0.123, 0.049, 0.012, 0.03, 0, 0, 0, 0.48)
  for (let j = -1; j <= 1; j++)
    b.box(metal, 0xbfa478, 0.014 + 0.01 * j, 0.018, 0.126, 0.004, 0.002, 0.018, 0, 0, 0, 0.48)
  b.build(hand)
  // Soft termination instead of a flat end cap following the controller.
  const sleeve = new T.CylinderGeometry(0.053, 0.039, 0.146, 24, 10, true)
  const attr = sleeve.attributes.position,
    color = []
  for (let i = 0; i < attr.count; i++) {
    const t = attr.getY(i) / 0.146 + 0.5
    const fold = 1 + 0.055 * Math.sin(t * 24 + attr.getX(i) * 55)
    attr.setXYZ(i, attr.getX(i) * fold, attr.getY(i), attr.getZ(i) * fold)
    color.push(0.43, 0.48, 0.5, 1 - T.MathUtils.smoothstep(t, 0.23, 0.96))
  }
  sleeve.setAttribute('color', new T.Float32BufferAttribute(color, 4))
  sleeve.computeVertexNormals()
  const cloth = mesh(
    hand,
    sleeve,
    lit(alloy[3], { transparent: true, depthWrite: false, side: T.DoubleSide }),
    0.012,
    -0.068,
    0.185,
  )
  cloth.rotation.x = slope

  const curls = new Float32Array(5).fill(left ? 0.14 : 1)
  function animate(dt, grasp, trigger, thumbTouch) {
    for (let j = 0; j < 5; j++) {
      const [base, middle, end] = digits[j]
      const requested = j === 0 ? trigger : j === 4 ? Math.max(grasp, thumbTouch * 0.64) : grasp
      const goal = 0.085 + requested * 0.915 + (j < 4 ? j * 0.045 * (1 - requested) : 0)
      curls[j] = T.MathUtils.damp(curls[j], goal, j === 0 ? 37 : 25 - j * 1.8, dt)
      const f = curls[j]
      if (j === 4) {
        base.rotation.set(0.56 - 0.36 * f, 0.84 + 0.46 * f, -0.24)
        middle.rotation.set(0.21 - 0.4 * f, -0.28 - 0.55 * f, 0)
        end.rotation.set(-0.06 - 0.27 * f, -0.1 - 0.47 * f, 0)
      } else {
        const spread = (1.37 - j) * 0.105 * (1 - f)
        base.rotation.set(spread, 0.09 + f * (0.67 + j * 0.035), 0)
        middle.rotation.y = 0.08 + 1.02 * f
        end.rotation.y = 0.06 + 0.91 * f * f
      }
    }
  }
  animate(1, left ? 0 : 1, left ? 0 : 0.45, 0)
  return { root, animate, curls }
}
