import * as T from './assets/three.module.min.js'
import { Batch, group, lit, mesh, neon, V, texture } from './geometry.js'
import { subDoors, subIndex, subWalls, carPanels, passes } from './platform-plan.js'

const { sin, cos, PI, exp } = Math
const H = PI / 2,
  W = 0xffffff,
  smooth = T.MathUtils.smoothstep
const centers = [-10.08, -16.75, -24.75]
const widths = [5.84, 7.5, 8.5]
const colors = [0xff4522, 0x8fcbd6, 0xf9b670]

// The floor reflects fluorescent fixtures by intersecting the reflected
// eye ray with their plane. No offscreen stereo render targets.
function wetFloor(map, damp) {
  const mat = lit(map, { bumpMap: map, bumpScale: 0.017, shininess: 54, specular: 0x414744 })
  const power = { value: new T.Vector3(1, 1, 1) }
  mat.customProgramCacheKey = () => 'platform-wet'
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.damp = { value: damp }
    shader.uniforms.current = power
    shader.vertexShader =
      'varying vec3 tilePos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      tilePos=(modelMatrix*vec4(transformed,1.)).xyz;
    `,
      )
    shader.fragmentShader =
      'uniform vec3 current;uniform sampler2D damp;varying vec3 tilePos;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 grain = texture2D(damp,tilePos.xz*.38).rg;
      float film = smoothstep(.01,.27,texture2D(damp,tilePos.xz*.16).r+grain.g*.21);
      vec3 beam=normalize(tilePos-cameraPosition);
      vec3 r=reflect(beam,normalize(vec3(grain.x*.11,1.,grain.y*.12)));
      vec2 hit=tilePos.xz+r.xz*3.72/max(.07,r.y);
      float strip=abs(mod(hit.y-22.26,3.9)-1.95);
      float stretch=exp(-max(0.,strip-.79)*2.6);
      float shine=pow(1.-abs(beam.y),3.);
      vec3 lines=vec3(1.,.074,.025)*current.x*exp(-2.3*abs(hit.x+10.08));
      lines+=vec3(.39,.7,.94)*current.y*exp(-2.3*abs(hit.x+16.75));
      lines+=vec3(.94,.55,.18)*current.z*exp(-2.3*abs(hit.x+23.58));
      outgoingLight*=1.-.41*film;
      outgoingLight+=lines*stretch*(.03+shine)*(.026+film*.79)+vec3(.021,.034,.039)*shine*film;
      #include <opaque_fragment>
    `,
      )
  }
  return { mat, power }
}
function cut(w, h, u, v, cols, rows) {
  const geo = new T.PlaneGeometry(w, h)
  const uv = geo.attributes.uv
  for (let j = 0; j < uv.count; j++) uv.setXY(j, (uv.getX(j) + u) / cols, 1 - (1 - uv.getY(j) + v) / rows)
  return geo
}

