import * as T from './assets/three.module.min.js'
import { Batch, lit, texture, V, group } from './geometry.js'
import { walls, pillars, crates } from './survival.js'

const H = Math.PI / 2
// Store short-range contact shadows around walls, counters and columns in one
// plan view. Only low surfaces sample them. Tall surfaces receive damp streaks.
function occlusion() {
  const map = texture(1024, 1024, (c, w) => {
    c.fillStyle = 'white'
    c.fillRect(0, 0, w, w)
    c.scale(w / 51, w / 52)
    c.translate(30, 18.5)
    for (const [x, z, b, d, height] of [
      ...walls,
      [1.5, -18.25, 37, 0.5, 6],
      [6.5, 33.25, 27, 0.5, 5],
      [-29.25, 2, 0.5, 39, 5],
      [20.25, 8, 0.5, 51, 5],
    ]) {
      for (let i = 0; i < 13; i++) {
        const r = 0.014 + 0.007 * i * i * Math.min(1, height)
        c.fillStyle = 'rgba(0,0,0,' + (0.16 - i * 0.011) + ')'
        c.beginPath()
        c.roundRect(x - b / 2 - r, z - d / 2 - r, b + 2 * r, d + 2 * r, r)
        c.fill()
      }
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}
function patina(scene, surfaces, rust, plaster) {
  const field = occlusion()
  const visited = new Set()
  scene.traverse((o) => {
    const mat = o.material
    if (
      o.userData.smallDebris ||
      !mat?.isMeshPhongMaterial ||
      !surfaces.includes(mat.map) ||
      visited.has(mat)
    )
      return
    visited.add(mat)
    const previous = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    mat.customProgramCacheKey = () => key + '-erosion'
    mat.bumpMap = mat.map
    mat.bumpScale = mat.map === surfaces[2] ? 0.053 : 0.036
    mat.onBeforeCompile = function (shader, renderer) {
      previous.call(this, shader, renderer)
      shader.uniforms.contactField = { value: field }
      shader.uniforms.oxide = { value: rust }
      shader.uniforms.plasterRelief = { value: plaster }
      shader.vertexShader =
        'varying vec3 buildingPoint; varying vec2 grainUV;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
       #include <begin_vertex>
       buildingPoint=(modelMatrix*vec4(position,1.)).xyz;
       // Independent of the box UVs, across adjacent panels. Only one
       // detail lookup in the fragment shader for all three projections.
       vec3 faceN=abs(mat3(modelMatrix)*normal);
       grainUV=(faceN.y>max(faceN.x,faceN.z)?buildingPoint.xz:
              vec2(buildingPoint.x+buildingPoint.z,buildingPoint.y))*vec2(.636,.725);
     `,
        )
      shader.fragmentShader =
        'varying vec3 buildingPoint; varying vec2 grainUV; uniform sampler2D contactField; uniform sampler2D oxide; uniform sampler2D plasterRelief;\n' +
        shader.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
       #include <map_fragment>
       vec3 pWorld=buildingPoint;
       vec2 uvPlan=(pWorld.xz+vec2(30.,18.5))/vec2(51.,52.);
       float contact=texture2D(contactField,vec2(uvPlan.x,1.-uvPlan.y)).r;
       float base=1.-smoothstep(0.,.94,pWorld.y);
       float ceiling=smoothstep(3.4,5.35,pWorld.y);
       vec2 drip=vec2((pWorld.x+pWorld.z)*.26,pWorld.y*.083);
       vec3 dirt=texture2D(oxide,drip).rgb;
       float stain=smoothstep(.01,.106,dirt.r);
       float buildUp=clamp(ceiling*.32+base*.64+.29*stain,0.,.86);
       diffuseColor.rgb*=mix(vec3(1.),vec3(.51,.41,.32)+dirt*1.65,buildUp);
       diffuseColor.rgb*=mix(1.,.24+.76*contact,base);
       vec3 chip=texture2D(plasterRelief,grainUV).rgb;
       float grit=smoothstep(.015,.32,chip.g);
       float salt=clamp(base*.45+stain*.5+ceiling*.29,0.,1.);
       float wetPatch=smoothstep(.23,.79,salt+grit*.33)*(.38+.62*grit);
       diffuseColor.rgb*=(.74+.32*stain+grit*.29)*(1.-.31*wetPatch);
       diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.41,.34)+chip*2.55,salt*.69);
       diffuseColor.rgb*=1.-.33*(1.-grit)*exp(-3.*max(.0,pWorld.y));
     `,
          )
          .replace(
            '#include <specularmap_fragment>',
            `
        #include <specularmap_fragment>
        specularStrength*=.31+2.57*wetPatch+grit*.29;
        `,
          )
    }
  })
}

// Distressed public notices, written and printed for this station.
function notices(rand) {
  const t = texture(1024, 1024, (c) => {
    const titles = ['QUARANTINE', 'EVACUATION', 'MISSING', 'SERVICE ENDS']
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate((i % 2) * 512, Math.floor(i / 2) * 512)
      c.beginPath()
      c.rect(0, 0, 512, 512)
      c.clip()
      c.fillStyle = ['#c7ab68', '#d5d2b3', '#d4c9af', '#94a29e'][i]
      c.fillRect(0, 0, 512, 512)
      c.fillStyle = i % 2 ? '#2e3637' : '#602119'
      c.fillRect(14, 18, 484, 98)
      c.fillStyle = '#e2dec6'
      c.textAlign = 'center'
      c.font = '72px Anton'
      c.fillText(titles[i], 256, 99, 442)
      c.fillStyle = '#292825'
      c.font = 'bold 23px monospace'
      c.fillText(
        ['ASHFORD PUBLIC HEALTH', 'TERMINAL ROUTE MAP', 'HAVE YOU SEEN HIM?', 'NOTICE TO PASSENGERS'][i],
        256,
        149,
        458,
      )
      if (i === 2) {
        c.fillRect(158, 162, 196, 185)
        c.fillStyle = '#888277'
        c.beginPath()
        c.ellipse(255, 234, 48, 62, 0, 0, 7)
        c.fill()
        c.beginPath()
        c.ellipse(255, 341, 91, 56, 0, Math.PI, 2 * Math.PI)
        c.fill()
      } else if (i === 0) {
        c.font = '114px Anton'
        c.fillText('KEEP OUT', 256, 294, 412)
        c.fillRect(41, 310, 430, 7)
      } else {
        for (let l = 0; l < 4; l++) {
          c.strokeStyle = ['#7f3329', '#83642b', '#353931', '#376763'][l]
          c.lineWidth = 7
          c.beginPath()
          c.moveTo(44, 205 + 31 * l)
          c.lineTo(164, 205 + 31 * l)
          c.lineTo(215 + l * 16, 298 - l * 32)
          c.lineTo(460, 298 - l * 32)
          c.stroke()
        }
        for (let j = 0; j < 9; j++) c.fillRect(38 + j * 53, 201 + (j % 4) * 30, 12, 12)
      }
      for (let j = 0; j < 13; j++) c.fillRect(48, 360 + 9 * j, 312 + rand() * 98, 4)
      for (let j = 0; j < 32; j++) {
        c.fillStyle = 'rgba(42,21,6,' + rand() * 0.21 + ')'
        c.fillRect(rand() * 512, rand() * 512, rand() * 38, rand() * 297)
      }
      c.globalCompositeOperation = 'destination-out'
      for (let j = 0; j < 4600; j++) c.fillRect(rand() * 512, rand() * 512, rand() * 6, rand() * 1.8)
      for (let j = 0; j < 68; j++) c.fillRect(rand() * 512, 509 - rand() ** 4 * 94, 5 + rand() * 26, 110)
      c.restore()
    }
  })
  return lit(t, { alphaTest: 0.46, side: T.DoubleSide, specular: 0x0a0a0a })
}

export function ruins(scene, maps, decay, velvet, dark, exchange, detailRoot = scene) {
  let seed = 29031
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const [, tile, slab, rust] = decay
  // Keep the south wing out of the draw list when looking north.
  const hall = new Batch(),
    annex = new Batch()
  let b = hall
  const metal = lit(rust),
    masonry = lit(slab),
    ceramic = lit(tile),
    insulation = lit(),
    paper = notices(rand)
  const strip = (points, r = 0.017, col = 0x1c1917, mat = insulation) => {
    const curve = new T.CatmullRomCurve3(points.map((p) => V(...p)))
    b.add(mat, col, new T.TubeGeometry(curve, Math.max(6, points.length * 2), r, 5), 0, 0, 0)
  }
  function poster(i, x, y, z, w, ang = 0, lean = 0) {
    const geo = new T.PlaneGeometry(w, w * 1.24, 7, 9)
    const { uv, position } = geo.attributes
    for (let j = 0; j < position.count; j++) {
      const u = uv.getX(j),
        v = uv.getY(j)
      position.setZ(
        j,
        0.006 +
          0.041 * (1 - v) ** 5 +
          0.008 * Math.sin(18 * u + 4 * v) * (0.24 + 0.76 * (1 - v)) +
          0.012 * (u - 0.5) ** 2,
      )
      uv.setXY(j, ((i % 2) + 0.005 + 0.99 * u) * 0.5, ((i < 2 ? 1 : 0) + 0.005 + 0.99 * v) * 0.5)
    }
    geo.computeVertexNormals()
    geo.rotateZ(lean)
    b.add(paper, 0xffffff, geo, x, y, z, 0, ang)
  }
  for (const [x, z] of pillars) {
    poster(x < 0 ? 2 : 0, x, 1.57, z + 0.372, 0.41, 0, rand() * 0.23 - 0.15)
    poster(z === 0 ? 1 : 3, x - 0.371 * Math.sign(x), 2.08, z, 0.49, -H * Math.sign(x), rand() * 0.25 - 0.13)
    // Broken frames around the caged emergency lights.
    for (let j = -2; j < 3; j++) b.box(metal, 0xbeb69e, x, 2.25 + j * 0.104, z + 0.49, 0.218, 0.012, 0.035)
    for (const a of [-1, 1]) {
      b.box(metal, 0xbeb69e, x + a * 0.11, 2.25, z + 0.49, 0.024, 0.55, 0.05)
      strip(
        [
          [x + a * 0.3, 4.8, z + 0.4],
          [x + a * 0.3, 3.44, z + 0.39],
          [x + a * 0.26, 2.82, z + 0.44],
          [x + a * 0.07, 2.63, z + 0.448],
        ],
        0.015,
      )
    }
  }
  for (const [x, z, a] of [
    [-4.82, -9.655, 0],
    [4.45, -9.65, 0],
    [-5.28, 9.785, Math.PI],
    [8.83, 9.775, Math.PI],
    [19.98, -2, -H],
    [-16.8, -3.65, H],
    [-7.51, 11.64, -H],
    [2.21, 18.1, H],
    [17.9, 10.22, 0],
    [11.21, 14, H],
  ]) {
    for (let j = 0; j < 3; j++) {
      const dx = (j - 1) * 0.49
      poster(
        Math.floor(rand() * 4),
        x + Math.cos(a) * dx,
        1.71 + rand() * 0.4,
        z - Math.sin(a) * dx,
        0.45 + rand() * 0.15,
        a,
        0.26 * rand() - 0.14,
      )
    }
  }
  // Debris clusters hug existing collision footprints. Slab edges are split
  // and chipped, and each piece has thickness when viewed from floor level.
  const rubble = (x, z, count, size = 1) => {
    b = z > 10 ? annex : hall
    b.add(dark, 0, new T.PlaneGeometry(2.65 * size, 2.2 * size), x, 0.023, z, -H)
    for (let i = 0; i < count; i++) {
      const a = rand() * 6.28,
        d = 0.82 * rand() ** 1.5
      const w = (0.04 + 0.29 * rand() ** 2) * size * (1 - d * 0.74)
      const r = w * (0.39 + 0.58 * rand()),
        h = w * (0.11 + rand() * 0.38)
      const plasterChip = i % 4 === 0
      const shape = new T.BoxGeometry(w, plasterChip ? h * 0.41 : h, r)
      const p = shape.attributes.position
      const tilt = (rand() - 0.5) * 0.35
      const cut = rand() * 0.52
      for (let k = 0; k < p.count; k++) {
        const X = p.getX(k),
          Z = p.getZ(k)
        p.setXYZ(k, X + (X > 0 && Z > 0 ? -cut * w : 0), p.getY(k) + tilt * Z, Z + X * 0.17)
      }
      shape.computeVertexNormals()
      const px = x + Math.cos(a) * d * size,
        pz = z + Math.sin(a) * d * 0.8 * size
      b.add(
        plasterChip ? ceramic : masonry,
        [0xd8cec0, 0x995b40, 0x8d826e, 0xc9bbab, 0xb98f70][i % 5],
        shape,
        px,
        h * 0.44 + rand() * 0.057 * (1 - d) + 0.007,
        pz,
        0,
        rand() * 6,
        0,
        0.57,
      )
    }
  }
  for (const [x, z] of pillars) rubble(x - Math.sign(x) * 0.43, z - 0.38, 23, 1.15)
  for (const [x, z] of crates) rubble(x + 0.48, z + 0.6, 19)
  for (const [x, z] of [
    [-0.94, 3.71],
    [1.35, -0.88],
    [-6.35, 3.44],
    [6.51, -4.7],
    [2.17, -9.2],
    [-4.7, 9.39],
    [1.6, 15.44],
    [9.47, 10.68],
    [19.25, 11.25],
    [11.65, 16.43],
    [-15.71, -8.77],
    [-7.89, -3.86],
    [-16.53, 8.64],
    [-12.74, 10.5],
    [-15.41, 18.71],
    [8.43, 9.31],
    [13.52, 0.59],
    [19.37, -4.11],
    [12.04, -17.4],
    [-1.21, -17.17],
  ]) {
    rubble(x, z, 18, 1.28)
    if (rand() < 0.7) rubble(x + 0.46, z + 0.53, 12, 0.94)
  }
  // Torn cable bundles emerge from snapped conduit in the ceiling.
  for (const [x, z, h] of [
    [-3.1, -0.61, 5.55],
    [3.81, 2.25, 5.8],
    [4.85, -6.8, 5.28],
    [-4, 6, 5.6],
    [0.56, -14, 6.76],
    [-13.75, -3.34, 5],
    [-14.94, 7.2, 4.92],
    [-10.34, 15.22, 5],
    [-3.4, 12, 5],
    [7.91, 17.37, 5],
    [15.53, 11.16, 5],
    [10.69, 2.15, 4.9],
    [14, -6.5, 4.9],
    [17.1, -13.92, 4.9],
  ]) {
    b = z > 10 ? annex : hall
    b.box(metal, 0x999187, x, h, z, 1.08, 0.28, 0.67, 0.14, 0.9)
    for (const side of [-1, 1]) {
      b.box(metal, 0x8a847a, x + side * 0.24, h + 1.22, z - side * 0.3, 0.028, 2.48, 0.028)
    }
    for (let j = 0; j < 5; j++) {
      const a = (j - 2) * 0.094
      const k = 1.16 + rand() * 2.05
      const end = [x + a + 0.34 * Math.sin(j * 3.3), h - k, z + 0.37 * rand()]
      strip(
        [
          [x + a, h, z],
          [x + a + 0.22, h - 0.32, z + 0.16],
          [x + a + 0.04, h - 0.72, z - 0.08],
          [x + a - 0.13, h - 0.85 * k, z + 0.13],
          end,
        ],
        0.011 + rand() * 0.017,
        j % 3 ? 0x211d1a : 0x613529,
      )
      b.cyl(metal, 0xffac70, end[0], end[1] - 0.04, end[2], 0.009, 0.104, 0.2, 0, 5)
    }
  }
  b = hall
  for (let i = 0; i < 4; i++) {
    strip(
      [
        [-3.32, 5.5, -0.58],
        [-2.78, 3.55 + 0.2 * i, -0.54],
        [-1.63, 3.21 + 0.21 * i, -0.15],
        [-1.1, 4.44, 0],
        [-1.28, 7.68, 0.13],
      ],
      0.019,
    )
    strip(
      [
        [4.26, 5.3, 2.3],
        [5.04, 3.23 + i * 0.14, 2.14],
        [6.05, 2.72 + i * 0.21, 0.83],
        [6.77, 4.7, -0.7],
      ],
      0.021,
    )
  }
  // Splintered boards and torn material on sealed window bays.
  const timber = lit(velvet[2])
  for (const [x, z, a] of [
    [6.78, -0.19, -H],
    [6.79, 8, -H],
    [-6.63, 3, H],
    [-6.65, -1, H],
    [-5.7, 20.36, Math.PI],
    [19.74, -7, -H],
    [-16.91, -8.4, H],
  ]) {
    b = z > 10 ? annex : hall
    for (let i = 0; i < 3; i++) {
      const geometry = new T.BoxGeometry(1.91 + rand() * 0.24, 0.142 + rand() * 0.061, 0.054)
      geometry.rotateZ((rand() - 0.5) * 0.7)
      const depth = 0.014 + i * 0.052
      b.add(
        timber,
        i === 1 ? 0xbeae94 : 0x927c68,
        geometry,
        x + depth * Math.sin(a),
        1.67 + i * 0.42,
        z + depth * Math.cos(a),
        0,
        a,
      )
    }
  }
  const debris = group(detailRoot)
  hall.build(debris)
  annex.build(debris)
  for (const part of debris.children) {
    part.geometry.computeBoundingBox()
    part.geometry.boundingBox.expandByScalar(0.5)
    part.receiveShadow = true
    part.userData.smallDebris =
      part.material === masonry || part.material === ceramic || part.material === dark
  }
  patina(scene, [...maps, ...exchange, velvet[1], velvet[2], velvet[3]], rust, exchange[1])
  const frustum = new T.Frustum(),
    projection = new T.Matrix4()
  return (camera) => {
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (const part of debris.children) part.visible = frustum.intersectsBox(part.geometry.boundingBox)
  }
}
