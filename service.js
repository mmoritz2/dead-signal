import * as T from './assets/three.module.min.js'
import { Batch, lit, neon, mesh, group, V, texture } from './geometry.js'
import { circuits, separators, entrances } from './service-plan.js'

const { sin, cos, PI, exp } = Math,
  H = PI / 2,
  W = 0xffffff,
  K = 0x191c1a
const smooth = T.MathUtils.smoothstep

// Each eye follows its own reflected ray to the light strips. Ripples
// deform the reflected image around individual ceiling leaks.
function water(slab, rain, clock, energy) {
  const mat = lit(slab, { specular: 0x797875, shininess: 48 })
  mat.customProgramCacheKey = () => 'wash-water'
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.surfaceRain = { value: rain }
    shader.uniforms.tide = clock
    shader.uniforms.waterLight = energy
    shader.vertexShader =
      'varying vec3 surface;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   surface=(modelMatrix*vec4(position,1.)).xyz;`,
      )
    shader.fragmentShader =
      'varying vec3 surface;uniform sampler2D surfaceRain;uniform float tide,waterLight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     vec2 q=surface.xz;
     vec3 view=surface-cameraPosition;
     vec2 wave=texture2D(surfaceRain,q*.321).gr;
     float depth=1.-smoothstep(.015,.24,wave.x);
     vec2 cell=mod(q+vec2(.6,.9),vec2(3.6,3.1))-vec2(1.8,1.55);
     float phase=fract(.98*tide+dot(floor((q+vec2(.6,.9))/vec2(3.6,3.1)),vec2(.52,.35)));
     float d=length(cell)-phase*.65;
     float ripple=sin(d*147.)*exp(-359.*d*d)*(1.-phase);
     vec2 slope=(wave-.12)*.22+cell*.12*ripple;
     vec2 hit=q+4.*(view.xz/max(.16,-view.y)+slope);
     float y=abs(mod(hit.y+6.4,3.)-1.5);
     float tube=exp(-y*y*36.)*(1.-smoothstep(.9,1.42,abs(hit.x+23.6)))*step(-9.,hit.y)*step(hit.y,0.);
     float fresnel=1.-clamp(-normalize(view).y,0.,1.);
     outgoingLight*=.84-.58*depth;
     outgoingLight+=waterLight*(.25+depth)*vec3(.44,.85,1.)*(.49*tube+.033*abs(ripple)+.032*fresnel);
     #include <opaque_fragment>`,
      )
  }
  return mat
}

