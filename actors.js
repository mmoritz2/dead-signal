import { guns } from './survival.js'
import * as T from './assets/three.module.min.js'
import { Batch, lit, neon, group, mesh, gradient } from './geometry.js'

const { sin, cos, abs, PI, exp, max, min } = Math
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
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
  [236, 411, 212, 327, 301, 369, 500, 600, 206],
  [870, 1046, 261, 961, 359, 426, 482, 566, 195],
  [236, 423, 834, 335, 921, 996, 1154, 1243, 208],
  [854, 1047, 877, 955, 975, 1062, 1118, 1223, 210],
]
function skull(id, coarse) {
  const g = new Shell()
  const [left, right, eye, cx, nose, lip, teeth, chin, radius] = landmarks[id]
  const top = id < 2 ? 6 : 633,
    hairy = id === 1 || id === 2,
    long = id === 1
  const half = (right - left) * 0.5,
    mid = left + half
  const n = coarse ? 22 : 44,
    rows = coarse ? 16 : 36
  // Height, lateral & sagittal radii, depth offset, texture scan line.
  const profile = [
    [-0.134, 0.001, 0.001, 0.068, chin],
    [-0.125, 0.038, 0.043, 0.052, chin - 18],
    [-0.103, 0.063, 0.071, 0.029, teeth + 14],
    [-0.075, 0.076, 0.084, 0.016, (lip + teeth) / 2],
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
        const cavity = bell(x / 0.027, (h + 0.075) / 0.013)
        const relief =
          0.013 * brow -
          0.013 * socket +
          0.017 * cheek -
          0.011 * hollow +
          0.022 * bridge +
          0.024 * tip +
          0.013 * nostril +
          0.014 * muzzle -
          0.016 * cavity
        const depth = z + d * cos(a) + front * relief
        // The back of the skull samples scalp only. Keep the black background out of the cheek and jaw.
        const back = cos(a) < 0
        const u = back ? (hairy ? mid + 202 + 25 * sin(a) : mid + sin(a) * 135) : px
        const v = back ? (hairy ? top + 42 + abs(h) * 380 : top + 14 + (1 - h / 0.16) * 47) : line
        const tint = (0.44 + 0.56 * smooth(cos(a), -0.32, 0.62)) * (0.68 + 0.32 * smooth(h, -0.134, -0.08))
        const weight = (1 - smooth(h, -0.096, -0.056)) * smooth(cos(a), -0.32, 0.84)
        return [
          x,
          h,
          depth,
          u / 1254,
          1 - v / 1254,
          [tint, tint, tint],
          weight * (long || id === 3 ? 0.016 : 0.029),
        ]
      },
      j > 0,
    )
  }
  for (const a of [-1, 1]) {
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
    const count = coarse ? 14 : 35
    for (let i = 0; i < count; i++) {
      const a = (long ? 0.81 : 1.07) + ((long ? 4.66 : 4.14) * i) / count
      const len = long ? 0.29 + 0.12 * sin(i * 3.61) : -0.024 + 0.027 * cos(i * 1.63)
      const l = long ? 8 : 5
      for (let j = 0; j <= l; j++) {
        const t = j / l,
          b = a + 0.12 * t * sin(7 * t + i)
        const r = 0.024 + 0.081 * sin(min(1, t * (long ? 2.05 : 1.17)) * 1.57) + 0.004 * sin(i + t * 5)
        const size = (coarse ? 0.031 : 0.016) * (long ? 1 : 0.56) * (1 - t ** 2)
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
  return g.build(true)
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
          const crumple = sin(a * 4 + v * 7) * sin(a * 3 - v * 16)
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
    32,
    { front: true, fold: 0.049, fray: 0.09 },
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
    const tint = [0.82, 0.77, 0.74]
    part(
      skin,
      [
        [-0.371, 0.042, 0.016, 0.019],
        [-0.343, 0.049, 0.021, 0.011],
        [-0.31, 0.043, 0.026, 0.008],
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
      const x = (i - 1.5) * 0.024 * a,
        l = [0.093, 0.108, 0.099, 0.081][i],
        z = 0.02 - 0.004 * i
      part(
        skin,
        [
          [-0.36 - l, 0.003, 0.004, z - 0.025, x * 1.91],
          [-0.363 - l, 0.008, 0.007, z - 0.016, x * 1.92],
          [-0.35 - l, 0.009, 0.009, z + 0.003, x * 1.93],
          [-0.364 - l * 0.51, 0.011, 0.011, z + 0.02 + i * 0.006, x * 1.64],
          [-0.369, 0.012, 0.012, z, x * 1.08],
          [-0.331, 0.012, 0.012, 0.01, x * 0.88],
        ],
        7,
        { tint },
      )
      part(
        skin,
        [
          [-0.367 - l, 0.001, 0.002, z - 0.038, x * 1.91],
          [-0.367 - l, 0.006, 0.007, z - 0.019, x * 1.92],
          [-0.35 - l, 0.006, 0.004, z + 0.009, x * 1.93],
        ],
        6,
        { tint: [0.18, 0.09, 0.055] },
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
  }
  return pieces
}

// Fresnel edge picks up the overhead blue light in both eyes.
function edgeLight(material) {
  material.onBeforeCompile = addRim
}
function addRim(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float rim = pow(1.0-saturate(dot(normal,normalize(vViewPosition))),3.0);
    outgoingLight += rim*vec3(.042,.145,.17)*smoothstep(-.15,.7,normal.y+.26);
    #include <opaque_fragment>
  `,
  )
}
function eyeLight(material, id) {
  const [l, r, y] = landmarks[id]
  const power = { value: 1 }
  material.customProgramCacheKey = () => 'revenant'
  material.onBeforeCompile = (shader) => {
    addRim(shader)
    shader.uniforms.eyes = { value: new T.Vector3(l, r, y) }
    shader.uniforms.glare = power
    shader.fragmentShader =
      'uniform vec3 eyes; uniform float glare;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
       vec2 pixel = vec2(vMapUv.x,1.-vMapUv.y)*1254.;
       vec2 dist = vec2(min(abs(pixel.x-eyes.x),abs(pixel.x-eyes.y)),(pixel.y-eyes.z)*1.32);
       float d2 = dot(dist,dist);
       totalEmissiveRadiance += glare*(vec3(1.,.55,.18)*exp(-.0045*d2)+vec3(1.,.18,.02)*.087*exp(-.00038*d2));
      `,
      )
  }
  return power
}

export function infected(scene, faces, tatters) {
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
    const fabric = lit(tatters, { specular: 0x101212, shininess: 13 })
    const skin = lit(faces, { specular: 0x292925, shininess: 36 })
    const eyes = eyeLight(skin, id)
    edgeLight(fabric)
    const head = mesh(body, heads[id][0], skin, 0, 0.699, 0.119)
    mesh(body, costume.chest, fabric)
    const limbs = []
    for (const a of [-1, 1]) {
      const thigh = mesh(hips, costume.thigh, fabric, a * 0.092, 0, 0)
      const shin = mesh(thigh, costume.shin, fabric, 0, -0.435, 0)
      const boot = mesh(shin, costume.boot, fabric)
      const arm = mesh(body, costume.arm, fabric, 0.207 * a, 0.48, 0)
      const elbow = mesh(arm, costume['forearm' + a], fabric, 0, -0.316, 0)
      limbs.push({ a, thigh, shin, boot, arm, elbow })
    }

    return { id, root, body, hips, head, limbs, skin, fabric, eyes }
  }

  return (s, eye) => {
    stamps.count = 0
    const all = [...s.mobs, ...s.dead]
    for (const [m, rig] of active)
      if (!all.includes(m)) {
        active.delete(m)
        rig.root.visible = false
        pools[rig.id].push(rig)
      }
    for (const m of all) {
      if (!active.has(m)) {
        const id = m.boss ? 3 : [0, 2, 1, 3][m.id % 4]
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
      root.position.set(m.x, 0, m.z)
      root.rotation.y = m.angle
      root.scale.setScalar(m.scale)
      const range = Math.hypot(eye.x - m.x, eye.z - m.z)
      head.geometry = heads[id][range > 4.2 * m.scale ? 1 : 0]
      const time = (rig.time = !s.effects.freeze || m.down ? s.time : (rig.time ?? s.time))
      const wave = sin(m.stride),
        sway = cos(m.stride)
      const breath = sin(time * (m.fast ? 6 : 3.4) + m.id * 3)
      const twitch = Math.pow(max(0, cos(time * 3.8 + m.id * 7)), 18)
      const fall = smooth(m.down || 0, 0, 0.57)
      // 570 ms from the snarl to impact. Wind back, then snap forward and recover.
      const elapsed = 1.65 - m.attack
      const wind = smooth(elapsed, 0, 0.33) * (1 - smooth(elapsed, 0.33, 0.52))
      const strike = smooth(elapsed, 0.32, 0.57) * (1 - smooth(elapsed, 0.57, 1.04)) * (1 - fall)
      const reach = smooth(range, 1.06, 1.8)
      const slump = m.stun ? 0.46 : 0
      const height = 0.882 - 0.045 * sway ** 2 - 0.018 * (id === 1 ? 1 : 0) - 0.052 * strike
      hips.position.set(0.026 * wave, height - (height - 0.158) * fall - max(0, (m.down || 0) - 1) * 0.56, 0)
      hips.rotation.x = -fall * 1.57
      const lean = 0.185 + 0.04 * breath + 0.047 * sway + slump + 0.22 * strike - 0.18 * wind - 1.85 * m.flash
      body.rotation.set(
        lean * (1 - fall),
        0.144 * wave + 0.33 * (strike - wind),
        (0.062 * sway + 0.036 * breath) * (id % 2 ? 1 : -1),
      )
      const look = Math.atan2(1.55 * m.scale - eye.y, max(0.68, range))
      head.rotation.set(
        -lean * 0.86 +
          0.03 * breath -
          0.09 * twitch +
          0.15 * strike +
          0.48 * slump +
          max(-0.39, min(0.53, look)),
        -0.117 * wave + 0.07 * breath - 0.17 * strike,
        [0.115, -0.17, -0.087, 0.23][id] + 0.05 * breath + 0.14 * twitch - 0.21 * wind,
      )
      head.morphTargetInfluences[0] = min(
        1,
        0.2 + 0.16 * breath + 0.3 * twitch + 0.67 * wind + 0.9 * strike + 0.5 * fall,
      )
      shade(m, 0, -0.18, 1.35, 2.44)
      const breadth = m.heavy ? 1.24 : id === 1 ? 0.85 : id === 3 ? 0.93 : 1
      body.scale.x = breadth
      head.scale.x = (m.heavy ? 1.07 : 1) / breadth
      for (const { arm, elbow, thigh, shin, boot, a } of limbs) {
        // Derive hip and knee angles from a planted foot and a lifted return arc.
        const p = (m.stride / (2 * PI) + (a > 0 ? 0.5 : 0)) % 1
        const z = (p < 0.5 ? 0.5 - p * 2 : smooth(p, 0.5, 1) - 0.5) * 0.592
        const lift = p > 0.5 ? sin((p - 0.5) * 2 * PI) * (m.fast ? 0.139 : a === 1 ? 0.09 : 0.057) : 0
        const y = height - 0.104 - lift
        const len = Math.hypot(y, z)
        const upper = 0.435,
          lower = 0.374
        const bend = Math.acos(min(1, (len * len + upper ** 2 - lower ** 2) / (2 * upper * len)))
        thigh.rotation.set(
          (-Math.atan2(z, y) - bend) * (1 - fall) - 0.25 * fall,
          0,
          a * (0.045 + 0.18 * fall),
        )
        shin.rotation.x = (bend + Math.asin((upper * sin(bend)) / lower)) * (1 - fall) + 0.34 * fall
        // Rotate about the ankle so the sole is flat during the planted phase.
        const flex = (boot.rotation.x = -(thigh.rotation.x + shin.rotation.x) * (1 - fall) + lift * 2.1)
        boot.position.set(0, lower * (cos(flex) - 1), lower * sin(flex))
        if (fall < 0.6) shade(m, a * 0.136 + 0.026 * wave, z + 0.04, 0.46 + lift, 0.73 + lift)
        const lead = a === (id % 2 ? -1 : 1)
        const raise = lead ? 1.16 : 0.49
        arm.rotation.set(
          -raise +
            0.31 * wave * a +
            0.14 * breath +
            slump * 1.5 -
            0.3 * (1 - reach) +
            wind * (lead ? -0.85 : 0.12) -
            strike * (lead ? 0.57 : 1.01) +
            fall * 0.64,
          -a * (0.16 + 0.13 * sway + 0.12 * strike),
          a * (0.19 + 0.12 * breath + 0.34 * wind + 0.6 * fall),
        )
        elbow.rotation.set(
          -0.52 - 0.17 * sway * a - 0.13 * breath - 0.12 * twitch - 0.37 * wind + 0.29 * strike,
          0.19 * a * breath,
          -a * 0.15,
        )
      }
      fabric.color.setHex(
        m.boss ? 0xb8553f : m.heavy ? 0xeaaa77 : m.fast ? 0xe18771 : id === 3 ? 0xaea099 : 0xffffff,
      )
      for (const mat of [skin, fabric]) {
        mat.emissive.setRGB(m.flash * 1.45, m.flash * 0.29, m.flash * 0.1)
        if (s.effects.freeze && !fall) mat.emissive.setRGB(0.03, 0.23, 0.36)
      }
      eyes.value =
        (1 - fall) * (0.39 + 0.09 * breath + 0.7 * wind + (m.heavy ? 0.62 : 0) + min(0.58, range * 0.09))
    }
    stamps.instanceMatrix.needsUpdate = true
  }
}
export function emitter(parent, maps, outfit, held = true) {
  const root = group(parent),
    b = new Batch(),
    caseMat = lit(outfit[3]),
    metal = lit(maps[1]),
    glow = neon(),
    bright = 0xffffff
  // Induction rings with a visible energy core.
  b.box(caseMat, 0xcccccc, 0, -0.042, 0.03, 0.102, 0.13, 0.19)
  for (const a of [-1, 1]) {
    b.box(metal, 0xffffff, a * 0.057, 0.005, 0, 0.026, 0.095, 0.285, 0, 0.18)
    b.box(glow, bright, a * 0.072, 0.026, -0.016, 0.004, 0.012, 0.155)
    for (let i = 0; i < 5; i++)
      b.box(metal, 0xffffff, a * 0.057, 0.051, 0.09 - i * 0.025, 0.032, 0.016, 0.012)
  }
  b.cyl(glow, bright, 0, 0.006, -0.136, 0.031, 0.21, Math.PI / 2)
  for (let i = 0; i < 4; i++) {
    b.cyl(metal, 0xffffff, 0, 0.006, -0.12 - i * 0.037, 0.058, 0.021, Math.PI / 2)
    b.cyl(glow, bright, 0, 0.006, -0.117 - i * 0.037, 0.059, 0.006, Math.PI / 2)
  }
  b.box(metal, 0xabc3c2, 0, 0.012, 0.111, 0.094, 0.098, 0.046)
  for (let i = 0; i < 3; i++) b.box(glow, bright, 0, 0.035 - i * 0.018, 0.136, 0.056, 0.007, 0.002)
  if (held) {
    b.ball(caseMat, 0xeeeeee, 0.01, -0.092, 0.083, 0.062, 0.066, 0.099)
    for (let i = 0; i < 4; i++)
      b.ball(caseMat, 0xbcbcbe, -0.032, -0.058 - 0.022 * i, 0.034, 0.041, 0.015, 0.048)
    b.ball(caseMat, 0xffffff, 0.048, -0.064, 0.065, 0.028, 0.029, 0.078)
    b.cyl(caseMat, 0x999e9f, 0.01, -0.129, 0.157, 0.065, 0.115, 2.25)
    b.cyl(metal, 0x9da2aa, 0.01, -0.144, 0.178, 0.072, 0.036, 2.25)
    b.cyl(glow, bright, 0.01, -0.152, 0.187, 0.073, 0.006, 2.25)
    b.ball(caseMat, 0x747980, 0.01, -0.166, 0.199, 0.063, 0.056, 0.055)
  } else {
    b.box(caseMat, 0x989693, 0, -0.126, 0.066, 0.079, 0.175, 0.087, 0, 0.12, 0.07, 0.26)
  }
  b.build(root)
  const variants = {}
  for (const key of Object.keys(guns)) {
    const part = group(root),
      d = new Batch()
    variants[key] = part
    if (key === 'wraith') {
      d.box(metal, 0x9da7ac, 0, 0.018, -0.19, 0.118, 0.118, 0.39, 0, 0.2)
      for (const a of [-1, 1]) {
        d.box(caseMat, 0x999999, a * 0.069, 0.015, -0.206, 0.03, 0.118, 0.33)
        d.box(glow, 0xffffff, a * 0.086, 0.016, -0.206, 0.004, 0.012, 0.31)
        for (let j = 0; j < 9; j++)
          d.box(metal, 0xbaa288, a * 0.064, 0.073, -0.07 - j * 0.034, 0.049, 0.02, 0.014)
        d.box(caseMat, 0x888888, a * 0.047, 0.102, 0.02, 0.014, 0.088, 0.046)
      }
      d.box(metal, 0xb2a08d, 0, 0.146, 0.02, 0.11, 0.014, 0.04)
      d.box(glow, 0xffffff, 0, 0.108, 0.016, 0.006, 0.006, 0.004)
    } else if (key === 'tempest') {
      for (const a of [-1, 1]) {
        d.cyl(metal, 0xcda080, 0.077 * a, 0.01, -0.146, 0.074, 0.42, Math.PI / 2)
        for (let j = 0; j < 5; j++)
          d.cyl(glow, 0xffffff, a * 0.077, 0.01, -0.055 - j * 0.068, 0.076, 0.014, Math.PI / 2)
        d.cyl(caseMat, 0x797979, a * 0.078, 0.011, 0.068, 0.069, 0.046, Math.PI / 2)
        d.cyl(glow, 0xffffff, a * 0.078, 0.011, 0.094, 0.042, 0.009, Math.PI / 2)
      }
    } else if (key === 'phantom') {
      for (const a of [-1, 1]) {
        d.add(metal, 0xc5cde8, new T.TorusGeometry(0.114, 0.015, 8, 26), 0, 0.016, a * 0.08 - 0.17)
        d.add(glow, 0xffffff, new T.TorusGeometry(0.094, 0.008, 6, 24), 0, 0.016, a * 0.08 - 0.17)
        d.ball(glow, 0xffffff, a * 0.096, 0.048, -0.315, 0.022, 0.022, 0.082)
      }
      d.ball(glow, 0xffffff, 0, 0.084, -0.15, 0.061, 0.061, 0.065)
    }
    d.build(part)
  }
  function configure(id) {
    for (const k in variants) variants[k].visible = k === id
    glow.color.setHex(guns[id].color)
  }
  configure('arc')
  return { root, glow, configure }
}
