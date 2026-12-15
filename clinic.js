import * as T from './assets/three.module.min.js'
import { Batch, group, lit, mesh, neon, V, texture } from './geometry.js'
import { clinicIndex, partitions, shelves, baths, files } from './clinic-plan.js'

const { sin, cos, PI } = Math,
  H = PI / 2,
  W = 0xffffff
const smooth = T.MathUtils.smoothstep
// Folded, stained linen. Gather the edges over the sides of a table or curtain rail.
function linen(w, h, curtain = false) {
  const g = new T.PlaneGeometry(w, h, 36, 18)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      v = p.getY(i),
      f = sin(x * 17 + v * 0.32) + 0.35 * sin(x * 33 - v)
    if (curtain)
      p.setXYZ(i, x + 0.018 * sin(v * 3 + x * 2), v + 0.034 * f, 0.082 * f + 0.034 * sin(x * 5 - v * 2))
    else {
      const side = Math.abs(v),
        drop = Math.max(0, side - 0.37)
      const bump = Math.exp(-((x - 0.48) ** 2) * 6) * 0.21 + 0.08
      p.setXYZ(
        i,
        x,
        0.034 * f + cos(3.41 * Math.min(0.46, side)) * bump - drop * 0.88,
        Math.sign(v) * (Math.min(side, 0.41) + 0.06 * drop + 0.027 * f),
      )
    }
  }
  g.computeVertexNormals()
  return g
}