export function serviceWing(
  scene,
  maps,
  west,
  exchange,
  rain,
  { halo, sign, dark, beacon, emergency, keyLight },
) {
  const [tile, brick, consoleMap, enamel] = exchange.map((t) => lit(t))
  const iron = lit(maps[1]),
    cement = lit(maps[2]),
    wall = lit(maps[3]),
    sheet = lit(west[3], { side: T.DoubleSide, bumpMap: west[3], bumpScale: 0.022 }),
    solid = lit()
  const clock = { value: 0 },
    energy = { value: 1 },
    pool = water(maps[2], rain[3], clock, energy)
  // The spinning seven-blade fan projects moonlight through the grille.
  // Only materials used in Dispatch need this shader.
  for (const material of [brick, iron, cement, enamel, consoleMap, sheet]) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.fanClock = clock
      shader.vertexShader =
        'varying vec3 fanSpace;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
       #include <begin_vertex>
       fanSpace=(modelMatrix*vec4(position,1.)).xyz-vec3(-28.76,2.69,14.55);`,
        )
      shader.fragmentShader =
        'varying vec3 fanSpace;uniform float fanClock;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
     if(fanSpace.x>.11 && fanSpace.z>-4.54){
       vec2 plane=fanSpace.yz+fanSpace.x*vec2(.56,.165);
       float radius=length(plane);
       float cone=smoothstep(.17,.37,radius)*(1.-smoothstep(1.42,1.76,radius));
       float phase=atan(plane.y,plane.x+.00001)-fanClock*.72;
       float gap=abs(fract(phase*1.114085+.5)-.5)*.8976*radius;
       float shutter=smoothstep(.093,.301,gap);
       vec2 grate=abs(fract(plane/.196+.5)-.5);
       float grid=mix(.33,1.,smoothstep(.024,.24,min(grate.x,grate.y)));
       outgoingLight+=vec3(.37,.64,1.)*(diffuseColor.rgb+.015)*cone*shutter*grid*.59;
     }
     #include <opaque_fragment>`,
        )
    }
  }
  const colors = [0x90ecff, 0xff742c, 0xaccff4],
    rooms = colors.map(() => group(scene))
  const lights = colors.map(() => neon()),
    mist = [],
    switches = [],
    b = new Batch(),
    box = b.box.bind(b),
    cyl = b.cyl.bind(b)
  let seed = 3519
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const tubing = (mat, c, r, points, n = 9) =>
    b.add(mat, c, new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), n, r, 5), 0, 0, 0)
  const ring = (mat, c, x, y, z, r, thick, angle = 0, n = 32) =>
    b.add(mat, c, new T.TorusGeometry(r, thick, 6, n), x, y, z, 0, angle)
  const penumbra = (x, z, w, d) => b.add(dark, 0, new T.PlaneGeometry(w, d), x, 0.023, z, -H)
  function flare(i, x, y, z, size, col, strength) {
    const sprite = halo(x, y, z, size, col, strength)
    rooms[i].add(sprite)
    mist.push({ sprite, i, strength: sprite.material.opacity })
  }
  // The shell stays visible from both passages. Moving details and the
  // dense prop batches below are culled separately from this structure.
  const shell = group(scene)
  for (const [x, z, w, d] of separators) {
    box(z < 0 ? tile : brick, W, x, 2.5, z, w, 5, d, 0, 2.9)
    for (const y of [0.18, 1.12, 4.08]) box(iron, W, x, y, z, w + 0.041, 0.075, d + 0.041, 0, 0.72)
  }
  for (const [x, z, a, name, exit] of entrances) {
    const w = x === -17 ? 2.42 : 2.6
    box(iron, W, x, 4.02, z, w + 0.2, 2, 0.55, a, 1.4)
    for (const side of [-1, 1]) {
      const X = x + cos(a) * w * 0.5 * side,
        Z = z - sin(a) * w * 0.5 * side
      box(iron, W, X, 1.5, Z, 0.141, 3, 0.55, a, 0.7)
      box(lights[0], 0xc9e8c4, X, 2.55, Z, 0.037, 0.72, 0.6, a)
      sign(
        side === 1 ? name : exit,
        x + sin(a) * side * 0.32,
        3.32,
        z + cos(a) * side * 0.32,
        2.34,
        0.46,
        a + (side < 0 ? PI : 0),
        '#c8eeeb',
      )
    }
    for (let j = 0; j < 12; j++)
      box(
        j % 2 ? enamel : iron,
        j % 2 ? 0xe8a34c : 0x585150,
        x + cos(a) * (j - 5.5) * 0.19,
        0.01,
        z - sin(a) * (j - 5.5) * 0.19,
        0.19,
        0.018,
        0.53,
        a,
      )
  }
  sign('LAUNDRY   →', -15.04, 2.32, -0.23, 2.28, 0.433, PI, '#bce8ed')
  sign('←   DISPATCH', -14.91, 2.39, 10.24, 2.47, 0.44, 0, '#bce8ed')
  box(brick, W, -23, 2.5, -10.12, 12, 5, 0.24, 0, 2.77)
  box(brick, W, -23, 2.5, 21.12, 12, 5, 0.24, 0, 2.77)
  b.build(shell)
  for (let i = 0; i < 3; i++) {
    const z = [-5, 5, 15.5][i],
      depth = i === 2 ? 11 : 10,
      col = colors[i],
      lamp = lights[i]
    box(i ? cement : pool, i === 0 ? 0xc5dbd9 : W, -23, -0.105, z, 12, 0.21, depth, 0, 2.5)
    box(i === 0 ? tile : brick, W, -29.12, 2.5, z, 0.24, 5, depth, 0, 3.09)
    box(wall, 0xbab8a6, -23, 5.13, z, 12, 0.26, depth, 0, 2.4)
    for (let j = -1; j <= 1; j++) {
      const Z = z + j * 3
      box(iron, W, -23, 4.82, Z, 12, 0.28, 0.18, 0, 1.01)
      for (const x of [-24.49, -22.71]) cyl(iron, W, x, 4.39, Z, 0.017, 0.88, 0, 0, 6)
      const lean = i === 1 && j === 0 ? 0.12 : 0.017 * j
      box(iron, W, -23.6, 4.03, Z, 2.32, 0.154, 0.46, 0, 0.92, lean)
      for (const a of [-1, 1]) cyl(lamp, col, -23.6, 3.96, Z + 0.127 * a, 0.031, 2.18, 0, H + lean, 9)
      flare(i, -23.6, 3.87, Z, 3.8, col, 0.52)
      for (const x of [-28.54, -17.46]) {
        box(iron, W, x, 4.45, Z, 0.157, 1.14, 0.178, 0, 1.3, Math.sign(-23 - x) * 0.73)
      }
      for (let k = 0; k < 4; k++) {
        const u = Z + k * 0.068
        tubing(solid, k === 2 ? 0x632517 : K, 0.013 + random() * 0.016, [
          [-28.88, 4.52, u],
          [-26.72, 3.67 + 0.53 * random(), u + 0.2],
          [-25.13, 3.32 + 0.89 * random(), u - 0.21],
          [-24, 4.44, u],
          [-23.54, 4.84, u],
        ])
      }
    }
    for (let j = 0; j < 4; j++) {
      const x = -18.24 - 0.38 * j
      cyl(iron, j === 1 ? 0xeaa257 : W, x, 4.16, z, 0.071 + j * 0.024, depth, H, 0, 9)
      for (const t of [-3, 0, 3]) cyl(iron, W, x, 4.16, z + t, 0.097 + j * 0.024, 0.094, H, 0, 11)
    }
    // Spalled masonry, scraps and muddy, doubled edges around the room.
    for (let j = 0; j < 176; j++) {
      const x = -28.8 + random() * 11.37,
        Z = z + depth * (random() - 0.5) * 0.976
      const r = 0.026 + random() ** 3 * 0.187
      box(
        j % 6 === 0 ? sheet : j % 3 ? wall : brick,
        j % 6 === 0 ? W : 0xb49880,
        x,
        0.008 + random() * 0.014,
        Z,
        r,
        0.012 + r * 0.046,
        r * 0.59,
        random() * 6,
        0.67,
        random() * 0.165,
      )
    }
    for (const side of [-1]) box(iron, 0xc6b795, -23 + side * 5.85, 0.16, z, 0.11, 0.27, depth, 0, 1.13)
    b.build(rooms[i])
    const f = circuits[i],
      panel = group(rooms[i], f.x, 1.47, f.z)
    panel.rotation.y = f.angle
    box(iron, W, 0, 0, -0.11, 0.79, 1.14, 0.29, 0, 0.89)
    box(enamel, 0xffb45f, 0, 0, 0.023, 0.687, 1.03, 0.074)
    box(solid, K, 0, 0, 0.077, 0.232, 0.49, 0.051)
    const glow = neon()
    cyl(glow, W, 0, 0.369, 0.081, 0.077, 0.043, H)
    for (let q = -1; q <= 1; q++) cyl(iron, W, q * 0.166, 0.99, -0.094, 0.042, 1.14)
    b.build(panel)
    const handle = group(panel, 0, 0, 0.115)
    for (const q of [-1, 1]) box(iron, W, q * 0.095, 0.126, 0, 0.036, 0.345, 0.071)
    cyl(glow, W, 0, 0.297, 0, 0.052, 0.359, 0, H)
    b.build(handle)
    switches.push({ handle, glow })
    sign(
      'BREAKER   0' + (i + 1),
      f.x + sin(f.angle) * 0.04,
      2.39,
      f.z + cos(f.angle) * 0.04,
      1.48,
      0.34,
      f.angle,
      '#ffd496',
    )
  }
  // Three machines. The door swings on a hinge independent of the head
  // behind its window. Bent rails carry strips of soaked linen.
  const interior = lit(maps[1], { side: T.BackSide, specular: 0x242b30, shininess: 41 })
  const porthole = new T.MeshPhongMaterial({
    map: rain[0],
    transparent: true,
    opacity: 0.39,
    shininess: 79,
    side: T.DoubleSide,
  })
  const glassDisc = new T.CircleGeometry(0.562, 36)
  const hinge = group(rooms[0], -24.49, 1.27, -8.063)
  for (let i = -1; i <= 1; i++) {
    const x = -23.85 + i * 2.43
    // Real openings leave the steel liner visible from oblique angles.
    const front = new T.Shape()
    front.moveTo(-1.18, -1.27)
    front.lineTo(-1.18, 1.35)
    front.lineTo(1.18, 1.35)
    front.lineTo(1.18, -1.27)
    front.closePath()
    const cut = new T.Path()
    cut.absarc(0, 0, 0.665, 0, Math.PI * 2)
    front.holes.push(cut)
    b.add(enamel, W, new T.ShapeGeometry(front, 22), x, 1.27, -8.235, 0, 0, 0, 2.18)
    for (const a of [-1, 1]) box(enamel, 0xabb0a6, x + a * 1.147, 1.31, -9.1, 0.066, 2.62, 1.73, 0, 1.91)
    box(enamel, W, x, 2.58, -9.1, 2.36, 0.08, 1.73, 0, 1.6)
    box(iron, 0x454345, x, 1.31, -9.57, 2.32, 2.57, 0.34, 0, 1.65)
    b.add(interior, 0x787f7e, new T.CylinderGeometry(0.665, 0.665, 1.29, 36, 1, true), x, 1.27, -8.76, H)
    for (let j = 0; j < 4; j++) ring(iron, 0x6c7477, x, 1.27, -8.16 - j * 0.32, 0.635, 0.034)
    ring(iron, 0x979485, x, 1.27, -9.34, 0.452, 0.041)
    for (let j = 0; j < 3; j++) {
      const a = i * 0.73 + (2 * PI * j) / 3
      box(iron, 0x929997, x + 0.612 * sin(a), 1.27 + 0.612 * cos(a), -8.783, 0.098, 0.122, 0.926, 0, 0.65, -a)
    }
    for (let j = 0; j < 4; j++)
      b.ball(
        sheet,
        j % 2 ? 0x645a52 : 0x92897b,
        x + 0.158 * (j - 1.5),
        0.721 + 0.086 * sin(j * 3.84 + i),
        -8.64 + 0.083 * j,
        0.237,
        0.156,
        0.38,
        8,
      )
    if (i !== 0) mesh(rooms[0], glassDisc, porthole, x, 1.27, -8.016)
    box(iron, W, x, 0.142, -8.215, 2.23, 0.246, 0.093)
    box(consoleMap, W, x, 2.273, -8.212, 1.89, 0.438, 0.093)
    for (let k = -3; k <= 3; k++)
      cyl(
        k === 0 ? lights[0] : iron,
        k === 0 ? 0xff6e31 : W,
        x + 0.22 * k,
        2.27,
        -8.145,
        0.058,
        0.094,
        H,
        0,
        10,
      )
    ring(iron, W, x, 1.27, -8.126, 0.75, 0.085)
    for (let k = 0; k < 12; k++)
      cyl(
        iron,
        0xd9d5bd,
        x + 0.75 * sin((k * PI) / 6),
        1.27 + 0.75 * cos((k * PI) / 6),
        -8.046,
        0.037,
        0.044,
        H,
        0,
        6,
      )
    box(iron, W, x - 0.687, 1.27, -8.081, 0.142, 0.486, 0.197)
    if (i !== 0) ring(enamel, 0xc7d6d2, x, 1.27, -8.055, 0.587, 0.075)
    for (let j = 0; j < 3; j++) {
      const X = x + 0.344 * j
      tubing(iron, W, 0.076, [
        [X, 2.56, -8.97],
        [X, 3.19 + j * 0.22, -8.88],
        [X, 3.61 + j * 0.23, -9.54],
        [X, 5, -9.66],
      ])
    }
  }
  b.build(rooms[0])
  ring(enamel, W, 0.64, 0, 0, 0.595, 0.081)
  cyl(iron, 0x807c73, 1.25, 0, 0.092, 0.046, 0.38)
  b.build(hinge)
  mesh(hinge, glassDisc, porthole, 0.64, 0, 0.046)
  const laundry = []
  for (const [x, z, w] of [
    [-25.91, -4.39, 1.65],
    [-21.08, -5.17, 2.25],
  ]) {
    penumbra(x, z, w * 1.81, 2.07)
    box(enamel, 0xafbbb2, x, 0.614, z, w, 0.73, 0.96, 0, 1.16)
    for (const a of [-1, 1]) {
      box(iron, W, x, 1, z + 0.491 * a, w + 0.08, 0.062, 0.081)
      for (const side of [-1, 1]) {
        const X = x + side * (w * 0.5 - 0.106)
        cyl(iron, W, X, 0.14, z + 0.354 * a, 0.114, 0.073, H)
        cyl(iron, W, X, 0.574, z + 0.44 * a, 0.038, 0.89)
      }
    }
    for (let j = -2; j <= 2; j++)
      b.ball(sheet, 0x9e8a71, x + w * j * 0.155, 0.935 + random() * 0.113, z, 0.328, 0.119, 0.36, 9)
    cyl(iron, W, x, 3.66, z, w * 0.018, w + 0.41, 0, H)
    for (const a of [-1, 1]) cyl(iron, W, x + a * w * 0.49, 4.31, z, 0.016, 1.33)
    const g = new T.PlaneGeometry(w * 0.81, 2.22, 32, 19)
    const p = g.attributes.position
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k),
        v = p.getY(k)
      const drop = 1.11 - v
      p.setXYZ(
        k,
        u + 0.029 * drop * sin(6 * u),
        v - 0.167 * drop * random() ** 12,
        0.068 * sin(27 * u + v * 0.43) + 0.024 * sin(11 * u + 4 * v) + drop * 0.024 * cos(8 * u),
      )
    }
    g.computeVertexNormals()
    const curtain = mesh(
      rooms[0],
      g,
      new T.MeshPhongMaterial({
        map: west[3],
        color: 0xb3bbac,
        bumpMap: west[3],
        bumpScale: 0.013,
        side: T.DoubleSide,
      }),
      x,
      2.55,
      z,
    )
    laundry.push(curtain)
  }
  b.build(rooms[0])
  // Three isolation pens with narrow bars and bolted kick panels.
  const gates = group(rooms[1], -25.94, 0, 0)
  for (let i = 0; i < 3; i++) {
    const z = 1.88 + 3.12 * i
    box(brick, W, -27.5, 2.45, z - 1.56, 2.92, 4.9, 0.136, 0, 1.8)
    cyl(lights[1], 0xff8251, -27.33, 3.25, z, 0.09, 1.28, H)
    box(enamel, W, -28, 0.424, z, 1.78, 0.84, 0.77, 0, 1.07)
    box(sheet, 0xb19c7d, -28, 0.861, z, 1.82, 0.165, 0.86, 0, 0.82)
    flare(1, -26.63, 3.21, z, 2.85, 0xff6622, 0.72)
    sign('0' + (3 + i), -25.82, 3.63, z, 1.13, 0.61, H, '#ffc390')
  }
  // A bent metal restraint chair, a tipped tray and loose straps.
  const cx = -20.5,
    cz = 4.92
  penumbra(cx, cz, 2.43, 2.19)
  box(enamel, 0x9f8572, cx, 0.561, cz, 0.704, 0.143, 0.626, 0, 0.61)
  box(enamel, 0xbeb399, cx, 1.032, cz + 0.289, 0.708, 0.846, 0.118, 0, 0.64, 0, 0.165)
  for (const side of [-1, 1]) {
    for (const a of [-1, 1]) cyl(iron, W, cx + 0.332 * side, 0.446, cz + 0.265 * a, 0.027, 0.882)
    box(iron, W, cx + 0.331 * side, 0.845, cz, 0.077, 0.099, 0.765)
    tubing(solid, 0x4d3020, 0.031, [
      [cx + 0.308 * side, 0.89, cz],
      [cx + 0.472 * side, 0.827, cz - 0.07],
      [cx + 0.502 * side, 0.432, cz - 0.14],
      [cx + 0.408 * side, 0.309, cz],
    ])
  }
  b.build(rooms[1])
  for (let i = 0; i < 3; i++) {
    const z = 1.88 + 3.12 * i
    box(iron, W, 0, 3.93, z, 0.172, 1.71, 3.12, 0, 0.82)
    box(enamel, 0x916345, 0, 0.281, z, 0.119, 0.563, 3.07, 0, 1.14)
    for (let j = -7; j <= 7; j++) cyl(iron, W, 0, 1.782, z + j * 0.195, 0.026, 2.68, 0, 0, 7)
    for (const y of [0.54, 1.19, 2.74, 3.09]) box(iron, W, 0, y, z, 0.091, 0.083, 3.12, 0, 0.7)
    for (const a of [-1, 1]) box(iron, W, 0, 1.57, z + a * 1.503, 0.144, 3.14, 0.108)
    box(enamel, 0xb18958, 0.062, 1.29, z + 0.97, 0.095, 0.348, 0.266)
  }
  b.build(gates)
  // Dispatch. A rotating fan, a silent bank of patch leads, and a desk
  // where the receiver keeps moving long after the phone stops ringing.
  const fan = group(rooms[2], -28.76, 2.69, 14.55)
  cyl(lights[2], 0x76abc6, -28.94, 2.69, 14.55, 1.7, 0.04, 0, H, 42)
  ring(iron, W, -28.86, 2.69, 14.55, 1.72, 0.092, H, 48)
  for (let i = -8; i <= 8; i++) {
    const span = 2 * Math.sqrt(1.68 ** 2 - (i * 0.196) ** 2)
    cyl(iron, W, -28.624, 2.69, 14.55 + i * 0.196, 0.018, span, 0, 0, 6)
    cyl(iron, W, -28.61, 2.69 + i * 0.196, 14.55, 0.018, span, H, 0, 6)
  }
  flare(2, -28.54, 2.69, 14.55, 5, 0x67c6ff, 0.45)
  for (let k = 0; k < 3; k++) {
    const x = -26.41 + k * 2.205
    box(iron, W, x, 1.82, 20.55, 2.184, 3.63, 0.89, 0, 1.8)
    box(consoleMap, W, x, 1.998, 20.08, 2.03, 2.85, 0.17, PI)
    for (let j = 0; j < 5; j++) {
      const X = x - 0.77 + 0.39 * j
      cyl(lights[2], j % 2 ? 0x769781 : 0xff7133, X, 3.52, 20.037, 0.043, 0.21, H, 0, 9)
      tubing(solid, j % 2 ? 0x481e10 : K, 0.017, [
        [X, 2.33, 19.99],
        [X - 0.24, 0.84 + random(), 19.61],
        [X, 0.74 + random() * 0.36, 19.78],
        [X + 0.21, 2.148, 19.99],
      ])
    }
  }
  box(consoleMap, 0xa8a091, -18.91, 1.46, 15.87, 0.97, 2.92, 3.15, H, 2.2)
  const dx = -24.54,
    dz = 15.68
  box(iron, 0xc89153, dx, 0.926, dz, 3.12, 0.136, 1.36, 0, 0.92)
  for (const a of [-1, 1]) {
    box(enamel, 0x7e8883, dx + a * 1.23, 0.438, dz, 0.563, 0.88, 1.21, 0, 0.98)
    for (let j = 0; j < 3; j++) box(iron, W, dx + 1.23 * a, 0.226 + j * 0.253, dz - 0.62, 0.267, 0.044, 0.067)
  }
  box(iron, W, -24.52, 0.61, 17.11, 0.72, 0.24, 0.685)
  box(enamel, 0x907e6b, -24.52, 0.973, 17.41, 0.72, 0.74, 0.161)
  cyl(iron, W, -24.52, 0.31, 17.11, 0.067, 0.62)
  for (let i = 0; i < 37; i++)
    box(
      sheet,
      i % 3 ? 0xdac2a4 : 0xf4dcbb,
      dx + random() * 2.56 - 1.25,
      1 + i * 0.00073,
      dz + random() * 0.71 - 0.355,
      0.21,
      0.003,
      0.306,
      random() * 4,
    )
  box(iron, W, dx + 0.84, 1.126, dz - 0.03, 0.531, 0.204, 0.425)
  cyl(enamel, W, dx + 0.84, 1.241, dz - 0.03, 0.116, 0.05)
  for (let j = 0; j < 10; j++)
    cyl(
      solid,
      K,
      dx + 0.84 + 0.073 * sin(0.628 * j),
      1.265,
      dz - 0.03 + 0.073 * cos(0.628 * j),
      0.015,
      0.014,
      0,
      0,
      8,
    )
  const receiver = group(rooms[2], dx + 0.85, 1.391, dz + 0.115)
  tubing(
    solid,
    K,
    0.012,
    [
      [dx + 0.99, 1.29, dz],
      [dx + 1.42, 1.12, dz + 0.37],
      [dx + 1.55, 0.754, dz + 0.73],
      [dx + 0.09, 0.18, dz + 0.97],
      [dx + 0.67, 1.27, dz + 0.13],
    ],
    21,
  )
  penumbra(dx, dz, 5.72, 2.99)
  b.build(rooms[2])
  tubing(solid, 0x251c17, 0.044, [
    [-0.218, -0.03, 0],
    [-0.153, 0.071, 0],
    [0.153, 0.07, 0],
    [0.222, -0.028, 0],
  ])
  for (const q of [-1, 1]) cyl(solid, 0x221911, q * 0.223, -0.048, 0, 0.071, 0.095)
  b.build(receiver)
  cyl(iron, 0x979698, 0, 0, 0, 0.262, 0.246, 0, H, 21)
  for (let j = 0; j < 7; j++) {
    const a = (j * PI * 2) / 7
    const g = new T.BoxGeometry(0.087, 1.46, 0.414)
    g.rotateY(0.27)
    g.rotateX(a + 0.14)
    b.add(iron, 0xb6b7af, g, 0, 0.873 * cos(a), 0.873 * sin(a))
  }
  b.build(fan)
  const lamps = [keyLight, beacon, emergency]
  const initial = lamps.map((l) => ({ pos: l.position.clone(), col: l.color.clone(), range: l.distance }))
  const projection = new T.Matrix4(),
    frustum = new T.Frustum()
  const volumes = rooms.map(
    (_, i) => new T.Box3(V(-29.8, -0.51, -10.46 + 10 * i), V(-16.25, 5.51, i === 2 ? 21.5 : 0.5 + i * 10)),
  )
  let inside = false,
    previous = 0
  return (s, cam) => {
    const t = s.time,
      dt = Math.min(0.1, Math.max(0, t - previous))
    previous = t
    const west = s.p.x < -6.4
    shell.visible = west
    if (!west && !inside) {
      for (const room of rooms) room.visible = false
      return
    }
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    const r = s.roomShock
    const hit = r?.struck && r.index >= 3 ? r.age - r.hit : -1
    const force = hit < 0 ? 0 : exp(-hit * 3.55)
    const active = s.p.x < -14.4
    clock.value = t
    for (let i = 0; i < 3; i++) {
      rooms[i].visible = west && frustum.intersectsBox(volumes[i])
      const lit = s.circuits.includes(i),
        { glow, handle } = switches[i]
      glow.color.setHex(lit ? 0x39feb7 : 0xff952b).multiplyScalar(lit ? 1 : 1 + 0.36 * sin(4 * t))
      handle.rotation.x = T.MathUtils.damp(handle.rotation.x, lit ? 2.89 : 0.24, 14, dt)
      const q = r?.index === 3 + i ? force : 0
      const buzz =
        0.982 + 0.015 * sin(9.35 * t + i) + 0.039 * sin(41 * t) * Math.max(0, sin(1.52 * t + i)) ** 16
      const k = (s.dark ? 0.07 : lit ? 1.27 : 0.79) * buzz * (1 - s.dread * 0.72)
      lights[i].color.setScalar(k + q * 0.38)
      if (!i) energy.value = k
      const lamp = lamps[i]
      if (active) {
        lamp.position.set([-23.61, -24.6, -25.4][i], 3.29, [-5.41, 5.07, 16][i])
        lamp.color.setHex(q > 0.36 ? 0xff3517 : colors[i])
        lamp.distance = 9.8
        lamp.intensity = k * [10.7, 9.3, 10.8][i] + 21 * q
      } else if (inside) {
        lamp.position.copy(initial[i].pos)
        lamp.color.copy(initial[i].col)
        lamp.distance = initial[i].range
      }
    }
    inside = active
    if (!west) return
    for (const { sprite, i, strength } of mist) sprite.material.opacity = strength * lights[i].color.r
    const bang = r?.index === 3 ? force : 0
    const push = r?.index === 3 ? smooth(r.age, 0.51, 0.87) * (1 - smooth(r.age, 1.79, 2.79)) : 0
    hinge.rotation.y = -push * 1.54 - 0.124 * bang * sin(39 * t)
    laundry.forEach((model, i) => (model.rotation.x = 0.059 * sin(1.96 * t + i) + bang * sin(14 * t) * 0.114))
    gates.position.x = -25.94 + (r?.index === 4 ? 0.097 * force * sin(57 * t) : 0)
    fan.rotation.x = t * 0.72
    const ring = r?.index === 5
    receiver.position.y = 1.391 + (ring ? 0.05 * Math.abs(sin(33 * t)) + 0.39 * force : 0)
    receiver.rotation.z = ring ? 0.18 * sin(t * 32) + force : 0
  }
}