export function platformZero(scene, maps, outfit, { halo, sign, dark, relay }) {
  const root = group(scene),
    rooms = centers.map(() => group(root))
  root.visible = false
  const b = new Batch(),
    box = b.box.bind(b),
    cyl = b.cyl.bind(b)
  const [train, lockers, prints, plaster] = outfit.platform
  for (const map of [train, plaster, lockers]) map.wrapS = map.wrapT = T.MirroredRepeatWrapping
  const iron = lit(maps[1], { specular: 0x4a4139, shininess: 45 })
  const tile = lit(plaster, { bumpMap: plaster, bumpScale: 0.023 })
  const shell = lit(train, { bumpMap: train, bumpScale: 0.006, shininess: 54, specular: 0x5f686a })
  const cabinet = lit(lockers, { bumpMap: lockers, bumpScale: 0.006, shininess: 43, side: T.DoubleSide })
  const paper = lit(prints, { side: T.DoubleSide, emissiveMap: prints, emissive: 0x42271d })
  const blank = lit(),
    rub = lit(outfit.nightshift[2], { bumpMap: outfit.nightshift[2], bumpScale: 0.003 })
  const floor = wetFloor(maps[2], maps[1])
  const lamps = colors.map(() => neon())
  const halos = []
  const shadow = (x, z, w, d) => b.add(dark, 0, new T.PlaneGeometry(w, d), x, 0.017, z, -H)
  const wire = (points, r = 0.017, c = 0x544941) =>
    b.add(iron, c, new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), 16, r, 5), 0, 0, 0)
  const lamp = (i, x, y, z, w) => {
    const s = halo(x, y, z, w, colors[i], 0.71)
    rooms[i].add(s)
    halos.push([s, i, s.material.opacity])
  }
  // Portal lintels and both faces of every junction stay visible from the next room.
  for (const [x, z, w, d] of [
    ...subWalls,
    [-23, 21.14, 12, 0.26],
    [-29.15, 27, 0.3, 12],
    [-18, 33.15, 22, 0.3],
  ]) {
    box(tile, W, x, 2.5, z, w, 5, d, 0, 3.6)
    for (const y of [0.13, 1.04, 3.56, 4.62])
      box(iron, y === 1.04 ? 0x905d35 : 0x67625a, x, y, z, w + 0.095, 0.117, d + 0.096, 0, 0.68)
    shadow(x, z, w + 1.2, d + 1.25)
  }
  for (const [x, z, a, one, two] of subDoors) {
    box(tile, W, x, 4.11, z, 2.47, 1.78, 0.41, a, 2.27)
    for (const signum of [-1, 1]) {
      const X = x + signum * cos(a) * 1.21,
        Z = z - signum * sin(a) * 1.21
      box(iron, W, X, 1.63, Z, 0.157, 3.26, 0.53, a, 0.77)
      box(iron, 0xb9864a, X, 1.61, Z, 0.21, 0.89, 0.57, a, 0.52)
      sign(
        signum > 0 ? one : two,
        x + sin(a) * signum * 0.31,
        3.56,
        z + cos(a) * signum * 0.31,
        2.46,
        0.48,
        a + (signum > 0 ? 0 : PI),
        '#ffca79',
      )
    }
    box(iron, W, x, 3.2, z, 2.64, 0.14, 0.53, a, 0.79)
    for (let k = -5; k <= 5; k++)
      box(
        iron,
        k % 2 ? 0xd6903a : 0x161616,
        x + 0.21 * k * cos(a),
        0.014,
        z - 0.21 * k * sin(a),
        0.21,
        0.02,
        0.66,
        a,
        0.28,
      )
  }
  b.build(root)
  // Broken concrete, suspended wiring and tarnished strip lights.
  for (let i = 0; i < 3; i++) {
    const x = centers[i],
      w = widths[i],
      lx = i === 2 ? -23.58 : x
    box(floor.mat, 0x92877e, x, -0.1, 27, w, 0.2, 12, 0, 2.22)
    box(tile, 0x777374, x, 5.1, 27, w, 0.2, 12, 0, 2.9)
    for (const z of [22.36, 26.17, 30.21, 32.71]) box(iron, 0x888582, x, 4.86, z, w, 0.27, 0.23, 0, 1.22)
    for (const z of [24.21, 28.11, 32.01]) {
      for (const a of [-1, 1]) {
        cyl(iron, W, lx, 4.46, z + a * 0.72, 0.013, 1.01)
        cyl(lamps[i], colors[i], lx + a * 0.073, 3.77, z, 0.029, 1.7, H)
      }
      box(iron, 0x979899, lx, 3.88, z, 0.42, 0.112, 1.97, 0, 0.83)
      lamp(i, lx, 3.71, z, 2.48)
    }
    for (let k = 0; k < 4; k++) {
      const X = lx + 0.72 + 0.17 * k
      cyl(iron, k % 2 ? 0xaa835e : W, X, 4.57, 27, 0.066, 11.89, H)
      wire([
        [X, 4.57, 21.33],
        [X - 0.34, 4.15, 24.1],
        [X + 0.18, 4.73, 26.24],
        [X - 0.6, 3.35 + 0.24 * k, 29.3],
        [X, 4.61, 32.91],
      ])
    }
    for (let j = 0; j < 136; j++) {
      const X = x + 0.48 * w * sin(j * 2.38),
        z = 27 + 5.79 * cos(j * 9.34)
      const r = 0.023 + 0.068 * sin(j * 5.1) ** 6
      box(tile, j % 3 ? 0x8f8476 : 0x48382d, X, 0.021, z, r, 0.027, r * 0.84, j, 0, j * 0.04)
      if (j % 10 === 1) b.add(paper, 0xbb9981, cut(0.28, 0.23, j % 3, (j * 7) % 3, 3, 3), X, 0.029, z, -H, j)
    }
    b.build(rooms[i])
  }
  // A red-lit print lab, deep developing trays and a bellows enlarger.
  for (const z of [21.88, 32.49]) {
    const depth = z < 25 ? 1.14 : 0.81
    shadow(-10, z, 7, 2.28)
    box(iron, 0x8a8979, -10, 0.5, z, 4.8, 1, depth, 0, 0.96)
    box(iron, W, -10, 1.014, z, 4.93, 0.095, depth + 0.05, 0, 1.35)
    for (let k = 0; k < 5; k++) {
      const x = -11.86 + k * 0.931
      box(blank, 0x2c2422, x, 1.1, z, 0.73, 0.09, 0.52)
      box(iron, 0xc7bcac, x, 1.154, z, 0.716, 0.049, 0.49)
      b.add(paper, W, cut(0.55, 0.372, k % 3, k % 2, 3, 3), x, 1.185, z, -H, k * 0.037)
      box(iron, 0x635854, x, 0.54, z + (z < 25 ? 0.59 : -0.42), 0.874, 0.82, 0.03, 0, 0.74)
    }
  }
  // Recess under the drying rack, with a lip high enough to mask the crouch.
  box(iron, 0x665548, -10, 0.525, 31.59, 4.81, 1.05, 0.43, 0, 1.43)
  box(iron, 0xab9477, -10, 1.078, 31.38, 4.82, 0.082, 0.074, 0, 0.6)
  for (const x of [-8.6, -10, -11.43]) {
    box(iron, 0x393635, x, 2.15, 21.53, 1.37, 1.48, 0.11)
    box(paper, W, x, 2.15, 21.6, 1.31, 1.41, 0.035)
    cyl(iron, W, x, 1.7, 22.14, 0.047, 1.3)
    for (let k = 0; k < 7; k++)
      box(rub, 0x504842, x, 1.72 + 0.049 * k, 22.36, 0.38 + 0.038 * (k % 2), 0.044, 0.33)
    box(iron, W, x, 2.18, 22.34, 0.48, 0.27, 0.41, 0, 0.54)
    cyl(iron, W, x, 1.65, 22.36, 0.137, 0.16)
  }
  box(iron, 0x29211e, -10, 2.26, 32.84, 4.82, 2.37, 0.18)
  for (let i = -1; i < 2; i++) box(paper, W, -10 + i * 1.36, 2.33, 32.726, 1.31, 1.87, 0.02, PI)
  for (let k = 0; k < 2; k++) {
    const z = 29.3 + 1.7 * k
    const ht = 3.33 - 0.29 * k
    wire(
      [
        [-12.8, ht + 0.15, z],
        [-10, ht - 0.13, z],
        [-7.38, ht + 0.15, z],
      ],
      0.008,
    )
    for (let j = -5; j <= 5; j++) {
      const x = -10 + 0.45 * j,
        y = ht - 0.13 + 0.009 * j * j
      cyl(iron, W, x, y, z, 0.021, 0.116)
      b.add(
        paper,
        W,
        cut(0.342, 0.35, Math.abs(j + 1) % 3, (k + 5 + j) % 3, 3, 3),
        x,
        y - 0.19,
        z,
        0.083 * sin(j),
        PI,
        j * 0.032,
      )
    }
  }
  b.build(rooms[0])
  const negatives = []
  for (const a of [-1, 1]) {
    const hanging = group(rooms[0], -10, 2.63, 31.23)
    for (let j = 0; j < 5; j++) {
      const x = a * (0.125 + 0.251 * j)
      for (let k = 0; k < 4; k++) {
        const y = -0.169 - k * 0.308
        b.add(
          paper,
          W,
          cut(0.24, 0.28, (k + j) % 3, j % 3, 3, 3),
          x,
          y,
          0.026 * sin(j),
          0,
          PI,
          0.046 * sin(k + j),
        )
        for (const side of [-1, 1]) box(rub, 0x30211e, x + side * 0.119, y, 0, 0.018, 0.313, 0.016)
      }
    }
    b.build(hanging)
    negatives.push({ a, hanging })
  }
  // Corroded locker banks. Three individual doors open on a staggered beat.
  const doors = []
  for (let k = -1; k <= 1; k++) {
    const x = -16.83 + k * 2.16
    shadow(x, 32.11, 3.55, 2.21)
    box(iron, 0x282928, x, 1.39, 32.91, 2.15, 2.77, 0.12, 0, 1.13)
    for (const a of [-1, 1]) {
      box(iron, 0x51453e, x + a * 1.055, 1.37, 32.39, 0.063, 2.74, 1.04, 0, 0.83)
      box(iron, 0x544e43, x, 1.37 + a * 1.33, 32.39, 2.14, 0.086, 1.03, 0, 0.91)
      b.add(cabinet, W, cut(0.717, 2.59, a < 0 ? 2 : 0, 0, 3, 1), x + a * 0.719, 1.389, 31.809, 0, PI)
    }
    const hinge = group(rooms[1], x - 0.36, 1.392, 31.802)
    const door = new Batch()
    door.add(cabinet, W, cut(0.71, 2.58, 1, 0, 3, 1), 0.355, 0, 0, 0, PI)
    door.box(iron, W, 0.68, 0.11, -0.036, 0.044, 0.27, 0.094)
    for (let j = 0; j < 3; j++) door.cyl(iron, W, 0, j - 1, -0.027, 0.028, 0.14)
    door.build(hinge)
    doors.push(hinge)
  }
  for (let j = 0; j < 3; j++) {
    const z = 22.48 + 2.11 * j
    box(iron, W, -19.89, 1.32, z, 0.91, 2.64, 2.1, 0, 0.94)
    box(cabinet, W, -19.411, 1.32, z, 2.05, 2.56, 0.063, H)
  }
  shadow(-16.96, 26.93, 4.29, 1.68)
  for (let j = -1; j <= 1; j++)
    box(iron, 0xb5895b, -16.96, 0.55, 26.93 + j * 0.231, 2.93, 0.095, 0.209, 0, 1.49)
  for (const x of [-18.07, -15.85]) {
    box(iron, W, x, 0.243, 26.93, 0.093, 0.49, 0.55)
    box(iron, W, x, 0.039, 26.93, 0.23, 0.078, 0.68)
  }
  b.build(rooms[1])
  // A carriage that can be boarded from both ends. The aisle stays open.
  for (const [z, d] of carPanels) {
    box(iron, 0x635e58, -26.19, 1.52, z, 0.24, 3.04, d, 0, 1.49)
    box(shell, W, -26.056, 1.25, z, d - 0.024, 2.45, 0.043, H)
    box(shell, 0xbab5a7, -26.32, 1.26, z, d - 0.024, 2.46, 0.05, -H)
    for (const side of [-1, 1]) {
      const Z = z + side * (d / 2 - 0.037)
      box(iron, W, -26.19, 1.37, Z, 0.37, 2.74, 0.091, 0, 0.61)
      cyl(iron, 0xf5cc77, -26.53, 1.38, Z, 0.029, 2.53)
      for (const y of [0.37, 2.57]) box(iron, W, -26.41, y, Z, 0.224, 0.057, 0.064)
    }
    shadow(-26.19, z, 1.86, d + 1.42)
  }
  sign('00    /    LAST TRAIN', -25.94, 2.88, 26.56, 3.09, 0.51, H, '#ffac62')
  sign('ASHFORD    00', -23.27, 2.57, 21.42, 3.31, 0.62, 0, '#e4cf9f')
  box(iron, 0x737269, -27.51, 3.17, 27.13, 2.96, 1.11, 11.78, 0, 2.36)
  box(iron, W, -26.16, 2.64, 27.13, 0.29, 0.37, 11.82, 0, 0.85)
  box(iron, 0xf5ad44, -25.49, 0.018, 27.13, 0.246, 0.022, 11.73, 0, 1.5)
  box(iron, 0xb5b4aa, -26.18, 0.028, 27.13, 0.44, 0.052, 11.72, 0, 1.17)
  for (let k = 0; k < 138; k++)
    for (const a of [-1, 1])
      cyl(iron, 0xffbe56, -25.49 + a * 0.054, 0.038, 21.35 + k * 0.084, 0.022, 0.016, 0, 0, 6)
  for (let k = 0; k < 5; k++) {
    const z = 22.46 + k * 2.315
    box(shell, 0xb0b6af, -28.96, 1.36, z, 2.29, 2.64, 0.06, H)
    box(lamps[2], 0xffe9bb, -27.63, 2.56, z, 0.19, 0.052, 1.69)
    lamp(2, -27.63, 2.51, z, 1.71)
    for (let j = -1; j < 2; j++) {
      const Z = z + j * 0.749
      box(rub, 0xa7654e, -28.63, 0.529, Z, 0.74, 0.16, 0.733, 0, 0.61)
      box(rub, 0x754336, -28.875, 0.967, Z, 0.171, 0.74, 0.733, 0, 0.63, 0, -0.09)
      box(iron, W, -28.633, 0.32, Z, 0.663, 0.311, 0.694, 0, 0.88)
      cyl(iron, W, -28.27, 0.524, Z, 0.027, 0.731, H)
    }
    cyl(iron, W, -28.09, 1.57, z + 0.41, 0.024, 2.09)
    box(iron, 0x777777, -28.39, 1.291, z + 0.41, 0.68, 0.06, 0.061)
  }
  cyl(iron, W, -27.17, 2.31, 27, 0.039, 11.74, H)
  const grips = group(rooms[2], -27.17, 2.31, 0)
  b.build(rooms[2])
  for (let k = 0; k < 17; k++) {
    const z = 21.58 + k * 0.688
    box(rub, W, 0, -0.136, z, 0.035, 0.28, 0.074)
    b.add(iron, 0xf2ca87, new T.TorusGeometry(0.104, 0.023, 5, 16), 0, -0.32, z, 0, 0.67)
  }
  b.build(grips)
  for (let k = 0; k < 6; k++) {
    const z = 22.23 + k * 0.778
    box(iron, 0x586663, -21.1, 0.52, z, 0.72, 0.137, 0.75)
    box(iron, 0x6d8788, -20.81, 0.872, z, 0.15, 0.671, 0.751, 0, 0.62, 0, -0.095)
    box(iron, W, -21, 0.25, z, 0.11, 0.5, 0.14)
    shadow(-21.18, z, 2.01, 1.5)
  }
  // End bulkheads and the small illuminated route maps behind the glass.
  for (const a of [-1, 1]) {
    const z = a < 0 ? 21.38 : 32.83
    box(iron, 0xad9f86, -27.54, 1.29, z, 2.84, 2.58, 0.11, 0, 1.39)
    box(shell, 0x917e66, -27.54, 1.21, z - a * 0.092, 1.26, 2.42, 0.068, a < 0 ? 0 : PI)
    for (const side of [-1, 1]) cyl(iron, W, -27.54 + side * 0.69, 1.27, z - a * 0.22, 0.034, 2.45)
  }
  // Steam clings to the floor and spills through the two open doorways.
  const fog = [23.79, 29.2, 28.7].map((z, j) => {
    const g = halo(-25.84, 0.32, z, 2.1, 0xbeddfa, 0.37)
    rooms[2].add(g)
    g.scale.set(3.8, 1.1, 1)
    return g
  })
  b.build(rooms[2])
  const stub = neon(
    texture(384, 176, (c, w, h) => {
      c.fillStyle = '#36d3f8'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#081b21'
      c.fillRect(10, 10, w - 20, h - 20)
      c.fillStyle = '#a1eeff'
      c.font = '78px Anton'
      c.fillText('ONE WAY', 22, 98)
      c.font = '34px Anton'
      c.fillText('ASHFORD      /      00', 23, 144)
      for (let x = 303; x < 357; x += 5) c.fillRect(x, 26, (x % 3) + 1, 123)
    }),
    { side: T.DoubleSide },
  )
  const tickets = passes.map(({ x, z }, i) => {
    const g = group(rooms[i], x, 1.22, z)
    const glow = halo(0, 0, 0, 1.27, 0x40dbff, 1)
    g.add(glow)
    b.add(stub, W, new T.PlaneGeometry(0.372, 0.172), 0, 0, 0)
    b.build(g)
    return g
  })
  return (s) => {
    const { x, z } = s.p
    root.visible = z > 10 && x < 2
    if (!root.visible) return
    const t = s.time,
      r = s.roomShock
    const which = (r?.index ?? -1) - 9,
      dt = which < 0 ? -1 : r.age - r.hit
    const flash = dt >= 0 ? exp(-5 * dt) : 0
    for (let i = 0; i < 3; i++) {
      rooms[i].visible = Math.abs(x - centers[i]) < 14.5
      const g = tickets[i]
      g.visible = !s.passes.includes(i)
      g.rotation.set(0.13 * sin(t * 3), t * 1.54, 0.11)
      g.position.y = 1.19 + 0.064 * sin(i + t * 2.68)
      const load = (s.dark ? 0.044 : 1) * (1 - 0.72 * s.dread) * (0.93 + 0.055 * sin(t * 8 + i))
      const amps = which === i ? 0.081 + flash * 1.88 + load * smooth(dt, 0.48, 1.45) : load
      floor.power.value.setComponent(i, amps)
      lamps[i].color.setScalar(amps)
    }
    for (const [sprite, i, alpha] of halos)
      sprite.material.opacity = alpha * floor.power.value.getComponent(i)
    for (const { hanging, a } of negatives) {
      const part = which === 0 ? smooth(dt, -0.06, 0.15) * (1 - smooth(dt, 1.27, 2)) : 0
      hanging.position.x = -10 + part * a * 0.69
      hanging.rotation.set(
        0.052 * sin(t * 1.72 + a) + part * 0.42 + 0.31 * flash * part * sin(dt * 17),
        0,
        a * part * 0.25,
      )
    }
    doors.forEach((hinge, i) => {
      const time = dt - [0, 0.175, 0.081][i]
      const swing = which === 1 ? smooth(time, -0.036, 0.13) * (1 - smooth(time, 1.3, 2.06)) : 0
      hinge.rotation.y = swing * (i === 1 ? 1.86 : 1.28) + swing * 0.155 * sin(22 * time) * exp(-2 * time)
    })
    const slam = which === 2 && dt >= 0 ? exp(-1.69 * dt) : 0
    grips.rotation.z = 0.043 * sin(t * 1.78) + slam * 0.69 * sin(dt * 7.1)
    fog.forEach((g, i) => {
      g.position.x = -26 + 0.32 * sin(i + t * 0.46) + slam * 1.83
      g.material.opacity = (0.037 + 0.013 * sin(t + i) + slam * 0.22) * floor.power.value.z
    })
    const i = subIndex(s.p)
    if (i < 0) return
    // Reuse the relay light across distant rooms to keep the stereo light budget fixed.
    const car = i === 2 && x < -26
    relay.position.set(
      car ? -27.61 : i === 2 ? -23.58 : centers[i],
      car ? 2.34 : 3.32,
      Math.min(30.46, Math.max(24.21, z)),
    )
    relay.color.setHex(car ? 0xaaddda : colors[i])
    relay.intensity = floor.power.value.getComponent(i) * (car ? 5.1 : 16.72)
    if (which === i && dt >= 0) {
      relay.color.setHex(i === 0 ? 0xd4e4ff : i === 1 ? 0xaff2fc : 0xffb485)
      relay.intensity += i === 2 ? 21 * exp(-3.7 * Math.abs(dt - 0.58)) : 9 * exp(-2.3 * dt)
    }
  }
}
