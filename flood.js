import * as T from './assets/three.module.min.js'
import { Batch, group, lit, mesh, neon, gradient, V } from './geometry.js'
import { floodWalls, floodDoors, valves, floodIndex } from './flood-plan.js'

const { sin, cos, exp, PI, abs } = Math,
  H = PI / 2,
  smooth = T.MathUtils.smoothstep
const centers = [-11.42, -18.68, -25.46],
  colors = [0x96f7db, 0xff8e48, 0x8ac6ff]
const W = 0xffffff,
  black = 0x262829

// A thin film above the floor. Each eye traces the actual tube positions
// through a normal perturbed by droplets, the last step and a pressure wave.
function water(map, noise) {
  const mat = lit(map, { bumpMap: map, bumpScale: 0.004, shininess: 61, specular: 0x536369 })
  const surge = { value: new T.Vector4() },
    heel = { value: new T.Vector4() },
    energy = { value: V() }
  mat.customProgramCacheKey = () => 'intake-pools'
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { surge, heel, energy, scaleMap: { value: noise } })
    s.vertexShader =
      'varying vec3 basin;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 basin=(modelMatrix*vec4(position,1.)).xyz;
 `,
      )
    s.fragmentShader =
      `
 varying vec3 basin;
 uniform sampler2D scaleMap;
 uniform vec4 surge,heel;
 uniform vec3 energy;
 vec2 ringWave(vec2 d,float age){
 float r=length(d);
 float crest=r-age*2.12;
 return d/max(.025,r)*exp(-abs(crest)*4.3-age*1.85)*sin(crest*31.);
 }
 ` +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 vec2 loc=basin.xz;
 float t=heel.w;
 vec2 shift=texture2D(scaleMap,loc*.194).rg;
 vec2 eddy=ringWave(loc-heel.xy,heel.z)*.17+ringWave(loc-surge.xy,surge.z)*.38;
 vec2 drip=fract(loc*.58)-.5;
 eddy+=.038*ringWave(drip,fract(t*.65+sin(dot(floor(loc*.58),vec2(12.,7.)))));
 eddy+=.012*sin(loc.yx*10.3+shift*3.1+t*1.27);
 vec3 view=normalize(basin-cameraPosition);
 vec3 r=reflect(view,normalize(vec3(eddy.x,1.,eddy.y)));
 vec2 hit=loc+r.xz*3.69/max(.055,r.y);
 float streak=exp(-max(0.,abs(hit.y+14.04)-1.01)*1.98);
 vec3 beams=vec3(.31,.82,.69)*energy.x*exp(-abs(hit.x+11.42)*4.);
 beams+=vec3(1.,.25,.039)*energy.y*exp(-abs(hit.x+18.68)*4.);
 beams+=vec3(.22,.48,.9)*energy.z*exp(-abs(hit.x+25.46)*4.);
 float pool=mix(smoothstep(.004,.139,shift.g)*.32,.93,surge.w);
 float angle=.31+pow(1.-abs(view.y),3.);
 // Reflect the edge of the tile wall, the pipe rack and the dark
 // silhouettes at floor level. Distortion uses one shared water normal.
 float wallZ=r.z<0.?-17.96:-10.13;
 float run=(wallZ-loc.y)/(sign(r.z)*max(.001,abs(r.z))+.00001);
 vec2 wall=vec2(loc.x+r.x*run,run*r.y);
 vec3 reflection=texture2D(map,wall*.39).rgb;
 float horizontal=abs(mod(wall.y-3.154,.26)-.13);
 float pipe=1.-smoothstep(.081,.128,horizontal);
 reflection*=1.-.83*pipe*step(3.1,wall.y);
 float x=loc.x< -22.?-25.46:loc.x< -15.8?-18.68:-11.42;
 vec3 lampColor=x< -22.?vec3(.23,.46,.88)*energy.z:x< -15.8?vec3(.98,.26,.061)*energy.y:vec3(.32,.82,.63)*energy.x;
 float lightPath=abs(loc.x-x+.46*r.x)+abs(eddy.x)*3.;
 float trail=exp(-2.19*lightPath)*(.23+.77*smoothstep(.07,.28,shift.x));
 float occlusion=smoothstep(.0,.93,min(abs(loc.y+17.84),abs(loc.y+10.13)));
 outgoingLight*=mix(.38,1.,occlusion)*(1.-.52*pool);
 outgoingLight+=pool*angle*lampColor*(.23*trail+.12*reflection*occlusion*(1.-smoothstep(3.4,4.51,wall.y)));
 outgoingLight+=pool*((beams*streak+.09*length(eddy))*angle+vec3(.006,.013,.016));
 #include <opaque_fragment>
 `,
      )
  }
  return { mat, surge, heel, energy }
}

