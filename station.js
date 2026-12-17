import { floodWing } from './flood.js'
import { platformZero } from './platform.js'
import { clinicWing } from './clinic.js'
import { serviceWing } from './service.js'
import { ruins } from './ruins.js'
import { westWing } from './west.js'
import { trainGlass } from './passenger.js'
import { cinema } from './cinema.js'
import { south } from './south.js'
import * as T from './assets/three.module.min.js'
import { Batch, V, texture, neon, lit, group, mesh, gradient } from './geometry.js'
import { pillars, crates, stations } from './survival.js'
// Reflect the fluorescent strips and pillar lamps by intersecting each eye's
// reflected view ray with their mounting heights. No extra scene render in XR.
function wetStone(paving, water, clock) {
  const light = { value: 1 }
  paving.onBeforeCompile = (shader) => {
    shader.uniforms.puddles = { value: water }
    shader.uniforms.lamps = light
    shader.uniforms.elapsed = clock
    shader.vertexShader =
      'varying vec3 floorPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      floorPosition=(modelMatrix*vec4(position,1.)).xyz;
    `,
      )
    shader.fragmentShader =
      'varying vec3 floorPosition; uniform sampler2D puddles; uniform float lamps; uniform float elapsed;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 viewRay=floorPosition-cameraPosition;
      vec2 p=floorPosition.xz;
      vec3 wet=texture2D(puddles,p*vec2(.37,.25)).rgb;
      float rough=smoothstep(.01,.155,wet.g);
      vec2 slope=viewRay.xz/max(.19,-viewRay.y);
      slope+=vec2(wet.b-.09,wet.r-.08)*vec2(.5,1.65);
      // One ripple per leak, with a weaker second ring and a fading edge.
      vec2 cell=floor((p+vec2(1.6,3.))/vec2(3.2,6.));
      vec2 radial=p-cell*vec2(3.2,6.)-vec2(.42,-.9);
      float phase=fract(elapsed*.75+dot(cell,vec2(.23,.31)));
      float radius=length(radial);
      float offset=radius-phase*.46;
      float ring=sin(offset*126.)*exp(-1320.*offset*offset)*(1.-phase);
      slope+=radial/max(.05,radius)*.096*ring;
      vec2 fixture=p+4.4*slope;
      vec2 lamp=p+2.25*slope;
      vec2 dist=abs(vec2(fixture.x,mod(fixture.y+3.,6.)-3.));
      float strip=(1.-smoothstep(1.,1.4,dist.x))*(1.-smoothstep(.04,.26,abs(dist.y-.17)));
      strip*=step(-14.,fixture.y)*step(fixture.y,8.);
      vec2 col=vec2(abs(lamp.x)-3.75,mod(lamp.y+2.54,6.)-3.);
      float pillar=exp(-dot(col*col,vec2(63.,1.65)))*step(abs(lamp.y),8.);
      vec3 spill=vec3(.37,.87,1.)*strip+pillar*(lamp.x<0.?vec3(1.4,.054,.009):vec3(.21,.73,.86));
      outgoingLight *= .49 + rough*.68;
      outgoingLight += abs(ring)*vec3(.018,.04,.043)*(.24+lamps);
      outgoingLight += lamps*(.064+rough*.54)*spill;
      #include <opaque_fragment>
    `,
      )
  }
  return light
}
export function station(
  world,
  maps,
  outfit,
  velvet,
  film,
  rain,
  annex,
  west,
  faces,
  decay,
  exchange,
  clinic,
) {
  const scene = group(world),
    lower = group(world)
  const [tile, iron, paving, stone] = maps.map((t) => lit(t))
  const b = new Batch(),
    box = b.box.bind(b),
    cyl = b.cyl.bind(b)
  const glow = neon(),
    white = 0xffffff,
    rust = 0x9a6950,
    brass = 0xab8051,
    black = 0x182124,
    steel = 0x587079,
    red = 0xff3117,
    cyan = 0x99fffc
  const solid = lit(),
    lightmap = gradient()
  function halo(x, y, z, size, color, opacity = 0.55) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: lightmap,
        color,
        opacity: opacity * 0.245,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    s.position.set(x, y, z)
    s.scale.set(size, size, 1)
    scene.add(s)
    return s
  }
  function point(x, y, z, col, power, range) {
    const l = new T.PointLight(col, power, range, 1.65)
    l.position.set(x, y, z)
    world.add(l)
    return l
  }
  function sign(text, x, y, z, w, h, angle = 0, color = '#ffda96', bg = '#101a1b') {
    const map = texture(768, 160, (c, W, H) => {
      c.fillStyle = bg
      c.fillRect(0, 0, W, H)
      c.strokeStyle = color
      c.lineWidth = 4
      c.strokeRect(9, 9, W - 18, H - 18)
      c.textAlign = 'center'
      c.fillStyle = color
      c.font = '98px Anton'
      c.fillText(text, W / 2, 122, W - 56)
      for (let i = 0; i < 160; i += 4) {
        c.fillStyle = 'rgba(0,0,0,.2)'
        c.fillRect(0, i, W, 1)
      }
      for (let j = 0; j < 3700; j++) {
        const x = Math.random() * W,
          y = Math.random() * H
        c.fillStyle = j % 3 ? '#07060173' : '#c2944a35'
        c.fillRect(x, y, 0.5 + Math.random() * 3, 0.5 + Math.random() * 1.7)
        if (j % 60 === 0) c.fillRect(x, 0, 0.5 + Math.random() * 4, Math.random() ** 3 * H)
      }
      for (const x of [15, W - 15])
        for (const y of [15, H - 15]) {
          c.fillStyle = '#433326'
          c.beginPath()
          c.arc(x, y, 7, 0, 6.29)
          c.fill()
        }
    })
    map.anisotropy = 4
    box(solid, black, x, y, z, w + 0.1, h + 0.1, 0.1, angle)
    const display = neon(map)
    display.color.setScalar(0.52)
    box(display, white, x + 0.06 * Math.sin(angle), y, z + 0.06 * Math.cos(angle), w, h, 0.015, angle)
    return display
  }
  world.background = new T.Color(0x05090c)
  world.fog = new T.FogExp2(0x05090c, 0.064)
  const hemi = new T.HemisphereLight(0xc2e9ff, 0x80604d, 0.48)
  world.add(hemi)
  const moon = new T.DirectionalLight(0xb8f5ff, 0.66)
  moon.position.set(-3, 7, -4)
  world.add(moon)
  const relay = point(0, 3, -13, 0x78ffe6, 14, 10)
  const keyLight = point(1, 4, -4, 0xb2dbed, 55, 12)
  const beacon = point(-4.1, 2, 0, 0xff5724, 35, 8)
  const emergency = point(4.6, 2.45, 5.6, 0xeb7841, 38, 8)
  const pi = Math.PI,
    H = pi / 2
  const clock = { value: 0 }
  const lamps = wetStone(paving, rain[3], clock)
  // One instanced draw for leaks from the roof. Impact times are shared
  // with the ripples in the reflected lights in wetStone.
  const drops = new T.InstancedMesh(
    new T.CylinderGeometry(0.0016, 0.005, 0.087, 4),
    new T.MeshBasicMaterial({ color: 0x9abcc1, transparent: true, opacity: 0.32, depthWrite: false }),
    20,
  )
  const drop = new T.Object3D()
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
  drops.frustumCulled = false
  scene.add(drops)
  paving.shininess = 94
  paving.specular.setHex(0x839291)
  paving.bumpMap = paving.map
  paving.bumpScale = 0.075
  for (const material of [iron, stone]) {
    material.bumpMap = material.map
    material.bumpScale = 0.048
    material.specular.setHex(0x393633)
    material.shininess = 46
  }
  tile.bumpMap = tile.map
  tile.bumpScale = 0.045
  tile.shininess = 59
  tile.specular.setHex(0x484d50)
  box(paving, 0xb9c7cb, 0, -0.13, -4, 14, 0.26, 28, 0, 3)
  // Wet platform, worn edge markings, riveted drainage grates.
  for (const x of [-6.7, -6.45, 6.55]) box(stone, 0xffbe46, x, 0.008, -4, 0.12, 0.012, 28, 0, 0.6)
  for (const x of [-3.75, 3.75]) {
    box(solid, black, x, 0.007, -4, 0.22, 0.014, 28)
    for (let j = -18; j < 10; j += 0.12) box(solid, steel, x, 0.016, j, 0.21, 0.01, 0.036)
  }
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 13.6 - 6.8,
      z = Math.random() * 27 - 17.7
    box(
      stone,
      i % 4 ? 0xafaaa0 : 0xffffff,
      x,
      0.018,
      z,
      0.04 + Math.random() * 0.15,
      0.012,
      0.02 + Math.random() * 0.2,
      Math.random() * 6,
      0.4,
    )
  }
  // Soaked paper from the ticket office. Curl each edge above the grout.
  const news = texture(512, 640, (c, w, h) => {
    c.fillStyle = '#a59b85'
    c.fillRect(0, 0, w, h)
    c.textAlign = 'center'
    c.fillStyle = '#262324'
    c.font = '64px Anton'
    c.fillText('ASHFORD POST', w / 2, 80, w - 32)
    c.fillRect(21, 94, 470, 5)
    c.font = '42px Anton'
    c.fillText('LAST SERVICE SUSPENDED', w / 2, 157, w - 44)
    for (let col = 0; col < 3; col++)
      for (let j = 0; j < 47; j++) c.fillRect(23 + col * 158, 178 + j * 9, 110 + Math.random() * 33, 4)
    for (let j = 0; j < 11000; j++) {
      c.fillStyle = j % 2 ? '#0e060425' : '#ddd5b836'
      c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 7, 1 + Math.random() * 2)
    }
    for (let i = 0; i < 12; i++) {
      const x = Math.random() * w,
        y = Math.random() * h
      const dirt = c.createRadialGradient(x, y, 0, x, y, 142)
      dirt.addColorStop(0, '#352c1cac')
      dirt.addColorStop(1, '#30292000')
      c.fillStyle = dirt
      c.fillRect(0, 0, w, h)
    }
  })
  const paper = lit(news, { specular: 0x332e28, side: T.DoubleSide })
  for (let i = 0; i < 30; i++) {
    const page = new T.PlaneGeometry(0.31, 0.405, 5, 4),
      pos = page.attributes.position
    for (let j = 0; j < pos.count; j++)
      pos.setZ(
        j,
        0.011 * Math.cos(28 * pos.getX(j) + i) + (0.013 * Math.random() * Math.abs(pos.getY(j))) / 0.2,
      )
    page.computeVertexNormals()
    const x = (i % 2 === 0 ? 1 : -1) * (0.72 + 5.5 * Math.random())
    b.add(paper, i % 3 ? 0xdac5a8 : 0x9d9995, page, x, 0.032, Math.random() * 17 - 8, -H, Math.random() * 6)
  }
  // Enclosing walls and a vaulted glass roof.
  for (const z of [-18.1]) {
    box(tile, white, 0, 3, z, 14.2, 6, 0.2, 0, 2.5)
    box(iron, white, 0, 7.5, z, 14, 3, 0.25, 0, 3)
    box(iron, white, 0, 1, z, 14, 2, 0.3, 0, 2)
  }
  for (const x of [-7.2]) {
    for (const [z, d] of [
      [-12.75, 10.5],
      [2.75, 14.5],
    ]) {
      box(tile, white, x, 3, z, 0.38, 6, d, 0, 2.8)
      for (const y of [0.25, 1.12, 3.32, 4.4]) box(iron, white, x, y, z, 0.48, 0.17, d, 0, 1)
    }
    box(tile, white, x, 4.5, -6, 0.38, 3, 3, 0, 2.8)
    for (let j = 0; j < 4; j++)
      cyl(iron, j === 1 ? 0xffb090 : 0xceefff, x * 0.93, 4.85 + j * 0.25, -4, 0.086, 28, H)
  }
  const glass = neon(rain[2])
  // Tile only the cracked panes, keeping the moon out of the repeating section.
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor *= texture2D(map,vec2(.38, .01)+.60*abs(fract(vMapUv*.5)*2.-1.));',
    )
  }
  for (let i = 0; i < 20; i++) {
    const a = (pi * (i + 0.5)) / 20,
      xx = 7.1 * Math.cos(a),
      yy = 4.5 + 3.8 * Math.sin(a),
      slope = Math.atan2(-3.8 * Math.cos(a), 7.1 * Math.sin(a))
    box(
      glass,
      i % 4 === 1 ? 0x92baca : 0x698d9d,
      xx,
      yy,
      -4,
      Math.hypot(7.1 * Math.sin(a), 3.8 * Math.cos(a)) * 0.16,
      0.08,
      28,
      0,
      3.6,
      slope,
    )
    box(iron, white, xx, yy - 0.1, -4, 0.08, 0.15, 28, 0, 2)
    for (let z = -18; z <= 10; z += 2)
      box(
        iron,
        white,
        xx * 0.99,
        yy - 0.2,
        z,
        Math.hypot(7.1 * Math.sin(a), 3.8 * Math.cos(a)) * 0.17,
        0.18,
        0.1,
        0,
        1,
        slope,
      )
  }
  for (const [x, z] of pillars) {
    box(tile, white, x, 2.8, z, 0.73, 5.6, 0.73, 0, 2.34)
    for (const [y, w, h] of [
      [0.45, 0.88, 0.9],
      [1, 0.86, 0.1],
      [2.7, 0.78, 0.22],
      [4.8, 0.9, 0.3],
      [5.18, 1.1, 0.52],
      [5.59, 1.28, 0.26],
    ])
      box(iron, white, x, y, z, w, h, w, 0, 0.78)
    for (const a of [-1, 1]) {
      for (const k of [-1, 1])
        box(iron, 0xffd9ab, x + a * 0.36, 2.9, z + k * 0.36, 0.056, 3.76, 0.056, 0, 0.8)
      box(iron, white, x - a * 0.79, 6.15, z, 0.21, 2.54, 0.26, 0, 1, a * 0.75)
    }
    box(solid, black, x, 2.25, z + 0.4, 0.28, 0.64, 0.1)
    box(glow, x < 0 ? red : cyan, x, 2.25, z + 0.46, 0.14, 0.48, 0.03)
    halo(x, 2.25, z + 0.56, 1.8, x < 0 ? red : cyan)
  }
  for (let z = -12; z <= 7; z += 6) {
    box(iron, white, 0, 6.87, z, 12, 0.38, 0.24, 0, 1.1)
    for (const x of [-1.05, 1.05]) cyl(solid, black, x, 5.6, z, 0.025, 2.6)
    box(iron, white, 0, 4.5, z, 2.65, 0.14, 0.54, 0, 1)
    for (const a of [-0.17, 0.17]) cyl(glow, 0xd2ffff, 0, 4.4, z + a, 0.047, 2.42, 0, H)
    halo(0, 4.28, z, 4, 0x95faff, 0.54)
    for (let j = 0; j < 3; j++) {
      const curve = new T.CatmullRomCurve3([
        V(-6, 6, z),
        V(-2, 4.35 - j * 0.3, z + 0.43),
        V(3, 5.8, z),
        V(6, 4.25, z - 0.8),
      ])
      b.add(solid, black, new T.TubeGeometry(curve, 24, 0.024, 5), 0, 0, 0)
    }
  }
  // Suspended cable tray. The broad underside is the Skitter's travel surface.
  box(iron, 0x817572, 1.98, 5.27, -1, 1.55, 0.16, 15, 0, 1.62)
  for (const a of [-1, 1]) {
    box(iron, steel, 1.98 + a * 0.77, 5.43, -1, 0.06, 0.38, 15, 0, 0.74)
    for (let i = 0; i < 4; i++)
      cyl(iron, i === 1 ? rust : steel, 1.98 + a * (0.12 + i * 0.16), 5.46, -1, 0.068, 15, H)
    for (let z = -8; z <= 6; z += 2) {
      cyl(iron, steel, 1.98 + a * 0.68, 6.49, z, 0.021, 2.5)
      box(iron, rust, 1.98 + a * 0.676, 5.16, z, 0.108, 0.068, 0.29)
      cyl(iron, brass, 1.98 + a * 0.68, 5.12, z, 0.036, 0.042)
    }
  }
  for (let z = -8; z <= 6; z += 0.52) box(iron, 0x958373, 1.98, 5.18, z, 1.51, 0.036, 0.047, 0, 0.55)
  box(iron, 0x817572, 0, 6.75, -14, 2.3, 0.15, 7.8, 0, 1.3)
  const neonGlass = neon(rain[3])
  // Westbound rolling stock.
  for (const [z, d] of [
    [-8.725, 2.45],
    [2.725, 14.45],
  ]) {
    box(iron, white, -7.33, 1.91, z, 0.7, 3.82, d, 0, 2)
    for (const y of [0.35, 0.62, 1.38, 3.18, 3.56])
      box(solid, y === 1.38 ? brass : 0x782519, -6.94, y, z, 0.12, 0.13, d)
  }
  for (let j = -9; j <= 9; j += 2) {
    if (j === -7 || j === -5) continue
    box(solid, steel, -6.9, 2.32, j, 0.15, 1.35, 1.72)
    box(iron, white, -6.82, 2.32, j, 0.065, 1.23, 1.59)
    box(neonGlass, j % 3 === 0 ? 0xab5227 : 0x40606a, -6.78, 2.32, j, 1.45, 1.1, 0.02, H)
    for (const y of [1.95, 2.65]) box(solid, black, -6.74, y, j, 0.04, 0.05, 1.53)
    box(solid, steel, -6.72, 2.3, j, 0.04, 1.23, 0.055)
  }
  for (const j of [-8, -4, 0, 8]) {
    box(iron, 0xb8bfc2, 7, 1.5, j, 0.15, 3, 2.6, 0, 2)
    for (let y = 0; y < 3; y += 0.15) box(solid, black, 6.9, y, j, 0.075, 0.032, 2.6)
    box(glow, red, 6.88, 3.3, j, 0.1, 0.08, 1.6)
    halo(6.7, 3.25, j, 2, red)
  }
  const container = lit(rain[1], { specular: 0x404548, shininess: 32 })
  for (const [x, z, w, d, h] of crates) {
    box(container, white, x, h / 2, z, w, h, d)
    for (const y of [0.08, h - 0.09]) box(iron, white, x, y, z, w + 0.06, 0.13, d + 0.06, 0, 0.47)
    for (const a of [-1, 1]) box(iron, steel, x + a * w * 0.465, h / 2, z, 0.064, h + 0.03, d + 0.05, 0, 0.4)
  }
  for (const a of [-1, 1]) {
    box(stone, white, a * 4.5, 3, -10, 5, 6, 0.64, 0, 5.4)
    box(iron, white, a * 4.5, 1, -10, 5, 2, 0.69, 0, 1.7)
    box(iron, white, a * 2.05, 2, -10, 0.25, 4, 0.8, 0, 1.2)
    sign(a < 0 ? '01   ASHFORD' : '02   ASHFORD', a * 4.52, 3.35, -9.57, 3, 0.65, 0, '#e5fff9')
  }
  box(iron, white, 0, 5, -10, 4, 2, 0.76, 0, 2)
  const dark = neon(lightmap, { transparent: true, depthWrite: false, opacity: 0.93 })
  for (const [x, z, w, d] of [...crates, ...pillars]) {
    for (const size of [1.72, 3])
      b.add(dark, 0x000000, new T.PlaneGeometry(w * size, d * size), x, 0.028, z, -H)
  }
  // Shafts of light in the station haze.
  const shaftMap = texture(128, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#d1ffff00')
    g.addColorStop(0.054, '#d1ffff4a')
    g.addColorStop(0.15, '#c3ffff2c')
    g.addColorStop(1, '#82caca00')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.globalCompositeOperation = 'destination-in'
    const feather = c.createLinearGradient(0, 0, w, 0)
    feather.addColorStop(0, '#0000')
    feather.addColorStop(0.5, '#000')
    feather.addColorStop(1, '#0000')
    c.fillStyle = feather
    c.fillRect(0, 0, w, h)
  })
  const shaft = neon(shaftMap, {
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  })
  for (const z of [-12, -6, 0, 6]) {
    for (const a of [-0.32, 0.32]) b.add(shaft, white, new T.PlaneGeometry(3.2, 4.44), 0, 2.18, z, 0, a)
  }
  const door = group(scene),
    d = new Batch()
  d.box(iron, white, 0, 2, -10, 4, 4, 0.48, 0, 2)
  for (let i = 0; i < 22; i++) d.box(solid, steel, 0, i * 0.18, -9.74, 4, 0.042, 0.08)
  for (let i = 0; i < 14; i++)
    d.box(solid, i % 2 ? 0xe6a844 : black, (i - 6.5) * 0.267, 0.28, -9.64, 0.22, 0.46, 0.025, 0, 0, -0.32)
  d.build(door)
  sign('NORTH  ↑  RELAY', 0, 4.37, -9.5, 3.62, 0.64)
  sign('TICKET HALL   /   VOLT', 0, 3.9, 9.74, 4, 0.8, pi)
  box(iron, white, 0, 7, 10, 14, 4, 0.35, 0, 2)
  for (const [key, [x, z]] of Object.entries(stations)) {
    if (!['power', 'exit', 'boost', 'med'].includes(key)) continue
    const angle = key === 'power' ? 0 : x < 0 ? H : -H,
      col = key === 'med' ? 0x52ff9a : key === 'exit' ? 0xffb040 : cyan
    box(iron, white, x, 1, z, 1.3, 2, 0.44, angle, 0.94)
    for (const y of [0.26, 1.8])
      box(glow, col, x + 0.26 * Math.sin(angle), y, z + 0.26 * Math.cos(angle), 1.1, 0.07, 0.07, angle)
    sign(
      { exit: 'LAST TRAIN', med: '+ MEDICAL', power: 'POWER', boost: 'AMPLIFIER' }[key],
      x,
      2.48,
      z,
      2.45,
      0.5,
      angle,
      '#caffec',
    )
    halo(x + 0.34 * Math.sin(angle), 1.8, z + 0.34 * Math.cos(angle), 1.45, col)
  }
  // Suspended station clock.
  const face = texture(512, 512, (c, w, h) => {
    c.fillStyle = '#d8d7c0'
    c.fillRect(0, 0, w, h)
    c.translate(256, 256)
    c.fillStyle = '#131417'
    for (let i = 0; i < 60; i++) {
      c.rotate(pi / 30)
      c.fillRect(-5, -241, i % 5 ? 5 : 13, i % 5 ? 18 : 49)
    }
  })
  cyl(solid, black, 0, 4.3, -4.2, 0.73, 0.22, H, 0, 48)
  b.add(neon(face), white, new T.CircleGeometry(0.65, 48), 0, 4.3, -4.08)
  const hands = group(scene, 0, 4.3, -4.068),
    pointers = new Batch()
  pointers.box(solid, black, 0.171, 0.083, 0, 0.046, 0.63, 0.012, 0, 0, -1.12)
  pointers.box(solid, black, -0.088, 0.174, 0, 0.036, 0.54, 0.012, 0, 0, 0.52)
  pointers.cyl(solid, brass, 0, 0, 0.013, 0.043, 0.02, H)
  pointers.build(hands)
  cyl(solid, black, 0, 5.7, -4.2, 0.04, 2.1)
  const board = sign('ASHFORD   •   TERMINAL', 0, 3.19, -4.17, 4.25, 0.64, 0, '#e3f2dc')
  const normal = board.map
  const warning = texture(768, 160, (ctx, w, h) => {
    ctx.fillStyle = '#200506'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#ff6341'
    ctx.shadowBlur = 12
    ctx.shadowColor = '#ff260c'
    ctx.font = '102px Anton'
    ctx.textAlign = 'center'
    ctx.fillText("DON'T LOOK AWAY", 384, 124, 682)
    ctx.shadowBlur = 0
    ctx.fillStyle = '#0005'
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1)
    for (let j = 0; j < 250; j++) ctx.fillRect(Math.random() * w, Math.random() * h, Math.random() * 65, 0.9)
  })
  const windowHit = trainGlass(scene, rain[0])
  const hospital = westWing(world, maps, velvet, west, faces, { sign, halo, dark })
  sign('←   WEST WING', -3.75, 3.39, 0.43, 2.25, 0.46, 0, '#ffc482')
  const infirmary = clinicWing(scene, maps, clinic, outfit, { halo, sign, dark, relay })
  const extension = south(scene, maps, outfit, velvet, annex, { halo, sign, dark })
  const wing = cinema(scene, maps, outfit, velvet, film, { point, halo, sign, shaft, dark })
  const service = serviceWing(scene, maps, west, exchange, rain, {
    halo,
    sign,
    dark,
    beacon,
    emergency,
    keyLight,
  })
  const flood = floodWing(world, maps, outfit, { sign, relay })
  sign('PUMPS   ←', -6.9, 3.31, -5.97, 2.06, 0.424, Math.PI / 2, '#a1e6cb')
  b.build(scene)
  const showRuins = ruins(world, maps, decay, velvet, dark, exchange, scene)
  const platform = platformZero(lower, maps, outfit, { halo, sign, dark, relay })
  b.build(lower)
  const mist = []
  for (let j = 0; j < 14; j++) {
    const cloud = halo(Math.random() * 12 - 6, 0.32, Math.random() * 27 - 17, 4, 0x789bb2, 0.033)
    cloud.scale.set(8, 1.55, 1)
    mist.push(cloud)
  }
  const motes = new T.BufferGeometry(),
    pos = []
  for (let j = 0; j < 1300; j++) pos.push(Math.random() * 27 - 7, Math.random() * 7, Math.random() * 28 - 18)
  motes.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const dust = new T.Points(
    motes,
    new T.PointsMaterial({
      size: 0.012,
      map: lightmap,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      color: 0xc2e6e1,
    }),
  )
  scene.add(dust)
  return (s, camera, hand) => {
    // The solid dispatch wall and staggered portals occlude the main
    // station. Keep the lights and west wing on the shared root.
    scene.visible = !(s.p.x < -20.82 && s.p.z > 21.28)
    lower.visible = s.p.x < 2 && s.p.z > 10
    clock.value = s.time
    let n = 0
    for (let x = -2; x <= 2; x++)
      for (let z = -2; z <= 1; z++) {
        const phase = T.MathUtils.euclideanModulo(clock.value * 0.75 + x * 0.23 + z * 0.31, 1)
        drop.position.set(3.2 * x + 0.42, 6.25 * (1 - phase * phase), 6 * z - 0.9)
        drop.scale.y = 0.21 + phase
        drop.updateMatrix()
        drops.setMatrixAt(n++, drop.matrix)
      }
    drops.instanceMatrix.needsUpdate = true
    mist.forEach((cloud, i) => (cloud.position.x = 4.5 * Math.sin(s.time * 0.18 + i * 2.6)))
    dust.position.y = (-s.time * 0.21) % 1
    door.visible = !s.gate
    wing(s, camera, hand)
    extension(s, camera)
    hospital(s, camera)
    showRuins(camera)
    const night = s.dark > 0
    const d = s.dread
    windowHit(s)
    const visit = s.visitor
    board.map = visit && visit.phase !== 'scatter' ? warning : normal
    board.color.setScalar(board.map === normal ? 0.56 : 2.15)
    hands.rotation.z = visit ? Math.PI * 2 * T.MathUtils.smoothstep(visit.age, 0, 1.28) : 0
    world.fog.density = 0.066 + 0.046 * d
    world.fog.color.setRGB(0.0013 - 0.001 * d, 0.0045 - 0.0035 * d, 0.007 - 0.005 * d)
    lamps.value = night ? 0.011 : 0.29 - 0.27 * d
    neonGlass.color.setHex(night ? 0x714939 : 0xffffff).multiplyScalar(0.41 - 0.36 * d)
    glow.color.setHex(night ? 0x52201b : 0xffffff).multiplyScalar(0.54 - 0.52 * d)
    glass.color.setHex(night ? 0x24404b : 0xffffff).multiplyScalar(0.34 - 0.33 * d)
    shaft.color.setHex(night ? 0x331e18 : 0xffffff).multiplyScalar(0.24 - 0.23 * d)
    hemi.intensity = night ? 0.016 : 0.091 - 0.066 * d
    moon.intensity = night ? 0.014 : 0.062 - 0.046 * d
    keyLight.intensity = night ? 0.23 : 8.35 - 8.1 * d
    beacon.intensity = night ? 1.25 : 7.9 + 1.4 * Math.sin(4 * s.time)
    emergency.intensity = night ? 0.5 : 5.8 - 5.1 * d
    relay.intensity = (s.power ? 20 : 2.8) * (1 - 0.94 * d)
    beacon.intensity *= 1 - 0.81 * d
    service(s, camera)
    infirmary(s)
    platform(s)
    flood(s)
  }
}
