import { condensation } from './finish.js'
import * as T from './assets/three.module.min.js'
import { Batch, group, lit, mesh, texture } from './geometry.js'

// Estimate the elbow from a shoulder, tracked wrist and an outward bend.
// The controller always owns the glove pose. Only the cloth follows this
// joint, so bringing both hands together cannot move either controller.
function jacket(hand, canvas, side) {
  const geo = new T.CylinderGeometry(1, 1, 1, 32, 44, false)
  const pos = geo.attributes.position,
    uv = geo.attributes.uv,
    colors = []
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) + 0.5
    const x = pos.getX(i),
      z = pos.getZ(i),
      a = Math.atan2(z, x)
    const ridge =
      Math.sin(t * 49 + 1.46 * Math.sin(2 * a + t * 8)) +
      0.46 * Math.cos(33 * t - 2.4 * a) +
      0.28 * Math.sin(83 * t + 3 * a)
    const folds = T.MathUtils.smoothstep(t, 0, 0.16) * (1 - T.MathUtils.smoothstep(t, 0.84, 1))
    const cuff = T.MathUtils.smoothstep(t, 0.095, 0.135) * (1 - T.MathUtils.smoothstep(t, 0.14, 0.18))
    const seam = Math.pow(Math.abs(z), 64)
    const radius =
      (0.041 +
        0.026 * T.MathUtils.smoothstep(t, 0.026, 0.73) +
        0.007 * folds +
        0.006 * cuff +
        0.003 * seam +
        0.0045 * folds * ridge) *
      (1 - 0.19 * T.MathUtils.smoothstep(t, 0.85, 1))
    pos.setXYZ(i, x * radius, t * 0.287, z * radius * 0.93)
    const shade =
      (0.81 + folds * 0.178 * ridge + 0.25 * cuff + 0.17 * seam) *
      (1 - 0.68 * T.MathUtils.smoothstep(t, 0.83, 1))
    // A faded ochre thread catches light along the folded cuff.
    const selvage = t > 0.092 && t < 0.116 ? 1 : 0
    colors.push(shade + 0.74 * selvage, shade * 1.01 + 0.37 * selvage, shade * 1.05 - 0.17 * selvage)
    uv.setY(i, t)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const coat = mesh(
    hand,
    geo,
    lit(canvas, { bumpMap: canvas, bumpScale: 0.0023, shininess: 9, specular: 0x171816 }),
    0.014,
    -0.036,
    0.119,
  )
  // The folded elbow overlaps both pieces. Match the upper sleeve to
  // the shoulder in the mirrored hand frame, including left-handed poses.
  const upper = mesh(hand, geo, coat.material)
  const upperAxis = new T.Vector3()
  const up = new T.Vector3(0, 1, 0),
    shoulder = new T.Vector3(),
    flat = new T.Vector3(0, 0, -1)
  const elbow = new T.Vector3(),
    wrist = new T.Vector3(),
    dir = new T.Vector3(),
    pole = new T.Vector3()
  return (eye, forward) => {
    if (Math.hypot(forward.x, forward.z) > 0.22) flat.set(forward.x, 0, forward.z).normalize()
    shoulder.copy(eye).addScaledVector(flat, -0.093)
    shoulder.x -= side * 0.178 * flat.z
    shoulder.z += side * 0.178 * flat.x
    shoulder.y -= 0.225
    hand.localToWorld(wrist.copy(coat.position))
    dir.subVectors(shoulder, wrist)
    const d = Math.max(0.075, dir.length())
    dir.normalize()
    pole.set(-side * flat.z - 0.34 * flat.x, -1.54, side * flat.x - 0.34 * flat.z)
    pole.addScaledVector(dir, -dir.dot(pole)).normalize()
    const f = T.MathUtils.clamp((d * d + 0.277 ** 2 - 0.316 ** 2) / (2 * d), -0.17, 0.275)
    elbow
      .copy(wrist)
      .addScaledVector(dir, f)
      .addScaledVector(pole, Math.sqrt(0.277 ** 2 - f * f))
    hand.worldToLocal(elbow).sub(coat.position)
    coat.scale.y = T.MathUtils.clamp(elbow.length() / 0.287, 0.72, 1.1)
    coat.quaternion.setFromUnitVectors(up, elbow.normalize())
    upper.position.copy(coat.position).addScaledVector(elbow, 0.224 * coat.scale.y)
    upperAxis.copy(hand.worldToLocal(shoulder)).sub(upper.position)
    upper.visible = upperAxis.lengthSq() > 0.0025 && eye.distanceToSquared(wrist) > 0.048
    upper.scale.set(1.31, Math.min(1.48, upperAxis.length() / 0.287), 1.34)
    upper.quaternion.setFromUnitVectors(up, upperAxis.normalize())
  }
}