export function floodWing(world, maps, outfit, { sign, relay }) {
  const shell = group(world),
    bays = centers.map(() => group(shell))
  const [tile, iron, web, finish] = outfit.flood
  const ceramic = lit(tile, { specular: 0x484d48, bumpMap: tile, bumpScale: 0.014, shininess: 31 })
  const steel = lit(iron, { specular: 0x424447, bumpMap: iron, bumpScale: 0.012, shininess: 49 })
  const oxidized = lit(finish, { bumpMap: finish, bumpScale: 0.007, shininess: 63, specular: 0x6d655f })
  const paint = lit(null, { bumpMap: iron, bumpScale: 0.015, specular: 0x352d27, shininess: 29 })
  const fabric = lit(web, {
    side: T.DoubleSide,
    bumpMap: iron,
    bumpScale: 0.003,
    shininess: 39,
    specular: 0x415258,
  })
  const b = new Batch(),
    box = b.box.bind(b),
    cyl = b.cyl.bind(b)
  const rim = (m, c, x, y, z, r, d = 0.018, rx = 0) =>
    b.add(m, c, new T.TorusGeometry(r, d, 6, 32), x, y, z, rx)
  const pipe = (points, r, material = steel, c = W) =>
    b.add(
      material,
      c,
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), 22, r, 8, false),
      0,
      0,
      0,
    )
  const floor = water(tile, iron),
    lights = centers.map(() => neon()),
    valv = [],
    mist = []
  const glowMap = gradient()
  function haze(root, x, y, z, w, h, c, o, i) {
    const g = new T.Sprite(
      new T.SpriteMaterial({
        map: glowMap,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        color: c,
        opacity: o,
      }),
    )
    g.scale.set(w, h, 1)
    g.position.set(x, y, z)
    root.add(g)
    mist.push([g, o, i])
    return g
  }
  // Outside walls, doorway sills and kick plates, including both connections
  // to the existing station. Keep the paid north gate sealed to the east.
  for (const [x, z, w, d, h] of [
    ...floodWalls,
    [-18, -18.13, 22, 0.26, 5],
    [-29.12, -14, 0.24, 8, 5],
    [-7.29, -14, 0.28, 8, 5],
  ]) {
    const side = w < d
    box(ceramic, 0xaaa9a2, x, h / 2, z, w, h, d, 0, 2.62)
    for (const y of [0.14, 1.46, 3.72])
      box(steel, W, x, y, z, w + (side ? 0.07 : 0), y === 0.14 ? 0.28 : 0.112, d + (side ? 0 : 0.07), 0, 1.61)
    if (z === -18.13)
      for (let k = 0; k < 12; k++) box(oxidized, 0x96918b, -28.6 + 1.8 * k, 2.18, -17.95, 0.064, 4.36, 0.095)
  }
  for (const [x, z, a, label, back] of floodDoors) {
    box(steel, W, x, 4, z, 2.42, 2.24, 0.35, a, 1.48)
    for (const dir of [-1, 1]) {
      const xx = x + dir * 1.159 * cos(a),
        zz = z - dir * 1.159 * sin(a)
      box(steel, W, xx, 1.46, zz, 0.129, 2.92, 0.43, a, 0.89)
      for (let j = 0; j < 7; j++)
        box(paint, j % 2 ? 0xc8892e : black, xx, 0.15 + j * 0.19, zz, 0.145, 0.193, 0.446, a)
      sign(
        dir > 0 ? label : back,
        x + 0.236 * dir * sin(a),
        3.13,
        z + 0.236 * dir * cos(a),
        2.14,
        0.359,
        dir > 0 ? a : a + PI,
        dir > 0 ? '#a6ebdb' : '#e2dfc9',
      )
    }
    box(oxidized, 0xd5b478, x, 0.009, z, 2.19, 0.018, 0.36, a)
  }
  box(floor.mat, 0x737965, -18.21, -0.063, -14, 21.6, 0.134, 8, 0, 2.51)
  box(oxidized, W, -18.21, 4.95, -14, 21.7, 0.24, 8, 0, 2.6)
  b.build(shell)

  for (const [i, x] of centers.entries()) {
    const root = bays[i],
      lamp = lights[i]
    for (let j = 0; j < 4; j++) {
      const z = -10.62 - j * 2
      box(steel, W, x, 4.55, z, i ? 7 : 8.69, 0.39, 0.136, 0, 1.3)
      for (const y of [4.38, 4.745]) box(oxidized, 0x98978c, x, y, z, i ? 7 : 8.69, 0.049, 0.29)
    }
    for (let j = 0; j < 4; j++) {
      const y = 3.3 + j * 0.26
      cyl(j % 2 ? steel : oxidized, j % 2 ? W : 0x98877b, x, y, -17.65, 0.112, i ? 7 : 8.58, 0, H)
      for (const side of [-1, 0, 1]) cyl(oxidized, 0xd39b63, x + side * 2.17, y, -17.65, 0.155, 0.084, 0, H)
    }
    for (let k = 0; k < 3; k++) {
      const side = k === 1 ? 1 : -1
      pipe(
        [
          [x + side * 2.5, 4.63, -16.2 + k],
          [x + side * 2.32, 3.87 - k * 0.14, -14.51],
          [x + side * 1.24, 3.29 - k * 0.32, -13.91],
          [x + 0.072, 4.64, -11.25],
        ],
        0.019,
        paint,
        black,
      )
    }
    for (const side of [-1, 1]) {
      cyl(oxidized, 0xbbaca0, x, 4.18, -14.04 + side * 0.87, 0.026, 1.03)
      cyl(lamp, colors[i], x + side * 0.082, 3.707, -14.04, 0.038, 2.19, H)
      cyl(steel, 0xb8a387, x + side * 2.4, 4.27, -14, 0.134, 7.92, H)
    }
    box(steel, W, x, 3.813, -14.04, 0.37, 0.124, 2.36, 0, 0.93)
    for (let k = 0; k < 6; k++) box(oxidized, W, x, 3.67, -15.06 + k * 0.407, 0.31, 0.022, 0.032)
    haze(root, x, 3.65, -14.04, 3.96, 1.3, colors[i], 0.32, i)
    haze(root, x, 1.26, -14.98, 5.25, 4.5, colors[i], 0.069, i)
    const width = i === 0 ? 3.5 : 2.59
    for (let j = 0; j < 2; j++) {
      const mx = x + (j ? 1 : -1) * width * 0.59
      box(oxidized, black, mx, 0.013, -13.96, 0.31, 0.013, 7.66, 0, 0.54)
      for (let k = 0; k < 52; k++) box(steel, 0x94836d, mx, 0.023, -17.64 + k * 0.144, 0.317, 0.017, 0.049)
    }
    for (let k = 0; k < 42; k++) {
      const xx = x + sin(k * 32.65 + i) * width * 0.82,
        z = -14.02 + cos(86.89 * k + i) * 3.46
      box(
        k % 3 ? ceramic : steel,
        0x928477,
        xx,
        0.018,
        z,
        0.04 + 0.11 * abs(cos(k)),
        0.027,
        0.062 + 0.09 * abs(sin(k)),
        k * 8.8,
        0.77,
        (0.088 * k) % 0.21,
      )
    }
    b.build(root)
  }
  // Water-stained shower stalls with corrugated curtains sliding on brass rings.
  const curtains = []
  for (const dx of [-2.43, -0.81, 0.81, 2.43]) {
    box(steel, W, -11.42 + dx, 1.37, -17.18, 0.07, 2.74, 1.62, 0, 0.98)
    cyl(oxidized, W, -11.42 + dx, 1.35, -16.38, 0.047, 2.7)
  }
  cyl(oxidized, W, -11.42, 2.69, -16.36, 0.04, 5.12, 0, H)
  for (let j = -1; j <= 1; j++) {
    const x = -11.42 + j * 1.62
    pipe(
      [
        [x, 0.38, -17.83],
        [x, 1.47, -17.83],
        [x, 2.48, -17.81],
        [x, 2.49, -17.44],
        [x, 2.33, -17.32],
      ],
      0.033,
    )
    cyl(steel, W, x, 2.33, -17.32, 0.159, 0.073)
    rim(oxidized, 0xd19161, x, 1.07, -17.69, 0.139)
    b.build(bays[0])
    for (const a of [-1, 1]) {
      const sheet = group(bays[0], x + a * 0.78, 2.56, -16.34)
      const geo = new T.PlaneGeometry(0.79, 2.29, 34, 12)
      const p = geo.attributes.position
      for (let k = 0; k < p.count; k++) {
        const u = 0.5 + p.getX(k) / 0.79,
          v = 1.145 - p.getY(k)
        p.setXYZ(
          k,
          -a * u * 0.8,
          -v + 0.056 * sin(18 * u) * v * v * 0.18,
          0.061 * sin(32 * u + 0.54 * v) + 0.021 * cos(v * 5 + u * 9),
        )
      }
      geo.computeVertexNormals()
      mesh(sheet, geo, fabric)
      for (let k = 0; k < 5; k++) rim(oxidized, 0xd3bc84, -a * (0.077 + k * 0.156), 0.068, 0, 0.082, 0.011, 0)
      b.build(sheet)
      curtains.push([sheet, j, a])
    }
  }
  box(steel, W, -8.01, 0.531, -12.41, 1.14, 1.06, 3.92, 0, 1.84)
  for (let j = 0; j < 3; j++) {
    const z = -11.1 - 1.29 * j
    b.ball(ceramic, 0xb7b3aa, -8.04, 1.09, z, 0.463, 0.141, 0.493)
    box(oxidized, W, -7.52, 1.99, z, 0.067, 1.46, 1.07, 0, 1.036)
    for (let k = 0; k < 3; k++)
      box(paint, black, -7.582, 1.91, z + 0.18 * sin(k), 0.026, 1.22, 0.012, 0, 0, 0, 0.17 * k)
  }
  b.build(bays[0])
  // Maintenance chart and the last recorded level, above the flood line.
  sign('KEEP CLEAR   /   SUCTION', -25.46, 3.99, -17.28, 3.14, 0.367, 0, '#ffb85e', '#381c0e')
  sign('NO. 02   /   RETURN', -18.68, 2.705, -17.845, 2.256, 0.344, 0, '#ecd59b')
  sign('WASH   /   12', -11.42, 3.06, -16.23, 1.88, 0.31, 0, '#b8e7df')
  for (let i = 0; i < 19; i++)
    box(
      paint,
      i % 2 ? 0xd1b579 : 0x922f16,
      -19.654,
      0.31 + 0.118 * i,
      -17.91,
      i % 5 === 0 ? 0.42 : 0.23,
      0.086,
      0.092,
    )
  // Paired pumps, flange bolts, pressure dials and a loose ceiling grille.
  for (const [x, z, h] of [
    [-20.87, -16.37, 2.82],
    [-16.82, -16.74, 1.46],
  ]) {
    box(oxidized, W, x, 0.123, z, 1.46, 0.24, 2.07, 0, 1.32)
    cyl(steel, W, x, h * 0.5, z, 0.635, h, 0, 0, 28)
    b.ball(steel, 0xdae9df, x, h, z, 0.64, 0.29, 0.64, 20)
    for (const frac of [0.19, 0.84, 1]) {
      const y = frac * h
      cyl(oxidized, 0xb3b8ba, x, y, z, 0.692, 0.096, 0, 0, 28)
      for (let k = 0; k < 14; k++) {
        const a = (k * PI) / 7
        cyl(paint, 0x7d6153, x + 0.669 * cos(a), y, z + 0.669 * sin(a), 0.031, 0.149, 0, 0, 6)
      }
    }
    pipe(
      [
        [x, h, z],
        [x, h + 0.51, z],
        [x, h + 0.76, z - 0.73],
        [x, 4.53, z - 0.91],
      ],
      0.152,
    )
    cyl(steel, W, x, h * 0.59, z + 0.932, 0.364, 0.85, H, 0, 22)
    rim(oxidized, W, x, h * 0.59, z + 1.36, 0.347, 0.064)
    cyl(paint, 0xc9c3ac, x, 2.27, z + 0.642, 0.192, 0.092, H, 0, 28)
    rim(oxidized, W, x, 2.27, z + 0.69, 0.189, 0.025)
    for (let k = -7; k < 8; k++) {
      const a = 0.29 * k
      box(paint, black, x + 0.143 * sin(a), 2.27 + 0.143 * cos(a), z + 0.692, 0.009, 0.031, 0.012, 0, 0, -a)
    }
    box(paint, 0x922514, x + 0.039, 2.313, z + 0.705, 0.019, 0.19, 0.012, 0, 0, -0.64)
  }
  const lid = group(bays[1], -18.68, 4.04, -16.13)
  box(paint, black, -18.68, 4.17, -15.29, 1.72, 0.119, 1.79)
  for (const a of [-1, 1]) box(steel, W, -18.68 + a * 0.853, 4.119, -15.3, 0.168, 0.175, 1.93)
  b.build(bays[1])
  for (let i = -7; i <= 7; i++) box(steel, W, i * 0.108, 0, 0.84, 0.046, 0.092, 1.68)
  for (let j = 0; j < 4; j++) box(oxidized, W, 0, 0, j * 0.56, 1.63, 0.126, 0.078)
  b.build(lid)

  // A seized impeller and two retractable security shutters.
  const fan = group(bays[2], -25.46, 1.873, -17.36)
  cyl(paint, 0x060a0c, -25.46, 1.873, -17.61, 1.74, 0.2, H, 0, 48)
  for (const [r, d, z] of [
    [1.71, 0.176, -17.31],
    [1.51, 0.07, -17.14],
    [1.82, 0.037, -17.2],
  ])
    rim(steel, W, -25.46, 1.873, z, r, d)
  for (let j = 0; j < 30; j++) {
    const a = (j * PI) / 15
    cyl(oxidized, 0xd1b788, -25.46 + 1.71 * cos(a), 1.873 + 1.71 * sin(a), -17.142, 0.059, 0.101, H, 0, 6)
  }
  for (const a of [-1, 1]) {
    pipe(
      [
        [-25.46 + a * 2.58, 0, -17.13],
        [-25.46 + a * 2.58, 2.31, -17.13],
        [-25.46 + a * 2.44, 3.45, -17.02],
        [-25.46 + a * 1.96, 4.62, -16.53],
      ],
      0.19,
    )
    for (let i = 0; i < 4; i++) cyl(oxidized, W, -25.46 + a * 2.58, 0.3 + 0.59 * i, -17.13, 0.241, 0.086)
    box(steel, W, -25.46 + a * 1.66, 1.82, -16.91, 0.18, 3.64, 0.26)
    for (let i = 0; i < 20; i++)
      box(
        i % 2 ? oxidized : paint,
        0xac8343,
        -25.46 + a * 1.66,
        0.083 + i * 0.18,
        -16.775,
        0.17,
        0.176,
        0.031,
        0,
        0,
        -0.23,
      )
  }
  box(steel, W, -27.75, 0.53, -10.76, 2.1, 1.06, 1.22, 0, 1.2)
  for (let i = 0; i < 6; i++) box(oxidized, W, -27.75, 0.18 + i * 0.151, -11.38, 1.88, 0.12, 0.04)
  b.build(bays[2])
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    box(steel, W, -0.89 * sin(a), 0.89 * cos(a), 0, 0.45, 1.21, 0.083, 0, 1.31, a - 0.27)
  }
  cyl(steel, 0x574c3d, 0, 0, 0.05, 0.332, 0.4, H, 0, 24)
  cyl(paint, 0x312921, 0, 0, 0.26, 0.147, 0.08, H, 0, 8)
  rim(oxidized, 0xd1b082, 0, 0, 0.249, 0.273, 0.028)
  for (let i = 0; i < 9; i++)
    cyl(
      oxidized,
      0xada694,
      0.213 * cos((i * PI) / 4.5),
      0.213 * sin((i * PI) / 4.5),
      0.25,
      0.028,
      0.066,
      H,
      0,
      6,
    )
  b.build(fan)
  const gates = []
  for (const a of [-1, 1]) {
    const shutter = group(bays[2], -25.46, 0, -16.93)
    for (let k = 0; k < 8; k++) box(steel, W, a * (0.074 + k * 0.198), 1.796, 0, 0.053, 3.56, 0.078)
    for (let k = 0; k < 4; k++) box(steel, W, a * 0.81, 0.21 + k * 1.07, 0, 1.62, 0.085, 0.076)
    b.build(shutter)
    gates.push([a, shutter])
  }
  for (const [i, { x, z }] of valves.entries()) {
    const spindle = group(bays[i], x, 1.154, z)
    spindle.rotation.y = i ? 0 : -H
    const wheel = group(spindle)
    cyl(oxidized, W, 0, 0, -0.19, 0.117, 0.38, H)
    rim(oxidized, W, 0, 0, -0.16, 0.216, 0.043)
    b.build(spindle)
    const red = lit(iron, { specular: 0x826d61, shininess: 44, emissive: 0x7e0f03 })
    rim(red, 0xffc2a9, 0, 0, 0, 0.292, 0.036)
    for (let k = 0; k < 3; k++) box(paint, 0xc73712, 0, 0, 0, 0.59, 0.048, 0.028, 0, 0, (k * PI) / 3)
    cyl(oxidized, W, 0, 0, 0, 0.086, 0.174, H, 0, 8)
    cyl(paint, 0xf0bd73, 0, 0.263, 0.078, 0.046, 0.156, H)
    b.build(wheel)
    valv.push({ wheel, red })
  }
  // Atomized water follows a ballistic arc and falls back into the pool.
  const spray = new T.InstancedMesh(
    new T.SphereGeometry(1, 4, 3),
    new T.MeshBasicMaterial({ color: 0x93cad9, transparent: true, opacity: 0.39, depthWrite: false }),
    121,
  )
  spray.frustumCulled = false
  shell.add(spray)
  const body = new T.Object3D()
  const rain = new T.BufferGeometry(),
    points = []
  for (let i = 0; i < 160; i++) {
    const x = -11.38 + 0.31 * sin(i * 8.7),
      z = -17.16 + 0.17 * cos(i * 6.18),
      y = (2.15 * (i % 51)) / 51
    points.push(x, y, z, x, y + 0.096, z)
  }
  rain.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const drops = new T.LineSegments(
    rain,
    new T.LineBasicMaterial({ color: 0x88a6bf, transparent: true, opacity: 0.18, depthWrite: false }),
  )
  bays[0].add(drops)
  let last = 0,
    level = 1
  return (s) => {
    const { x, z } = s.p
    shell.visible = x < -1.23 && z < 1
    if (!shell.visible) return
    const active = floodIndex(s.p),
      t = s.time,
      dt = Math.min(0.08, Math.max(0, t - last))
    last = t
    const r = s.roomShock,
      id = (r?.index ?? -1) - 12,
      age = id >= 0 ? r.age - r.hit : -3
    const crack = age < 0 ? 0 : exp(-age * 5.92)
    const burst = id < 0 ? -1 : age - r.follow
    const flash = burst >= 0 ? exp(-burst * 4.61) : 0
    const open = smooth(age, 0, 0.188) * (1 - smooth(age, 1.32, 1.96))
    const { heel, surge, energy } = floor
    heel.value.z += dt
    heel.value.w = t
    if (Math.hypot(x - heel.value.x, z - heel.value.y) > 0.55) heel.value.set(x, z, 0, t)
    level = s.valves.length < 3 ? 1 : Math.max(0.04, level - dt * 0.39)
    surge.value.set(r?.x || 0, r?.z || 0, burst >= 0 ? burst : 10, level)
    for (let i = 0; i < 3; i++) {
      bays[i].visible = abs(x - centers[i]) < 13.6
      const valve = valv[i],
        on = s.valves.includes(i)
      valve.wheel.rotation.z = T.MathUtils.damp(valve.wheel.rotation.z, on ? -5.17 : 0, 5.2, dt)
      valve.red.emissive.setHex(on ? 0x076331 : 0x781407)
      const flicker = 0.94 + 0.052 * sin(t * 8 + i) + 0.031 * cos(t * 31 + i)
      const amps =
        (s.dark ? 0.075 : 1) *
        flicker *
        (id === i ? 0.086 + 1.91 * crack + flash + smooth(age, 0.89, 1.94) : 1)
      energy.value.setComponent(i, amps)
      lights[i].color.setScalar(amps)
    }
    for (const [g, o, i] of mist) g.material.opacity = o * energy.value.getComponent(i)
    for (const [g, j, a] of curtains) {
      const apart = j ? (a === j ? 0.82 : 0.28) : 1 - (id === 0 ? 0.91 * open : 0)
      g.scale.x = apart
      g.rotation.x = 0.031 * sin(t * 2.17 + j + a) + (id === 0 && !j ? 0.56 * sin(age * 14) * crack : 0)
    }
    drops.position.y = 0.08 - 0.18 * ((t * 14) % 1)
    lid.rotation.x = id === 1 ? 1.46 * open + 0.32 * sin(age * 18) * crack : 0
    fan.rotation.z += dt * (id === 2 ? -0.25 * crack : level * 0.49)
    for (const [a, g] of gates)
      g.position.x = -25.46 + (id === 2 ? a * (1.29 * open + 0.16 * crack * sin(age * 44)) : 0)
    spray.visible = burst >= 0 && burst < 1.37
    if (spray.visible) {
      for (let j = 0; j < spray.count; j++) {
        const u = Math.max(0, burst - 0.0013 * j),
          a = j * 2.45,
          v = 2.91 + 1.87 * cos(j * 1.31),
          d = 0.21 + u * (1.69 + 0.81 * sin(j))
        const h = u * (v - 4.905 * u)
        body.position.set(r.x + d * sin(a), h + 0.047, r.z + 0.41 + d * cos(a))
        body.scale.set(0.014, 0.018 + 0.008 * abs(v - u * 9.81), 0.014)
        body.rotation.set(cos(a) * 0.5, 0, -sin(a) * 0.5)
        if (h <= 0) body.scale.setScalar(0)
        body.updateMatrix()
        spray.setMatrixAt(j, body.matrix)
      }
      spray.instanceMatrix.needsUpdate = true
    }
    if (active < 0) return
    relay.position.set(centers[active], 3.173, -13.97)
    relay.color.setHex(colors[active])
    relay.intensity = energy.value.getComponent(active) * 13.2
    if (id >= 0 && age >= 0) {
      relay.position.set(r.x + 0.53, 1.9 + flash * 0.44, r.z + 1.07)
      relay.color.setHex(id === 2 ? 0xffb778 : 0xd7e9f1)
      relay.intensity = 1.14 + crack * 3.4 + flash * 4.16 + smooth(age, 0.69, 1.74) * 4.97
    }
  }
}