function bathWater() {
  const time = { value: 0 },
    impact = { value: 0 }
  const mat = new T.ShaderMaterial({
    uniforms: { time, impact },
    vertexShader: `varying vec3 p;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p;uniform float time,impact;
 void main(){
 vec2 x=p.xz;
 float radius=length(x-vec2(17.7,28.17));
 float wave=impact*sin(29.*radius-time*15.)*exp(-1.15*radius);
 vec2 slope=vec2(sin(x.y*14.+time)+.65*sin(x.x*9.-time*1.7),sin(x.x*26.+x.y*11.-time*.71)+cos(time*.7-x.y*7.));
 vec3 n=normalize(vec3(slope.x*.029+wave*.23,1.,slope.y*.022+wave*.18));
 vec3 v=normalize(cameraPosition-p);
 vec3 r=reflect(-v,n);
 vec2 ceiling=x+3.26*r.xz/max(.12,r.y);
 float lamp=exp(-abs(ceiling.x-16.)*1.65-abs(ceiling.y-27.1)*2.);
 float rim=pow(1.-max(0.,dot(n,v)),3.);
 float line=pow(.5+.5*sin(ceiling.x*4.4),19.);
 vec3 wet=mix(vec3(.002,.009,.009),vec3(.047,.097,.109),rim);
 wet+=vec3(.31,.61,.57)*(lamp+line*.044+.056*abs(wave));
 gl_FragColor=vec4(wet,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  return { mat, time, impact }
}

export function clinicWing(scene, maps, clinic, outfit, { halo, sign, dark, relay }) {
  const root = group(scene),
    rooms = [group(root), group(root), group(root)]
  const b = new Batch(),
    box = b.box.bind(b),
    cyl = b.cyl.bind(b)
  const tiled = lit(clinic[1], { bumpMap: clinic[1], bumpScale: 0.009, shininess: 62, specular: 0x585956 })
  const plaster = lit(clinic[3], { bumpMap: clinic[3], bumpScale: 0.016 })
  const archive = lit(clinic[0], {
    bumpMap: clinic[0],
    bumpScale: 0.006,
    emissiveMap: clinic[0],
    emissive: 0x3e3021,
  })
  const stone = lit(maps[2])
  const steel = lit(maps[1], { shininess: 55, specular: 0x515457 })
  const enamel = lit(outfit.patrol[1], { shininess: 66, specular: 0x464e52 })
  const paper = lit(maps[3], { side: T.DoubleSide })
  const cotton = lit(outfit.patrol[2], { side: T.DoubleSide, bumpMap: outfit.patrol[2], bumpScale: 0.004 })
  const xrays = neon(clinic[2]),
    light = neon(),
    matte = lit()
  const shadow = (x, z, w, d) => b.add(dark, 0, new T.PlaneGeometry(w, d), x, 0.019, z, -H)
  const wire = (points, r = 0.014, m = steel, c = 0x645950) =>
    b.add(m, c, new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), 18, r, 6), 0, 0, 0)
  const glow = (i, ...v) => rooms[i].add(halo(...v))
  const tint = [0xffb15b, 0xc1e2ff, 0x6af2da]
  // Keep the shell visible through the doors. Each interior has separate batches.
  for (let i = 0; i < 3; i++) {
    const x = -2.5 + 9 * i
    box(i ? tiled : stone, i ? 0x888579 : 0x99795c, x, -0.11, 27, 9, 0.22, 12, 0, 1.92)
    box(plaster, 0x6c7274, x, 5.1, 27, 9, 0.2, 12, 0, 2.79)
    box(plaster, W, x, 2.5, 33.16, 9, 5, 0.32, 0, 2.77)
    box(i ? tiled : plaster, W, x, 1.32, 32.97, 9, 2.64, 0.1, 0, 2.01)
    for (const y of [0.13, 2.66, 4.54]) box(steel, W, x, y, 32.85, 9, 0.145, 0.13, 0, 0.63)
    for (const z of [22.76, 26.36, 30.8]) {
      box(steel, 0xa89783, x, 4.83, z, 9, 0.34, 0.21, 0, 0.88)
      for (const side of [-1, 1])
        box(steel, 0x978677, x + side * 3.9, 4.47, z, 0.157, 1.4, 0.167, 0, 0.82, side * -0.76)
    }
    for (let j = 0; j < 5; j++) {
      const X = x + 1.21 + j * 0.29
      cyl(steel, j % 2 ? 0xc7b8aa : 0x985f4e, X, 4.52, 27, 0.058 + j * 0.012, 11.94, H, 0, 9)
      for (const z of [22.6, 26.3, 30.7])
        cyl(enamel, 0x9d9889, X, 4.52, z, 0.094 + j * 0.012, 0.103, H, 0, 10)
    }
    for (let j = 0; j < 4; j++) {
      wire(
        [
          [x - 4, 4.84, 22.76],
          [x - 2.2, 3.69 + 0.2 * j, 23.3 + j],
          [x + 0.41, 4.2, 26.36],
          [x + 1.77, 3.54 + 0.12 * j, 29.4 + j * 0.35],
          [x + 3.2, 4.73, 30.8],
        ],
        0.017,
      )
    }
    for (let j = 0; j < 83; j++) {
      const X = x + 4.27 * sin(j * 458.73 + i),
        z = 27 + 5.74 * cos(j * 37.79 + i)
      const loose = j % 4 === 0 || (!i && j % 2)
      box(
        loose ? paper : plaster,
        loose ? 0xf4eac9 : 0x898074,
        X,
        0.012 + 0.007 * sin(j),
        z,
        loose ? 0.2 : 0.05 + 0.079 * sin(j) ** 2,
        0.007,
        loose ? 0.28 : 0.088,
        j * 7.7,
        0.38,
        j * 0.001,
      )
    }
    if (i !== 1) {
      const Z = i ? 27.1 : 28.2
      const X = i ? 16 : -0.74
      for (const dir of [-1, 1]) cyl(steel, W, X + dir * 0.73, 4.59, Z, 0.016, 0.83)
      box(enamel, 0x858580, X, 4.18, Z, 2.21, 0.2, 0.45, 0, 0.86)
      for (const a of [-1, 1]) cyl(light, tint[i], X, 4.055, Z + 0.114 * a, 0.047, 2, 0, H)
      for (let k = -4; k <= 4; k++) box(steel, W, X + k * 0.226, 4.015, Z, 0.013, 0.025, 0.49)
      glow(i, X, 3.96, Z, 3.88, tint[i], 0.44)
    }
  }
  for (const [x, z, w, d] of [...partitions, [-7.17, 27, 0.34, 12], [20.17, 27, 0.34, 12]]) {
    box(plaster, W, x, 2.5, z, w, 5, d, 0, 2.81)
    box(x === -7.17 ? plaster : tiled, W, x, 1.31, z, w + 0.046, 2.62, d, 0, 1.82)
    for (const y of [0.13, 2.66, 4.54]) box(steel, W, x, y, z, w + 0.118, 0.128, d + 0.04, 0, 0.62)
  }
  for (const [x, z, left, right] of [
    [2, 29, 'MEDICAL RECORDS', 'THEATRE  9'],
    [11, 24.85, 'THEATRE  9', 'HYDROTHERAPY'],
  ]) {
    box(steel, W, x, 4.1, z, 0.41, 1.8, 2.72, 0, 0.76)
    for (const k of [-1, 1]) {
      box(enamel, W, x, 1.6, z + 1.33 * k, 0.52, 3.2, 0.153, 0, 0.61)
      box(light, 0xffb858, x, 2.88, z + 1.33 * k, 0.54, 0.21, 0.158)
      sign(k === 1 ? left : right, x + 0.29 * k, 3.61, z, 2.67, 0.5, H * k, '#cbf0e2')
    }
  }
  b.build(root)
  // Records. Shelf lips, loose binders, a tray of records on a wheeled desk.
  for (const [x, z] of shelves) {
    shadow(x, z, 6, 2.7)
    box(steel, 0x877a68, x, 1.5, z, 3.44, 3, 0.73, 0, 1.35)
    for (const a of [-1, 1]) {
      for (const k of [-1, 1])
        box(archive, W, x + 0.834 * k, 1.52, z + 0.37 * a, 1.644, 2.77, 0.036, a < 0 ? PI : 0)
      for (let j = -1; j <= 1; j++) box(enamel, 0x938573, x + 1.68 * j, 1.54, z + 0.4 * a, 0.052, 2.89, 0.096)
      for (let j = 0; j < 11; j++) {
        const X = x + 1.46 * sin(j * 17 + z),
          Y = 2.92 - (j % 2) * 0.15
        box(
          paper,
          j % 2 ? 0x8e6542 : 0xafa178,
          X,
          Y,
          z + 0.31 * a,
          0.176,
          0.08,
          0.31,
          0.13 * cos(j),
          0.5,
          0.13 * sin(j),
        )
      }
    }
  }
  for (const a of [-1, 1]) {
    box(enamel, W, -0.5 + a * 0.55, 0.58, 30.68, 1.06, 1.1, 0.76, 0, 0.67)
    for (let j = 0; j < 4; j++) {
      const x = -0.5 + a * 0.55,
        y = 0.211 + 0.259 * j,
        z = 30.24 - (j === 2 && a > 0 ? 0.162 : 0)
      box(steel, 0x928567, x, y, z, 1, 0.232, 0.25, 0, 0.51)
      box(matte, 0xb5a17a, x, y, z - 0.138, 0.32, 0.036, 0.052)
      box(paper, W, x + 0.335, y, z - 0.128, 0.157, 0.081, 0.008)
    }
  }
  shadow(-0.5, 30.68, 4, 2.85)
  // A real opening through the archive desk with a hinged cover.
  for (const a of [-1, 1]) {
    box(steel, W, -0.5 + 0.79 * a, 1.16, 30.68, 0.727, 0.082, 0.99, 0, 0.87)
    box(steel, W, -0.5, 1.16, 30.68 + 0.43 * a, 0.86, 0.082, 0.13, 0, 0.87)
  }
  box(matte, 0x090705, -0.5, 1.125, 30.68, 0.86, 0.032, 0.76)

  for (let j = 0; j < 21; j++)
    box(paper, W, -1.23 + 0.054 * sin(j), 1.21 + j * 0.007, 30.55, 0.38, 0.007, 0.26, 0.072 * j)
  sign('PATIENT   ARCHIVE', -0.53, 3.41, 32.71, 2.79, 0.48, PI)
  b.build(rooms[0])
  const cover = group(rooms[0], -0.5, 1.165, 31.046)
  box(steel, W, 0, 0, -0.365, 0.85, 0.076, 0.73, 0, 0.76)
  box(matte, 0xb49a65, 0, 0.052, -0.58, 0.19, 0.03, 0.039)
  b.build(cover)
  const sheets = new T.InstancedMesh(
    new T.PlaneGeometry(0.177, 0.245),
    new T.MeshPhongMaterial({ color: 0xae9c81, side: T.DoubleSide }),
    24,
  )
  sheets.frustumCulled = false
  rooms[0].add(sheets)
  // Theatre 9. Deep reflector bowls hang on a pivot, with an articulated arm.
  const lamp = group(rooms[1], 6.64, 3.46, 28.7)
  cyl(steel, W, 6.64, 4.61, 26.77, 0.131, 0.83)
  cyl(enamel, W, 6.64, 4.22, 27.74, 0.098, 2, H)
  cyl(steel, W, 6.64, 3.88, 28.7, 0.087, 0.84)
  wire(
    [
      [6.48, 4.34, 26.37],
      [6.21, 3.85, 27.54],
      [6.21, 3.86, 28.45],
      [6.64, 3.41, 28.71],
    ],
    0.036,
  )
  // Radiographs on a bank of yellowed, backlit glass.
  box(steel, W, 6.6, 0.54, 32.49, 4.94, 1.08, 0.83, 0, 1.1)
  box(plaster, W, 6.6, 1.09, 32.49, 5.12, 0.08, 0.93, 0, 1)
  for (let j = -1; j <= 1; j++) {
    const x = 6.6 + j * 1.7
    box(enamel, W, x, 2.21, 32.79, 1.71, 1.77, 0.19, 0, 1)
    box(xrays, j === -1 ? 0x4c595c : W, x, 2.21, 32.68, 1.62, 1.68, 0.04, PI, 0, j === -1 ? 0.046 : 0)
    box(light, 0xf9d599, x + 0.67, 1.366, 32.635, 0.096, 0.035, 0.043)
    for (let k = -1; k <= 1; k++) {
      box(steel, 0xb1b7aa, x + k * 0.52, 0.54, 32.03, 0.5, 0.92, 0.089, 0, 0.54)
      box(matte, 0x91897a, x + k * 0.52, 0.87, 31.97, 0.23, 0.047, 0.049)
    }
  }
  for (let j = 0; j < 16; j++) {
    const x = 6.58 + 2.14 * sin(j * 13.21),
      h = 0.092 + 0.076 * sin(j) ** 2
    cyl(
      j % 2 ? steel : matte,
      j % 2 ? 0xadafa7 : 0x704b2b,
      x,
      1.13 + h * 0.5,
      32.29 + 0.16 * cos(j),
      0.048,
      h,
    )
    cyl(enamel, W, x, 1.14 + h, 32.29 + 0.16 * cos(j), 0.034, 0.04)
  }
  sign('THEATRE  9', 6.64, 3.62, 32.68, 2.35, 0.44, PI, '#a9e8ea')
  // Surgical couch and gathered privacy curtains.
  for (const a of [-1, 1]) {
    for (const d of [-1, 1]) {
      const x = 6.64 + 0.85 * a,
        z = 28.7 + 0.34 * d
      cyl(enamel, W, x, 0.55, z, 0.046, 0.78)
      cyl(matte, 0x2c2823, x, 0.126, z, 0.116, 0.08, H)
      cyl(steel, W, x, 0.126, z, 0.063, 0.094, H)
    }
    cyl(steel, W, 6.64, 0.37, 28.7 + a * 0.34, 0.043, 1.75, 0, H)
    const x = 6.64 + a * 3.27
    b.add(cotton, 0xc3cec4, linen(2.78, 2.89, true), x, 1.93, 21.67, 0, 0)
    cyl(steel, W, x, 3.5, 21.67, 0.032, 3, 0, H)
    for (let j = -4; j <= 4; j++)
      b.add(steel, W, new T.TorusGeometry(0.086, 0.012, 4, 10), x + 0.301 * j, 3.45, 21.67, 0, H)
  }
  shadow(6.64, 28.7, 4, 3)
  box(steel, W, 6.64, 0.86, 28.7, 2.32, 0.108, 0.91, 0, 0.79)
  box(enamel, 0x858b80, 6.64, 0.966, 28.7, 2.23, 0.112, 0.874, 0, 0.78)
  b.add(cotton, 0xb8ada4, linen(2.27, 1.79), 6.64, 1.021, 28.7)
  b.build(rooms[1])
  b.add(enamel, 0xb6b6af, new T.CylinderGeometry(0.428, 0.74, 0.31, 40), 0, 0, 0)
  cyl(steel, W, 0, -0.16, 0, 0.76, 0.075, 0, 0, 40)
  for (let j = 0; j < 8; j++) {
    const x = 0.495 * sin((j * PI) / 4),
      z = 0.495 * cos((j * PI) / 4)
    cyl(enamel, 0x908f87, x, -0.207, z, 0.18, 0.048)
    cyl(light, j === 4 || j === 7 ? 0x343f40 : 0xd7f0ef, x, -0.234, z, 0.156, 0.021, 0, 0, 20)
    b.add(steel, W, new T.TorusGeometry(0.146, 0.01, 6, 20), x, -0.249, z, H)
    cyl(matte, 0x292e29, x, -0.255, z, 0.056, 0.024)
  }
  cyl(steel, W, 0, -0.29, 0, 0.069, 0.24)
  cyl(enamel, W, 0, -0.43, 0, 0.16, 0.062)
  b.build(lamp)
  glow(1, 6.64, 3.05, 28.69, 3.6, 0xbbe9ff, 0.48)

  // Hydrotherapy. Two tiled plunge tanks with recessed steps and corroded rails.
  const water = bathWater()
  for (const [x, z] of baths) {
    shadow(x, z, 3.9, 5.43)
    for (const a of [-1, 1]) {
      for (const [X, Z, w, d] of [
        [x + 0.85 * a, z, 0.187, 3.5],
        [x, z + 1.66 * a, 1.61, 0.18],
      ]) {
        box(tiled, W, X, 0.473, Z, w, 0.946, d, 0, 1.09)
        box(plaster, 0xc9beb4, X, 0.974, Z, w + 0.06, 0.09, d + 0.046, 0, 0.85)
      }
      wire(
        [
          [x + a * 0.68, 0.96, z - 0.97],
          [x + a * 0.68, 1.39, z - 0.97],
          [x + a * 0.68, 1.42, z + 0.96],
          [x + a * 0.68, 0.96, z + 1.02],
        ],
        0.034,
        enamel,
        W,
      )
      cyl(steel, 0x9a887b, x + a * 0.7, 2.24, 32.69, 0.085, 4.46)
      for (let j = 0; j < 5; j++) cyl(enamel, W, x + a * 0.7, 0.5 + j * 0.89, 32.69, 0.121, 0.082)
      cyl(enamel, W, x + a * 0.7, 1.66, 32.49, 0.049, 0.49, H)
      b.add(steel, 0xec4128, new T.TorusGeometry(0.157, 0.024, 6, 20), x + a * 0.7, 1.66, 32.22)
      for (let j = 0; j < 3; j++)
        cyl(steel, 0xca5c44, x + a * 0.7, 1.66, 32.22, 0.013, 0.31, 0, (j * PI) / 3, 7)
    }
    const surface = mesh(rooms[2], new T.PlaneGeometry(1.62, 3.2), water.mat, x, 0.875, z)
    surface.rotation.x = -H
    wire(
      [
        [x, 4.81, 30.61],
        [x, 3.2, 30.45],
        [x, 3.14, 29.46],
      ],
      0.047,
      enamel,
      W,
    )
    b.add(steel, W, new T.CylinderGeometry(0.085, 0.222, 0.103, 20), x, 3.05, 29.46)
    cyl(matte, 0x272520, x, 2.983, 29.46, 0.2, 0.03)
    for (let j = 0; j < 16; j++)
      cyl(steel, W, x + 0.142 * sin(j * 0.393), 2.961, 29.46 + 0.142 * cos(j * 0.393), 0.012, 0.027, 0, 0, 6)
    glow(2, x, 1.049, z, 1.9, 0x91ffe4, 0.119)
  }
  for (let j = 0; j < 3; j++) {
    const y = 2.58 + j * 0.34
    cyl(steel, W, 15.5, y, 32.5, 0.082, 8.97, 0, H)
    for (let k = 0; k < 9; k++) cyl(enamel, W, 11.64 + k, y, 32.49, 0.121, 0.072, 0, H)
  }
  sign('BATHS   /   03', 15.68, 3.81, 32.65, 2.35, 0.46, PI, '#c6f7d7')
  b.build(rooms[2])
  const spray = new T.InstancedMesh(
    new T.SphereGeometry(1, 5, 4),
    new T.MeshPhongMaterial({ color: 0x7daba8, emissive: 0x254c54, shininess: 90 }),
    76,
  )
  spray.frustumCulled = false
  rooms[2].add(spray)
  const chart = texture(256, 320, (c) => {
    c.fillStyle = '#eaba64'
    c.fillRect(0, 0, 256, 320)
    c.fillStyle = '#f1dfba'
    c.fillRect(14, 14, 228, 292)
    c.fillStyle = '#33302a'
    c.font = 'bold 31px monospace'
    c.fillText('ASHFORD', 29, 64)
    c.font = 'bold 18px monospace'
    c.fillText('PATIENT RECORD', 30, 96)
    for (let i = 0; i < 16; i++) c.fillRect(29, 112 + i * 11, 98 + ((i * 31) % 90), 2)
    c.fillStyle = '#ac2e16'
    c.fillRect(181, 33, 40, 12)
    c.fillRect(195, 19, 12, 40)
  })
  sheets.material.map = chart
  const fileMat = neon(chart)
  const pickups = files.map(({ x, z }, i) => {
    const g = group(rooms[i], x, 1.11, z)
    box(matte, 0x664129, 0, 0, 0, 0.301, 0.394, 0.034)
    box(fileMat, W, 0, 0, 0, 0.284, 0.37, 0.037)
    box(light, 0xff9a29, 0.076, 0.193, 0, 0.14, 0.068, 0.028)
    box(steel, W, 0, 0.162, 0, 0.114, 0.036, 0.051)
    b.build(g)
    const gleam = halo(0, 0, 0, 1.1, 0xff7811, 0.7)
    g.add(gleam)
    return g
  })
  const temp = new T.Object3D()
  root.visible = false
  const lights = [
    [-0.74, 3.71, 28.2],
    [6.64, 2.91, 28.7],
    [16, 3.85, 27.1],
  ]
  return (s) => {
    const t = s.time
    const visible = s.p.z > 10 && s.p.x > -10
    root.visible = visible
    const near = s.p.z > 18.5 && s.p.x > -7
    if (!near) {
      relay.position.set(0, 3, -13)
      relay.color.setHex(0x78ffe6)
    }
    if (!visible) return
    const active = clinicIndex(s.p.z <= 21 ? { x: s.p.x, z: 22 } : s.p)
    const event = s.roomShock,
      which = (event?.index ?? -1) - 6
    const dt = which >= 0 ? event.age - event.hit : -1
    const force = dt < 0 ? 0 : Math.exp(-3 * dt)
    for (let i = 0; i < 3; i++) {
      rooms[i].visible = Math.abs(s.p.x + 2.5 - 9 * i) < 14
      const g = pickups[i]
      g.visible = !s.files.includes(i)
      g.position.y = 1.18 + 0.057 * sin(2 * t + i)
      g.rotation.y = i + 1.39 * t
    }
    if (near) {
      relay.position.set(...lights[active])
      relay.color.setHex(tint[active])
      const surge = which === active ? force : 0
      relay.intensity = (s.dark > 0 ? 0.52 : [16, 13, 18][active] * (1 - 0.81 * s.dread)) + surge * 26
    }
    xrays.color.setScalar(which === 1 && dt < 0 ? 0.041 : 0.66 + force * 0.28)
    lamp.rotation.set(
      0.23 + 0.062 * sin(t * 1.41),
      0.11 * sin(0.75 * t),
      -0.28 + (which === 1 ? force * 0.93 * sin(dt * 15) : 0),
    )
    water.time.value = t
    water.impact.value = which === 2 ? Math.min(1, force * 4) : 0
    // A directed gust of paper and a fan of droplets share the event clock
    // with the actor and sound. The trajectory is independent of frame rate.
    cover.rotation.x =
      which === 0
        ? 1.84 * smooth(dt, -0.17, 0.075) * (1 - smooth(dt, 1.49, 2.08)) + 0.048 * force * sin(dt * 37)
        : 0
    sheets.visible = which === 0 && dt >= 0 && dt < 2.38
    if (sheets.visible) {
      temp.scale.setScalar(1)
      for (let i = 0; i < sheets.count; i++) {
        const time = Math.max(0, dt - i * 0.006),
          flight = Math.min(1.7, time)
        const y = 1.27 + (1.68 + sin(i * 78)) * flight - 2.34 * flight * flight
        const drift = Math.min(flight, 1.27 + 0.25 * sin(i))
        temp.position.set(
          -0.5 + (i % 2 ? -1 : 1) * (0.29 + drift * (0.6 + 1.32 * Math.abs(sin(i * 44.7)))),
          Math.max(0.038, y),
          30.5 - (1.8 + 0.96 * cos(i)) * drift,
        )
        const curl = smooth(y, 0.04, 0.46)
        temp.rotation.set(H + sin(time * 11 + i) * curl, cos(i + time * 5) * curl, i + drift * 5)
        temp.updateMatrix()
        sheets.setMatrixAt(i, temp.matrix)
      }
      sheets.instanceMatrix.needsUpdate = true
    }
    spray.visible = which === 2 && dt >= 0 && dt < 1.14
    if (spray.visible) {
      for (let i = 0; i < spray.count; i++) {
        const angle = i * 2.4,
          time = Math.max(0, dt - 0.0026 * i)
        const v = 2.82 + 1.57 * sin(i * 49.8),
          r = 0.18 + time * (1.54 + 0.77 * cos(i * 4.2))
        const y = 0.861 + time * v - 4.9 * time * time
        temp.position.set(17.7 + r * cos(angle), y, 28.17 + r * sin(angle))
        temp.scale.set(0.013, 0.026 + 0.014 * Math.abs(v - 9.8 * time), 0.013)
        temp.rotation.set(sin(angle) * 0.48, 0, -cos(angle) * 0.48)
        if (y < 0.873) temp.scale.setScalar(0)
        temp.updateMatrix()
        spray.setMatrixAt(i, temp.matrix)
      }
      spray.instanceMatrix.needsUpdate = true
    }
  }
}