// Local frame: fingers extend down -Z, the thumb is uppermost and the
// palm closes around the origin. Mirror the whole rig for the left glove.
// The dial is a rigid part of the cuff. Its needle sits above the printed
// graduations so a sideways glance still gives the correct reading.
function fieldDial(root, metal, leather) {
  const mount = group(root, -0.014, 0.0195, 0.127)
  mount.rotation.x = -Math.PI / 2 + 0.48
  const b = new Batch()
  b.cyl(leather, 0x443f35, 0, 0, 0.001, 0.024, 0.008, Math.PI / 2, 0, 36)
  b.cyl(metal, 0xab9982, 0, 0, 0.005, 0.023, 0.004, Math.PI / 2, 0, 40)
  b.cyl(metal, 0x53575b, 0.023, 0, 0.002, 0.003, 0.006, 0, Math.PI / 2)
  b.add(metal, 0xdcd0b4, new T.TorusGeometry(0.0206, 0.0013, 6, 40), 0, 0, 0.007)
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI * 0.5 + 0.785
    b.cyl(
      metal,
      0x958873,
      0.0217 * Math.sin(angle),
      0.0217 * Math.cos(angle),
      0.0075,
      0.0012,
      0.001,
      Math.PI / 2,
      0,
      8,
    )
  }
  b.build(mount)
  const dial = texture(384, 384, (c, w, h) => {
    c.translate(w / 2, h / 2)
    const g = c.createRadialGradient(-85, -100, 12, 0, 0, 214)
    g.addColorStop(0, '#343933')
    g.addColorStop(0.7, '#172022')
    g.addColorStop(1, '#0b1011')
    c.fillStyle = g
    c.fillRect(-192, -192, 384, 384)
    c.textAlign = 'center'
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40 - 0.5) * 4.65
      c.fillStyle = i < 11 ? '#fd633c' : '#d3e7cc'
      c.save()
      c.rotate(a)
      c.fillRect(i % 4 ? -1 : -3, -172, i % 4 ? 2 : 6, i % 4 ? 10 : 24)
      c.restore()
      if (i % 10 === 0) {
        c.font = 'bold 29px monospace'
        c.fillText(String(i * 2.5), 120 * Math.sin(a), -120 * Math.cos(a) + 10)
      }
    }
    c.fillStyle = '#89c6b2'
    c.font = 'bold 25px monospace'
    c.fillText('ASHFORD', 0, 74)
    c.fillStyle = '#eae2bf'
    c.font = 'bold 33px monospace'
    c.fillText('HP', 0, 111)
    c.fillStyle = '#c65832'
    c.fillRect(-20, -61, 40, 12)
    c.fillRect(-6, -75, 12, 40)
  })
  const face = new T.MeshPhongMaterial({
    map: dial,
    emissiveMap: dial,
    emissive: 0x969c8b,
    shininess: 105,
    specular: 0x3e4747,
  })
  mesh(mount, new T.CircleGeometry(0.0197, 48), face, 0, 0, 0.0072)
  const needle = group(mount, 0, 0, 0.0076)
  const amber = new T.MeshBasicMaterial({ color: 0xffcc78 })
  mesh(needle, new T.BoxGeometry(0.001, 0.019, 0.00047), amber, 0, 0.0067, 0)
  mesh(needle, new T.CylinderGeometry(0.0016, 0.0016, 0.0008, 12), amber).rotation.x = Math.PI / 2
  return (s) => {
    needle.rotation.z = 2.325 - 4.65 * Math.max(0, Math.min(1, s.hp * 0.01))
  }
}
export function glove(parent, alloy, left = false) {
  const root = group(parent),
    hand = group(root)
  if (left) hand.scale.x = -1
  const meshTex = alloy.flood[2]
  const suede = alloy.rescue[2],
    ripstop = alloy.patrol[2]
  const leather = lit(suede, { bumpMap: suede, bumpScale: 0.00056, shininess: 43, specular: 0x35312b }),
    weave = lit(meshTex, { bumpMap: meshTex, bumpScale: 0.0011, shininess: 12, specular: 0x161615 }),
    metal = lit(alloy.flood[3], {
      bumpMap: alloy.flood[3],
      bumpScale: 0.00022,
      shininess: 61,
      specular: 0x6a685b,
    })
  const b = new Batch(),
    bone = new T.Bone(),
    bones = [bone],
    digits = []
  const positions = [],
    colors = [],
    uv = [],
    indices = [],
    segments = [],
    joints = [],
    weights = []
  // Continuous leather surfaces blend into the next joint at the knuckle.
  function ring(n, connect, x, y, z, rx, ry, v, tint, first = 0, second = 0, weight = 0, armor = false) {
    for (let i = 0; i <= n; i++) {
      const a = (i * 2 * Math.PI) / n,
        k = positions.length / 3
      const digit = n === 12
      const piping = digit && (i === 1 || i === 5 || i === 7 || i === 11)
      const bulge = digit ? 0.98 + 0.045 * Math.cos(a * 2 + v * 13) : 1
      const pad = digit && i > 6 ? 1.09 : 1
      // Flatten the inside of the fingers, crown each knuckle and leave
      // a compressed fold across the soft side of the bending joint.
      const curve = (value, p) => Math.sign(value) * Math.abs(value) ** p
      const flex = v / 0.55,
        joint = Math.exp(-((flex - Math.round(flex)) ** 2) * 49)
      const out = Math.sin(a),
        across = Math.cos(a)
      const guard = digit ? Math.max(out, 0) ** 2 * (0.145 * joint + 0.073) : 0
      const crease = digit ? Math.min(0, out) * joint * 0.124 : 0
      const shell = digit ? 0.788 + 0.144 * Math.min(1, Math.max(0, flex - 2)) : 0.849
      positions.push(
        x + rx * curve(out, shell) * pad * bulge * (1 + guard + crease),
        y + ry * curve(across, shell) * bulge,
        z,
      )
      uv.push(i / n, v)
      segments.push(armor ? 2 : digit ? 1 : 0)
      const fold = digit && (weight > 0.17 || weight === 0.15)
      const tone = tint * (piping ? 1.02 : digit && i < 6 ? 0.35 : 0.66) * (fold ? 0.69 : 1)
      colors.push(tone, tone * 0.97, tone * 0.92)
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
    [0.018, 0.032, 0, 0.021, 0.048],
    [0.002, 0.033, 0.002, 0.017, 0.047],
    [-0.012, 0.033, 0.003, 0.016, 0.046],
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
    const width = [0.0123, 0.0125, 0.01165, 0.0102, 0.0145][j]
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
              [0.18, 0.975, 0.72],
              [0.39, 0.97, 1],
              [0.66, 0.996, 0.95],
              [0.87, 0.82, 0.85],
              [0.98, 0.48, 0.8],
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
    // Bridge the back of each phalanx with a separate low rubber pad.
    // Build them after the continuous skin so no triangle spans the gap.
    // A narrow accordion valley separates the two raised ribs on each bone.
    for (let k = 0; k < 2; k++) {
      const start = k ? lengths[0] : 0
      const r = width * (1 - k * 0.087)
      const index = bones.length - 3 + k
      for (const [t, rad] of [
        [0.13, 0.02],
        [0.2, 0.79],
        [0.25, 1],
        [0.43, 1],
        [0.48, 0.62],
        [0.54, 1],
        [0.72, 1],
        [0.78, 0.71],
        [0.82, 0.01],
      ]) {
        ring(
          12,
          t > 0.13,
          x + r * 0.945,
          y,
          z - start - lengths[k] * t,
          0.00325 * rad,
          0.752 * r * rad,
          (k + t) * 0.55,
          0.97,
          index,
          0,
          0,
          true,
        )
      }
    }
    digits.push(chain)
  }
  // Each leather gusset bridges two finger roots with independent weights.
  for (let i = 0; i < 3; i++) {
    const rootA = 1 + 3 * i,
      rootB = rootA + 3
    const y = 0.022 - i * 0.022
    const z = [-0.014, -0.012, -0.006][i]
    for (let k = 0; k <= 5; k++) {
      const f = k / 5
      ring(
        12,
        k > 0,
        0.033,
        y,
        z + 0.019 - 0.029 * f,
        0.014 * (1 - 0.39 * f),
        0.015 * (1 - 0.6 * f),
        0.1 + 0.13 * f,
        0.65 - 0.23 * f,
        rootA,
        rootB,
        0.5,
      )
    }
  }
  for (let i = 0; i <= 9; i++) {
    const f = i / 9,
      r = Math.sin(f * Math.PI) ** 0.55
    ring(
      24,
      i > 0,
      0.011 + 0.005 * f,
      0.011 + 0.012 * f,
      0.079 - 0.066 * f,
      0.012 * r,
      0.023 * r,
      0.21 + 0.36 * f,
      0.83,
      0,
      13,
      0.39 * r,
    )
  }
  const geo = new T.BufferGeometry()
  for (const [key, data, size] of [
    ['position', positions, 3],
    ['uv', uv, 2],
    ['segment', segments, 1],
    ['color', colors, 3],
    ['skinWeight', weights, 4],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(data, size))
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  // Stitch the palms and finger guards in the skin shader so that the
  // reinforcement bends with the bones and costs no extra draws per digit.
  const tension = { value: 0 }
  const panels = leather.clone()
  panels.bumpMap = alloy.flood[2]
  panels.bumpScale = 0.00032
  panels.specular.setHex(0x231d18)
  panels.customProgramCacheKey = () => 'ashford-glove'
  panels.onBeforeCompile = (shader) => {
    shader.uniforms.gloveProbe = alloy.environment
    shader.uniforms.tension = tension
    shader.uniforms.hideGrain = { value: alloy.nightshift[2] }
    shader.uniforms.webbing = { value: meshTex }
    shader.vertexShader =
      'attribute float segment; varying float section;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      section=segment;
    `,
      )
    shader.fragmentShader =
      'uniform samplerCube gloveProbe; varying float section; uniform float tension; uniform sampler2D webbing,hideGrain;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      float digit=min(1.,section);
      float guard=step(1.5,section);
      vec2 q=vMapUv;
      float u=abs(q.x-.75)*3.8;
      // Double-stitched suede across the heel of the palm and fingertips.
      float distPalm=min(length(vec2(u,(q.y-.44)*3.3))-.51,
                         length(vec2(u*1.3,(q.y-.814)*5.8))-.69);
      float fold=abs(fract(q.y/.55-.07)-.46);
      float distTip=max(u-.58,fold*1.77-.626);
      float leatherPatch=max(abs(q.x-.25)*4.-.53,abs(q.y-.43)*2.8-.31);
      float dist=mix(min(distPalm,leatherPatch),distTip,digit);
      float aa=max(.009,fwidth(dist)*.65);
      float pad=1.-smoothstep(-aa,aa,dist);
      float rim=1.-smoothstep(0.,aa+.051,abs(dist));
      float seam=1.-smoothstep(.012,.038+aa,abs(dist+.083));
      float stitch=smoothstep(.15,.69,sin((q.x+q.y*.37)*313.));
      vec3 textile=texture2D(webbing,q*mix(vec2(.86,1.),vec2(.33,.31),digit)).rgb;
      vec3 hide=texture2D(map, q*mix(vec2(1.,.93),vec2(.42,.46),digit)).rgb;
      float val=dot(hide,vec3(.41,.45,.14));
      vec3 palm=hide*vec3(.77,.75,.68)+vec3(.008,.007,.006);
      // Cross-grain across the heel and thumb web.
      float compressionLine=q.y-.53-.17*sin(7.1*q.x+1.36*tension);
      float webJoin=(1.-digit)*smoothstep(.39,.64,q.x)*(1.-smoothstep(.0,.023,abs(compressionLine)));
      palm*=1.-.59*webJoin;
      float distal=digit*smoothstep(.86,1.15,q.y);
      float inside=smoothstep(.42,.64,q.x);
      float reinforcement=clamp(.16*inside+.91*pad+.68*distal,0.,1.);
      vec3 weave=vec3(.008,.01,.012)+textile*vec3(.39,.43,.43);
      diffuseColor.rgb=mix(weave,palm,reinforcement)*(.42+.83*vColor.rgb);
      float line=abs(abs(q.x-.5)-.263);
      float pipe=digit*(1.-smoothstep(.008,.025+aa,line));
      float tape=digit*(1.-smoothstep(.105,.134+aa,abs(q.x-.244)))*(1.-distal);
      float ridge=sin(184.*q.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.019,.021,.022)+textile*(.23+.13*ridge),tape);
      float scuffed=smoothstep(.024,.156,val)*(.37+.63*pad);
      diffuseColor.rgb+=scuffed*vec3(.036,.023,.013);
      diffuseColor.rgb*=1.-.71*rim-.22*pipe;
      diffuseColor.rgb+=vec3(.107,.084,.053)*(seam*stitch+pipe*.63*smoothstep(.13,.56,sin(230.*q.y)));
      float band=abs(fract(q.y/.55+.5)-.5);
      diffuseColor.rgb*=1.-.61*digit*(1.-smoothstep(.013,.091,band));
      // Accordion creasing at flexion points. The thumb web folds
      // obliquely across the palm as the fingertips curl inward.
      float jointZone=digit*(1.-smoothstep(.029,.18,band));
      float web=(1.-digit)*smoothstep(.37,.64,q.x)*(1.-smoothstep(.09,.32,abs(q.y-.48)));
      float wrinkle=.5+.5*sin(145.*(q.y+.021*sin(q.x*17.))+web*(q.x*62.+8.*tension));
      float compression=(.2+.8*tension)*max(web,jointZone)*inside;
      diffuseColor.rgb*=1.+compression*(wrinkle-.64)*.75;
      diffuseColor.rgb+=vec3(.013,.011,.007)*compression*wrinkle;
      // Palmar suede panels with an embossed crosshatch, compressed ridges
      // over the joints, and rubbed-through tan edges on contact surfaces.
      vec2 grainUV=q*mix(vec2(77.,40.),vec2(26.,23.),digit);
      vec2 thread=vec2(grainUV.x+grainUV.y,grainUV.x-grainUV.y);
      float threadAA=1.-smoothstep(.24,.68,length(fwidth(thread)));
      float diamond=min(abs(fract(thread.x)-.5),abs(fract(thread.y)-.5));
      float emboss=(1.-smoothstep(.02,.135,diamond))*threadAA*reinforcement;
      float creaseLine=sin(q.y*72.+5.*sin(q.x*11.+tension));
      float polishLine=smoothstep(.37,.97,creaseLine)*jointZone;
      float wearMask=clamp(scuffed*.47+pad*.45+.42*polishLine,.0,1.);
      float dirt=smoothstep(.022,.112,textile.g+.31*hide.g);
      vec3 suede=vec3(.078,.051,.026)*(.27+.73*dirt);
      diffuseColor.rgb+=suede*(.21+.79*wearMask)*inside;
      diffuseColor.rgb*=1.-.38*emboss-.27*polishLine;
      diffuseColor.rgb+=vec3(.052,.038,.022)*rim*scuffed;
      diffuseColor.rgb*=.75+.34*dirt;
      // Oiled suede warms at the high points and darkens along the seams.
      vec2 grainPos=q*mix(vec2(1.25,.83),vec2(.41,.46),digit);
      vec3 nap=texture2D(hideGrain,grainPos).rgb;
      float napHeight=smoothstep(.014,.18,nap.g);
      float contact=clamp(.37*distal+.63*inside+.42*pad,0.,1.);
      float wornPatch=contact*(.57+.34*pad)*(1.-rim*.76)*(1.-jointZone*.47);
      vec3 hidePanel=nap*vec3(.93,.89,.81)+vec3(.013,.01,.009);
      hidePanel*=.72+.62*napHeight+.26*tension*compression;
      diffuseColor.rgb=mix(diffuseColor.rgb,hidePanel,wornPatch*.81);
      diffuseColor.rgb*=1.-.48*seam-.35*rim;
      diffuseColor.rgb+=vec3(.169,.118,.065)*seam*stitch*(.74+.26*napHeight);
      vec3 guardRubber=vec3(.013,.015,.015)+.15*textile+.083*nap;
      float piping=1.-smoothstep(.005,.03+aa,abs(line-.14));
      guardRubber+=vec3(.074,.061,.039)*piping;
      diffuseColor.rgb=mix(diffuseColor.rgb,guardRubber*(.84+.42*ridge),guard);
      // Double layers of woven coyote canvas wrap from the back of the
      // glove around the edges of the palm. The insides stay dark suede.
      float gusset=(.48+.52*abs(sin(6.283*q.x)))*(1.-guard);
      float bound=1.-smoothstep(.007,.019+aa,abs(abs(q.x-.5)-.13));
      vec3 canvas=vec3(.015,.011,.009)+textile*vec3(1.26,1.31,1.37);
      float cuff=(1.-smoothstep(.12,.29,q.y))*(1.-digit);
      float insert=clamp(.73*(1.-inside)+.49*distal+.47*cuff+.37*pad,0.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,canvas*(.73+.46*vColor.r),gusset*insert);
      diffuseColor.rgb*=1.-.46*bound-.37*jointZone-.32*rim;
      diffuseColor.rgb+=vec3(.117,.091,.063)*seam*stitch;
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.156,.149,.136);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 wetReflect=reflect(-normalize(vViewPosition),normal);
      float softbox=pow(max(0.,1.-abs(wetReflect.y-.56)),9.);
      vec3 reflec=inverseTransformDirection(wetReflect,viewMatrix);
      vec3 ceilingLight=textureLod(gloveProbe,reflec,3.7).rgb;
      outgoingLight+=min(vec3(.13),ceilingLight)*(.12+.44*wearMask)*(.86-.51*emboss);
      outgoingLight+=vec3(.039,.034,.027)*wearMask*softbox;
      outgoingLight+=vec3(.016,.02,.021)*softbox*reinforcement*(.28+scuffed);
      float fuzz=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight+=vec3(.066,.041,.022)*fuzz*wornPatch*(.46+napHeight)*(1.-guard);
      // A grazing highlight follows each eye across damp raised fibres.
      outgoingLight+=vec3(.078,.056,.024)*gusset*insert*fuzz;
      outgoingLight+=vec3(.016,.022,.026)*fuzz*(.32+val+pad*.28)*(.7+.44*normal.y);
      #include <opaque_fragment>
    `,
        )
    condensation(shader, 'q*mix(vec2(29.,19.),vec2(12.,11.),digit)', 'reinforcement', '0.48')
  }
  const skin = new T.SkinnedMesh(geo, panels)
  skin.add(bone)
  skin.bind(new T.Skeleton(bones))
  skin.frustumCulled = false
  hand.add(skin)
  // Reinforced knuckles, seams and a cinched wrist strap.
  for (let j = 0; j < 4; j++) {
    const y = 0.032 - j * 0.021
    b.ball(weave, 0xefdbb7, 0.046, y, 0.004 + j * 0.003, 0.009, 0.0115, 0.018, 10)
    b.ball(leather, 0x454847, 0.052, y, 0.006 + j * 0.003, 0.005, 0.009, 0.013, 8)
    b.ball(weave, 0xc4c3bf, 0.045, y * 0.87, 0.033, 0.008, 0.009, 0.019, 8)
  }
  // Low, lapped seam between the web of the thumb and the wrist.
  // Corded reinforcement and the thread ends cast a real silhouette.
  for (let j = 0; j < 4; j++) {
    const y = 0.032 - j * 0.021
    for (let k = -1; k <= 1; k++)
      b.ball(leather, 0x5b554f, 0.055, y, 0.007 + j * 0.003 + k * 0.006, 0.0031, 0.0073, 0.00165, 7)
    for (let i = 0; i < 7; i++) {
      const f = i / 6
      b.ball(
        weave,
        0xf1d29f,
        0.054 - 0.009 * f * f,
        y * (1 - 0.16 * f) - 0.008,
        0.023 + 0.041 * f,
        0.00134,
        0.0011,
        0.002,
        5,
      )
    }
  }
  b.ball(weave, 0xbea884, 0.008, 0.017, 0.051, 0.024, 0.031, 0.031, 16)
  b.ball(leather, 0x5e5445, 0.004, 0.018, 0.046, 0.021, 0.026, 0.028, 14)
  // Back-of-hand ribs are low relief. Add them to the existing material batches.
  const line = (material, color, points, r) =>
    b.add(
      material,
      color,
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), 9, r, 5, false),
      0,
      0,
      0,
    )
  for (let i = -1; i <= 1; i++) {
    const y = 0.021 * i
    line(
      leather,
      0xc0b5a0,
      [
        [0.051, y, 0.018],
        [0.053, y, 0.036],
        [0.049, y * 0.92 - 0.003, 0.052],
        [0.046, y * 0.85 - 0.008, 0.069],
      ],
      0.00125,
    )
  }
  for (const dir of [-1, 1]) {
    line(
      weave,
      0xafa491,
      [
        [0.036, dir * 0.043, 0.006],
        [0.032, dir * 0.046, 0.028],
        [0.026, dir * 0.041 - 0.004, 0.055],
        [0.021, dir * 0.036 - 0.009, 0.082],
      ],
      0.0025,
    )
    line(
      leather,
      0xf2d9ad,
      [
        [0.035, dir * 0.044, 0.006],
        [0.03, dir * 0.047, 0.028],
        [0.024, dir * 0.042 - 0.004, 0.055],
        [0.019, dir * 0.037 - 0.009, 0.082],
      ],
      0.0008,
    )
  }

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
  // Follow the taper from the palm into the wrist. Sink the piping into the
  // leather so that it stays attached from either side when the palm turns.
  for (const y of [-0.013, 0.002]) {
    line(
      leather,
      0xbda98d,
      [
        [0.005, y, 0.039],
        [-0.004, y, 0.057],
        [-0.01, y - 0.003, 0.075],
        [-0.011, y - 0.01, 0.087],
      ],
      0.0026,
    )
    line(
      weave,
      0xf4d6a6,
      [
        [0.003, y, 0.039],
        [-0.006, y, 0.057],
        [-0.012, y - 0.003, 0.075],
        [-0.013, y - 0.01, 0.087],
      ],
      0.00064,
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
      weave,
      i === 1 ? 0x85837b : 0x55524e,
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
  // The cuff is woven around the wrist with stitched piping on both sides.
  for (const side of [-1, 1]) {
    const y = -0.026 - 0.005 * side,
      z = 0.103 + 0.0099 * side
    const seam = new T.TorusGeometry(0.0433, 0.00069, 4, 40)
    b.add(leather, 0x928674, seam, 0.014, y, z, slope - Math.PI / 2)
    for (let j = 0; j < 25; j++) {
      const a = (j * Math.PI * 2) / 25
      const stitch = new T.BoxGeometry(0.0043, 0.0011, 0.0013)
      stitch.rotateY(a)
      const radial = 0.04335 * Math.cos(a)
      b.add(
        leather,
        0xc8beac,
        stitch,
        0.014 + 0.04335 * Math.sin(a),
        y - Math.sin(slope) * radial,
        z + Math.cos(slope) * radial,
        slope,
      )
    }
  }
  b.box(weave, 0x989998, 0.014, 0.011, 0.123, 0.049, 0.012, 0.03, 0, 0, 0, 0.48)
  // Woven closure with a dull edge and contrasting lock stitch.
  b.box(leather, 0x655e50, 0.014, 0.017, 0.126, 0.045, 0.004, 0.025, 0, 0, 0, 0.48)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = 0.126 + side * 0.008
      b.box(
        weave,
        0xfff1ce,
        0.014 + (i - 4) * 0.0045,
        0.0202 - side * 0.004,
        z,
        0.003,
        0.0012,
        0.0013,
        0,
        0,
        0,
        0.48,
      )
    }
  }
  // Narrow woven keepers and a scuffed brass clasp on the working wrist.
  if (!left) {
    for (const a of [-1, 1]) {
      b.box(metal, 0xd8bf91, 0.014 + a * 0.017, 0.021, 0.128, 0.003, 0.004, 0.028, 0, 0, 0, 0.48)
      b.box(metal, 0x8f8166, 0.014, 0.021 - a * 0.006, 0.128 + a * 0.011, 0.037, 0.004, 0.003, 0, 0, 0, 0.48)
    }
    b.box(weave, 0x918274, 0.014, 0.021, 0.127, 0.025, 0.004, 0.031, 0, 0, 0, 0.48)
    for (let i = 0; i < 7; i++)
      b.box(leather, 0xe2ddc4, 0.014 + (i - 3) * 0.003, 0.025, 0.125, 0.0018, 0.001, 0.001, 0, 0, 0, 0.48)
  }
  b.build(hand)
  const sleeve = jacket(hand, ripstop, left ? -1 : 1)
  const curls = new Float32Array(5).fill(left ? 0.14 : 1)
  const tips = curls.slice()
  let time = 0

  function animate(dt, grasp, trigger, thumbTouch, flinch = 0) {
    time += dt
    tension.value = (curls[1] + curls[2] + curls[3]) / 3
    for (let j = 0; j < 5; j++) {
      const [base, middle, end] = digits[j]
      const requested = j === 0 ? trigger : j === 4 ? Math.max(grasp, thumbTouch * 0.64) : grasp
      const idle = left
        ? (1 - requested) * (0.022 * Math.sin(time * 2.5 + j * 0.81) + 0.012 * Math.sin(time * 3.2 - j))
        : 0
      // On a sudden noise the free fingers contract in sequence. Controller
      // inputs override the reflex and the tracked wrist stays exactly put.
      const reflex = flinch * (j === 0 ? 0.17 : j === 4 ? 0.22 : 0.24 + 0.056 * j) * (1 - requested)
      const goal = Math.min(
        1,
        0.127 + requested * 0.873 + reflex + idle + (j < 4 ? j * 0.057 * (1 - requested) : 0),
      )
      curls[j] = T.MathUtils.damp(curls[j], goal, j === 0 ? 37 : 25 - j * 1.8, dt)
      const f = curls[j]
      tips[j] = T.MathUtils.damp(tips[j], f, f > tips[j] ? 32 - j * 2 : 24, dt)
      const endFlex = tips[j]
      if (j === 4) {
        base.rotation.set(0.56 - 0.36 * f, 0.84 + 0.46 * f, -0.24)
        middle.rotation.set(0.21 - 0.4 * f, -0.28 - 0.55 * f, 0)
        end.rotation.set(-0.06 - 0.27 * f, -0.1 - 0.47 * f, 0)
      } else {
        const spread = (1.37 - j) * (0.105 + 0.023 * Math.sin(time * 2.12 + j * 0.51)) * (1 - f)
        // The middle joint begins closing before the tip catches up.
        const lag = f - endFlex
        // The two smaller fingers rotate inward as the palm cups.
        base.rotation.set(spread - 0.032 * j * f, 0.04 + f * (0.79 + j * 0.042), -0.046 * j * f)
        base.position.x = 0.034 - (j === 3 ? 0.004 : 0) - 0.00113 * j * f
        middle.rotation.y = 0.102 + (1.09 - 0.026 * j) * f + 0.23 * lag
        end.rotation.y = 0.085 + 0.83 * endFlex * endFlex
      }
    }
  }
  animate(1, left ? 0 : 1, left ? 0 : 0.45, 0)
  return { root, animate, curls, sleeve, vitals: left ? fieldDial(root, metal, leather) : null }
}
