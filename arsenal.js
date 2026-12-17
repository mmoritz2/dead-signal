import { condensation } from './finish.js'
import * as T from './assets/three.module.min.js'
import { Batch, group, mesh, lit, texture, V, gradient } from './geometry.js'
import { glove } from './gloves.js'

// A brushed, oxidized finish for Ashford's fictional salvage props.
// Evaluate window and fluorescent reflections per eye using world directions
// so highlights travel across the bevels as a tracked hand turns.
function wornAlloy(map, alloy, bright = false) {
  const wear = alloy.wear
  if (!wear) return lit(map)
  const mat = lit(map, {
    bumpMap: bright ? alloy.nightshift[3] : alloy.rescue[3],
    bumpScale: bright ? 0.00023 : 0.00041,
    shininess: bright ? 86 : 61,
    specular: bright ? 0x696a67 : 0x464749,
  })
  mat.customProgramCacheKey = () => 'ashford-metal'
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.roomProbe = alloy.environment
    shader.uniforms.palms = { value: alloy.palms }
    shader.uniforms.scratches = { value: wear }
    shader.uniforms.patina = { value: alloy.nightshift[3] }
    shader.uniforms.anodized = { value: alloy.flood[3] }
    shader.uniforms.oxide = { value: alloy.rescue[3] }
    shader.uniforms.polish = { value: bright ? 0.64 : 0.46 }
    shader.vertexShader =
      'varying vec3 propBevel,propWorld;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    propBevel=abs(normal);
    propWorld=(modelMatrix*vec4(position,1.)).xyz;
    `,
      )
    shader.fragmentShader =
      'varying vec3 propBevel,propWorld; uniform samplerCube roomProbe;uniform vec3 palms[2];uniform sampler2D scratches,patina,oxide,anodized;uniform float polish;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      vec3 wornTex=texture2D(scratches,vMapUv*.82+vec2(.14,.09)).rgb;
      float edge=smoothstep(.02,.45,1.-max(max(propBevel.x,propBevel.y),propBevel.z));
      float nick=smoothstep(.046,.23,wornTex.g);
      float grain=texture2D(scratches,vMapUv*vec2(.61,3.65)).g;
      float scuff=clamp(.26*nick+edge*(.46+.84*grain+.91*wornTex.g),0.,1.);
      float brushing=smoothstep(.008,.23,grain);
      // Dark oxide stays intact on flat fields. Only the corners polish through.
      diffuseColor.rgb*=vec3(.77,.83,.9)*(.76+1.15*wornTex+grain*.42);
      diffuseColor.rgb+=vec3(.14,.134,.123)*scuff*(.53+brushing);
      vec3 finish=texture2D(patina,vMapUv).rgb;
      float rub=smoothstep(.026,.22,finish.g);
      float fleck=smoothstep(.15,.44,finish.g);
      // Keep grime on the flats and a thin line of exposed metal on edges.
      diffuseColor.rgb*=.61+.51*rub+.18*edge;
      diffuseColor.rgb+=finish*(.29+.26*edge+.49*fleck);
      // Pitting catches cold highlights below chipped high edges.
      float nickLine=abs(finish.g-texture2D(patina,vMapUv+vec2(.0019,.0)).g);
      float chip=smoothstep(.053,.2,nickLine)*(.22+.78*edge);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.164,.14),chip);
      diffuseColor.rgb*=.84+.27*smoothstep(.019,.19,wornTex.g);
      // Flaking graphite paint sits above bright brushed alloy. Keep the
      // transition in object UVs as the slide travels under the light.
      vec3 carbon=texture2D(oxide,vMapUv*vec2(.71,.82)+vec2(.21,.08)).rgb;
      float raw=smoothstep(.078,.29,carbon.g+.043*edge);
      float flecks=smoothstep(.021,.17,carbon.g);
      diffuseColor.rgb=mix(diffuseColor.rgb*(.77+.39*flecks)+carbon*.33,
                    carbon*vec3(.74,.73,.71)+vec3(.101,.091,.076),raw*.67);
      scuff=clamp(scuff*.81+raw*.59+flecks*edge*.38,0.,1.);
      // Fine stippled satin paint holds a wider highlight than exposed metal.
      vec3 satin=texture2D(anodized,vMapUv*vec2(.73,.55)+.08).rgb;
      float speck=smoothstep(.09,.235,satin.g);
      float rubOff=smoothstep(.024,.132,satin.g);
      float painted=(1.-smoothstep(.46,.63,polish))*(1.-edge*.78);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.007,.009,.011)+satin*.46+diffuseColor.rgb*.42,painted*.83);
      diffuseColor.rgb+=speck*vec3(.109,.104,.084);
      float oil=clamp(.27+1.42*diffuseColor.g+brushing*.36,0.,1.);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 direction=normalize(vViewPosition);
      vec3 ref=inverseTransformDirection(reflect(-direction,normal),viewMatrix);
      float grazing=pow(1.-saturate(dot(direction,normal)),3.);
      float top=smoothstep(-.2,.88,ref.y);
      float strip=exp(-abs(ref.z+.265)*15.)*smoothstep(.29,.84,ref.y);
      float side=exp(-abs(ref.y-.16)*12.)*smoothstep(.39,.87,abs(ref.x));
      vec3 steelRoom=mix(vec3(.006,.005,.004),vec3(.047,.068,.085),top);
      steelRoom+=vec3(.23,.311,.32)*strip;
      steelRoom+=side*(ref.x<0.?vec3(.106,.035,.013):vec3(.07,.106,.118));
      float nearHand=1.-smoothstep(.43,1.19,length(vViewPosition));
      outgoingLight+=diffuseColor.rgb*vec3(.081,.094,.106)*nearHand;
      // Resolve the nearest fluorescent strips and warning lights separately
      // for each eye. Use the current room lights, including blackouts.
      vec3 liveReflection=vec3(0.);
      #if NUM_POINT_LIGHTS > 0
      vec3 viewReflect=reflect(-direction,normal);
      for(int j=0;j<NUM_POINT_LIGHTS;j++){
        vec3 delta=pointLights[j].position+vViewPosition;
        float d2=max(dot(delta,delta),.03);
        float cosine=saturate(dot(viewReflect,delta*inversesqrt(d2)));
        float spread=pow(cosine,10.);
        liveReflection+=pointLights[j].color*(.029*spread+.14*spread*spread*spread*spread)/(2.+d2);
      }
      #endif
      // Blend a soft concourse reflection with the current room's light.
      float blur=clamp(4.3-2.5*oil-1.4*scuff-1.34*rub, .7, 3.6);
      vec3 station=textureLod(roomProbe,ref,blur).rgb;
      steelRoom=.54*steelRoom+min(station*1.42,vec3(.48));
      // Fingerprints interrupt the clear coat, even across polished corners.
      vec2 whorl=(vMapUv-vec2(.52,.44))*vec2(2.2,1.);
      float arc=length(whorl+vec2(.09*sin(whorl.y*6.),.03*sin(whorl.x*7.)));
      float ridges=.5+.5*sin(arc*237.);
      float prints=(1.-smoothstep(.05,.56,arc))*(.56+.44*ridges)*(1.-smoothstep(.008,.034,fwidth(arc)));
      float film=(.17+.39*oil+.46*scuff+.35*grazing)*(.71+.46*flecks)*(1.-.34*prints);
      steelRoom*=1.-.4*prints;
      outgoingLight+=(steelRoom*(.17+.66*scuff+.67*grazing)+min(liveReflection,vec3(.21))*film)*polish;
      // Wear scatters the long fluorescent reflection into shorter streaks.
      float sheen=pow(saturate(1.-abs(ref.y-.63)),13.);
      outgoingLight+=vec3(.056,.071,.087)*sheen*(.17+rub+fleck)*nearHand;
      outgoingLight*=.82+.23*rub+.19*fleck;
      // Local strip reflections read from the world-space light position
      // on each side of the doorway, with a wider lobe across the brushing.
      float inside=step(21.,propWorld.z)*(1.-step(-7.,propWorld.x));
      vec3 shade=propWorld.x< -20.5?vec3(1.,.58,.21):propWorld.x< -13.?vec3(.4,.79,.91):vec3(1.,.11,.053);
      float lampX=propWorld.x< -26.? -27.6:propWorld.x< -20.5?-23.58:propWorld.x< -13.?-16.75:-10.08;
      float lampY=propWorld.x< -26.?2.56:3.77;
      vec2 stripHit=propWorld.xz+ref.xz*(lampY-propWorld.y)/max(.05,ref.y);
      float profile=abs(stripHit.x-lampX);
      float bar=1.-smoothstep(.65,1.23,abs(mod(stripHit.y-22.26,3.9)-1.95));
      float lobe=(exp(-profile*1.63)*.24+exp(-profile*7.)*.72)*smoothstep(.12,.64,ref.y);
      outgoingLight+=shade*inside*lobe*(.3+.7*bar)*(.38+oil*.64)*polish;
      outgoingLight+=vec3(.092,.083,.069)*(chip+bead)*nearHand*(.37+grazing);
      // View-dependent long, narrow reflections of the maintenance lights.
      if(propWorld.x< -7.32 && propWorld.z< -10. && ref.y>.015){
        float cx=propWorld.x< -22.?-25.46:propWorld.x< -15.8?-18.68:-11.42;
        vec3 tint=cx< -22.?vec3(.27,.55,.97):cx< -15.8?vec3(1.,.29,.05):vec3(.33,.88,.8);
        vec2 panel=abs(propWorld.xz+ref.xz*(3.7-propWorld.y)/ref.y-vec2(cx,-14.04));
        float ray=panel.x+.79*max(0.,panel.y-1.06);
        outgoingLight+=tint*(exp(-ray*2.5)*.15+.63*exp(-ray*8.))*(.4+rubOff+scuff);
      }
      outgoingLight*=1.-.17*painted*(1.-rubOff);
      outgoingLight+=vec3(.08,.081,.084)*speck*(.19+grazing)*nearHand;
      float palm=min(distance(propWorld,palms[0]),distance(propWorld,palms[1]));
      outgoingLight*=mix(.32,1.,smoothstep(.034,.113,palm));
      #include <opaque_fragment>
    `,
        )
    condensation(shader, 'vMapUv*vec2(21.,14.)', '(.44+.56*rub)', '0.58')
  }
  return mat
}

// Rounded housings made from a grid with extra vertices only at the edges.
function casing(w, h, d, r) {
  const geo = new T.BoxGeometry(w, h, d, 3, 3, 3)
  const { position: p, normal: n } = geo.attributes
  const radii = V(w, h, d).multiplyScalar(0.5)
  const point = V(),
    edge = V(),
    dir = V()
  for (let i = 0; i < p.count; i++) {
    point.fromBufferAttribute(p, i)
    dir.fromBufferAttribute(n, i)
    for (const axis of ['x', 'y', 'z']) {
      edge[axis] = Math.sign(point[axis]) * (radii[axis] - r)
      if (Math.abs(point[axis]) > radii[axis] * 0.8) dir[axis] = Math.sign(point[axis])
    }
    dir.normalize()
    point.copy(edge).addScaledVector(dir, r)
    p.setXYZ(i, ...point.toArray())
    n.setXYZ(i, ...dir.toArray())
  }
  return geo
}

// Original Ashford salvage set. All variants share the glove and pickup poses.
const designs = {
  banshee: [0.508, 0.046, 0x73a593, 0x23514a, '10'],
  jackpot: [0.282, 0.038, 0xdca348, 0x97372a, '77'],
  haven: [0.421, 0.047, 0xa3cbde, 0x30547b, '18'],
  echo: [0.426, 0.041, 0xa895ba, 0x644974, '22'],
  cinder: [0.392, 0.047, 0xdf783b, 0x6d3426, '42'],
  midnight: [0.458, 0.041, 0x8b8ea8, 0x22263c, '00'],
  undertow: [0.512, 0.048, 0x5b9d99, 0x243d42, '38'],
  vesper: [0.362, 0.034, 0xe8c789, 0x9c7950, '56'],
  briar: [0.44, 0.043, 0x9bae69, 0x3d4c31, '66'],
  domino: [0.307, 0.037, 0xe3d2ae, 0x252525, '11'],
  arc: [0.212, 0.036, 0xadb4b8, 0x494f55, '04'],
  wraith: [0.475, 0.043, 0x777d76, 0x4a5140, '17'],
  tempest: [0.502, 0.049, 0x9f7854, 0x603625, '29'],
  phantom: [0.39, 0.035, 0x6e7280, 0x30343c, '13'],
  volt: [0.433, 0.042, 0xaf966b, 0x786341, '62'],
  rime: [0.442, 0.044, 0xb9c3c0, 0x67787b, '81'],
  siphon: [0.395, 0.043, 0x956158, 0x532c26, '07'],
}
const library = new WeakMap()
export const braceZ = (id) => -Math.max(0.209, designs[id][0] * 0.68)
export const magPose = (id) => V(0, -0.159, id === 'arc' ? -0.075 : -0.117)
const coal = 0x24282b,
  gunmetal = 0x646b73,
  worn = 0xbcc2bf,
  H = Math.PI / 2
const bevel =
  (b) =>
  (m, c, x, y, z, w, h, d, r = 0.005, rx = 0, rz = 0) =>
    b.add(m, c, casing(w, h, d, Math.min(r, w * 0.42, h * 0.42, d * 0.42)), x, y, z, rx, 0, rz, 0.145)

// Baked ribs, worn tape and a raised base. The same mesh is used on the
// display racks, in the player's hand, in the pouch and during a drop.
const magazines = new WeakMap()
export function magazine(parent, alloy) {
  if (!magazines.has(alloy)) {
    const model = new T.Group(),
      b = new Batch(),
      panel = bevel(b)
    const steel = wornAlloy(alloy[1], alloy, true),
      rubber = lit(alloy[2])
    panel(steel, 0x53595d, 0, 0, 0, 0.039, 0.15, 0.062, 0.005)
    panel(steel, 0x909596, 0, 0.068, 0, 0.041, 0.017, 0.063, 0.003)
    panel(rubber, 0x626263, 0, -0.075, 0, 0.048, 0.014, 0.069, 0.004)
    // A torn canvas inventory band with frayed edges. The tag stays on the
    // same model through the belt, insertion and drop animations.
    const cloth = lit(alloy.rescue[2], {
      bumpMap: alloy.field[0],
      bumpScale: 0.0014,
      shininess: 7,
      specular: 0x14100c,
    })
    panel(cloth, 0xffe7bb, 0, -0.052, 0, 0.045, 0.019, 0.066, 0.002, -0.059)
    panel(cloth, 0xc7b697, 0, -0.061, 0, 0.0458, 0.007, 0.067, 0.0015, 0.047)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        b.box(cloth, 0xf4c98b, 0.0226 * side, -0.051, 0.004 + i * 0.005, 0.001, 0.011, 0.0028, 0, 0, 0, 0.28)
      for (let i = 0; i < 10; i++)
        b.box(
          cloth,
          0xcfb68a,
          0.022 * side,
          -0.043,
          -0.024 + i * 0.005,
          0.001,
          0.003 + 0.0016 * Math.sin(i * 5),
          0.0014,
          0,
          0,
          0,
          -0.3,
        )
    }
    for (const side of [-1, 1]) {
      for (const z of [-0.016, 0, 0.016]) {
        panel(steel, 0x777d7e, 0.019 * side, 0.005, z, 0.006, 0.091, 0.008, 0.003)
        b.box(steel, coal, 0.0222 * side, 0.005, z, 0.0005, 0.081, 0.002)
      }
      for (let i = 0; i < 4; i++)
        b.cyl(steel, coal, 0.02 * side, 0.031 - i * 0.018, 0.024, 0.002, 0.002, 0, H, 8)
      for (let j = -1; j <= 1; j++) b.box(steel, 0xa3a7a1, j * 0.009, -0.003, 0.031, 0.004, 0.079, 0.002)
    }
    panel(steel, coal, 0, 0.077, 0, 0.031, 0.003, 0.047, 0.001)
    b.build(model)
    magazines.set(alloy, model)
  }
  const root = group(parent)
  root.add(magazines.get(alloy).clone())
  return root
}

function marking(id) {
  const code = designs[id][4]
  const t = texture(512, 156, (c) => {
    c.fillStyle = '#ddd2bd'
    c.font = '62px Anton'
    c.fillText('ASHFORD   /   ' + id.toUpperCase(), 12, 76, 478)
    for (let j = 0; j < 23; j++) c.fillRect(345 + 6 * j, 102, 1 + ((j * 17 + Number(code)) % 4), 34)
    c.fillStyle = '#a8a69d'
    c.fillRect(12, 88, 478, 4)
    c.font = 'bold 34px monospace'
    c.fillText('A T R   -   ' + code + '   0' + code + '4', 16, 136)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 950; i++) c.fillRect((i * 97) % 512, (i * i * 17 + i) % 156, i % 13, 2)
  })
  t.anisotropy = 4
  return new T.MeshPhongMaterial({ map: t, transparent: true, opacity: 0.74, depthWrite: false })
}
function build(alloy, id) {
  const [length, width, tint, paint] = designs[id]
  const compact = ['arc', 'jackpot', 'domino'].includes(id),
    twin = ['tempest', 'banshee', 'undertow'].includes(id),
    wrap = ['siphon', 'briar', 'vesper'].includes(id),
    short = ['phantom', 'echo', 'cinder'].includes(id)
  const base = new T.Group(),
    upper = group(base),
    b = new Batch(),
    panel = bevel(b)
  const blue = wornAlloy(alloy.patrol[1], alloy)
  const steel = wornAlloy(alloy[1], alloy, true)
  const rubber = lit(alloy[2], { shininess: 14, specular: 0x292325, bumpMap: alloy[2], bumpScale: 0.0015 })
  const leather = lit(alloy[3], { shininess: 21, specular: 0x36312a, bumpMap: alloy[3], bumpScale: 0.0011 })
  const tube = (m, c, x, y, z, r, d, n = 20) => b.cyl(m, c, x, y, z, r, d, H, 0, n)
  const pin = (x, y, z, r) => {
    b.cyl(steel, worn, x, y, z, r, 0.004, 0, H, 12)
    b.cyl(blue, coal, x + Math.sign(x) * 0.002, y, z, r * 0.56, 0.002, 0, H, 6)
  }
  // Tapered, stepped top silhouette with scraped corners and stamped side panels.
  const w = width,
    end = 0.164
  panel(blue, compact ? tint : 0x949ca3, 0, 0.016, -0.026, w * 2, 0.082, end + 0.111, 0.011)
  panel(blue, 0x6b7278, 0, 0.05, -0.025, w * 1.55, 0.027, end + 0.104, 0.007)
  panel(steel, gunmetal, 0, 0.013, 0.111, w * 1.72, 0.066, 0.012, 0.006)
  panel(blue, coal, 0, 0.012, 0.118, w * 1.42, 0.052, 0.005, 0.002)
  for (let i = 0; i < 6; i++) b.box(blue, gunmetal, 0, -0.006 + i * 0.007, 0.121, w * 1.23, 0.002, 0.002)
  tube(steel, 0x8a8882, 0, 0.018, 0.122, 0.011, 0.005)
  tube(blue, coal, 0, 0.018, 0.125, 0.006, 0.002, 8)
  for (const a of [-1, 1]) {
    panel(blue, tint, a * w, 0.016, -0.061, 0.006, 0.051, 0.161, 0.003)
    for (let i = 0; i < 8; i++) {
      const z = 0.095 - i * 0.009
      b.box(blue, 0x363b40, a * w, 0.015, z, 0.003, 0.056, 0.004, 0, 0, 0, -0.29)
      b.box(steel, 0xb4b5ac, a * (w + 0.001), 0.015, z - 0.0025, 0.002, 0.054, 0.001, 0, 0, 0, -0.29)
    }
    for (const z of [0.012, -0.134]) pin(a * (w + 0.003), 0.014, z, 0.004)
    b.box(steel, worn, a * (w - 0.006), 0.054, -0.032, 0.002, 0.002, 0.245)
    panel(blue, gunmetal, a * 0.019, 0.071, 0.074, 0.022, 0.024, 0.036, 0.003, 0, -a * 0.1)
    tube(steel, 0xe9dfc0, a * 0.017, 0.073, 0.093, 0.003, 0.002)
  }
  // Small embossed lips and inset wear lines break up the flat side panel.
  for (const a of [-1, 1]) {
    for (const side of [-1, 1]) {
      const height = 0.016 + side * 0.022
      b.box(blue, 0x292827, a * (w + 0.0031), height, -0.061, 0.0007, 0.0018, 0.147)
      b.box(steel, 0x93918b, a * (w + 0.0032), height + 0.0009, -0.061, 0.0007, 0.00054, 0.147)
    }
    for (let i = 0; i < 4; i++)
      b.box(blue, 0x373737, a * (w + 0.003), 0.015, -0.116 + i * 0.003, 0.001, 0.022, 0.001, 0, 0, 0, 0.2)
  }
  // Recessed inspection panel under the moving upper. A pale registration
  // line and old enamel witness marks catch the light from the rear.
  for (const a of [-1, 1]) {
    panel(blue, 0x292d2c, a * (w - 0.005), 0.046, -0.072, 0.009, 0.016, 0.119, 0.003)
    panel(steel, 0x99988c, a * (w - 0.0006), 0.047, -0.06, 0.002, 0.007, 0.075, 0.0008)
    for (let k = 0; k < 9; k++) {
      b.box(blue, 0x262522, a * (w + 0.0007), 0.047, -0.091 + k * 0.008, 0.0014, 0.009, 0.003, 0, 0, 0, -0.27)
    }
    panel(blue, 0x353737, a * (w - 0.012), -0.009, 0.119, 0.014, 0.016, 0.011, 0.002)
    tube(steel, 0xa49783, a * (w - 0.012), -0.009, 0.125, 0.0046, 0.003, 12)
    tube(blue, coal, a * (w - 0.012), -0.009, 0.127, 0.0026, 0.0017, 6)
  }
  const stamp = marking(id)
  for (const a of [-1, 1]) {
    const label = mesh(upper, new T.PlaneGeometry(0.084, 0.025), stamp, (w + 0.0034) * a, 0.017, -0.059)
    label.rotation.y = a * H
  }
  if (compact) {
    // A low, milled top with a dark ribbed inset and a few burnished edges.
    panel(blue, 0x302e2a, 0, 0.063, -0.044, 0.039, 0.004, 0.149, 0.0018)
    for (let i = -4; i <= 4; i++) b.box(blue, 0x827d70, i * 0.00375, 0.065, -0.044, 0.00145, 0.0012, 0.14)
    panel(blue, coal, 0, 0.062, 0.041, 0.041, 0.006, 0.018, 0.002)
    panel(steel, 0x8d8172, 0, 0.065, 0.041, 0.029, 0.002, 0.011, 0.001)
  }
  for (const a of [-1, 1]) {
    // Rolled lips along the rear housing and stepped, countersunk trim.
    panel(blue, 0x2e302f, a * 0.019, 0.074, 0.093, 0.019, 0.016, 0.003, 0.0014)
    tube(blue, 0x141514, a * 0.017, 0.073, 0.095, 0.005, 0.002, 16)
    tube(steel, 0xd2b573, a * 0.017, 0.073, 0.0965, 0.0025, 0.0016, 14)
    for (let k = 0; k < 5; k++)
      b.box(blue, coal, a * 0.0301, 0.07, 0.061 + 0.005 * k, 0.0023, 0.016, 0.0018, 0, 0, 0, 0.16)
    panel(blue, 0x2d3131, a * (w + 0.002), 0.002, 0.064, 0.007, 0.013, 0.065, 0.003)
    panel(steel, 0x858480, a * (w + 0.005), 0.002, 0.064, 0.002, 0.007, 0.054, 0.0009)
    for (let k = 0; k < 7; k++)
      b.box(blue, coal, a * (w + 0.006), 0.002, 0.049 + 0.005 * k, 0.001, 0.008, 0.002, 0, 0, 0, -0.32)
  }
  if (!compact && !twin) {
    for (let i = 0; i < 13; i++) {
      const z = 0.035 - i * 0.015
      b.box(blue, 0x777d80, 0, 0.066, z, 0.058, 0.009, 0.009)
      b.box(steel, worn, 0, 0.071, z + 0.003, 0.051, 0.001, 0.001)
    }
  }
  if (id === 'rime') {
    // Salt-worn light enamel and a short arched silhouette.
    b.add(steel, 0xe2e3d7, new T.TorusGeometry(0.03, 0.006, 8, 24), 0, 0.091, -0.077)
    for (const a of [-1, 1]) {
      panel(steel, 0xcfd2c9, a * 0.032, 0.065, -0.077, 0.013, 0.047, 0.054)
      panel(steel, 0xdadccf, a * w, 0.044, -0.029, 0.007, 0.01, 0.245)
    }
  }
  if (id === 'wraith') {
    const z = -0.044
    for (const a of [-1, 1])
      panel(blue, 0x777d81, a * 0.032, 0.091, z, 0.012, 0.052, 0.035, 0.004, 0, a * 0.095)
    panel(blue, 0x777d81, 0, 0.116, z, 0.071, 0.012, 0.035)
    panel(blue, coal, 0, 0.073, z, 0.078, 0.014, 0.056)
    for (const a of [-1, 1]) {
      tube(steel, worn, a * 0.029, 0.114, z + 0.018, 0.0027, 0.002, 14)
      tube(blue, coal, a * 0.029, 0.114, z + 0.019, 0.0016, 0.002, 6)
      panel(blue, 0x302e29, a * 0.026, 0.094, z, 0.005, 0.034, 0.015, 0.002, 0, a * 0.092)
      pin(a * 0.038, 0.084, z, 0.006)
    }
    // Curved coated glass. The two eyes each see the reflected station
    // at their own angle through a faintly discolored edge.
    const pane = new T.PlaneGeometry(0.052, 0.032, 14, 7)
    const pos = pane.attributes.position
    const color = []
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / 0.026,
        y = pos.getY(i) / 0.016
      pos.setZ(i, 0.0042 * x * x + 0.0016 * y * y)
      const rim = Math.max(x * x, y * y)
      color.push(0.13 + 0.37 * rim, 0.34 + 0.18 * rim, 0.48 - 0.28 * rim)
    }
    pane.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    pane.computeVertexNormals()
    const glass = new T.MeshPhongMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.29,
      depthWrite: false,
      shininess: 103,
      specular: 0xb9e6ff,
      side: T.DoubleSide,
      envMap: alloy.environment.value,
      combine: T.AddOperation,
      reflectivity: 0.81,
    })
    glass.forceSinglePass = true
    mesh(upper, pane, glass, 0, 0.095, z)
  }
  // Ashford's lost-property collection. Each silhouette carries an object
  // from the station: the clock, switchboard, brass bells or ticket counter.
  const brass = 0xd4ae66
  const hoop = (z, r, c) => b.add(steel, c, new T.TorusGeometry(r, 0.005, 6, 22), 0, 0.078, z)
  if (id === 'banshee') {
    for (let i = 0; i < 7; i++) {
      const h = 0.047 + Math.sin(i * 0.53) * 0.053
      for (const a of [-1, 1])
        b.cyl(steel, i % 2 ? tint : brass, a * 0.042, 0.023 + h / 2, -0.16 - i * 0.031, 0.012, h, 0, 0, 10)
    }
  } else if (id === 'jackpot') {
    for (const a of [-1, 1]) {
      b.cyl(steel, brass, a * 0.049, 0.004, -0.075, 0.054, 0.025, 0, H, 24)
      b.cyl(blue, paint, a * 0.063, 0.004, -0.075, 0.045, 0.004, 0, H, 24)
      for (let i = 0; i < 8; i++)
        pin(a * 0.065, 0.004 + 0.033 * Math.sin((i * H) / 2), -0.075 + 0.033 * Math.cos((i * H) / 2), 0.005)
      panel(steel, brass, a * 0.033, 0.055, -0.053, 0.012, 0.018, 0.221)
    }
  } else if (id === 'haven') {
    for (const a of [-1, 1]) {
      panel(steel, tint, a * 0.054, 0.04, -0.106, 0.014, 0.145, 0.131, 0.006, 0.23, a * 0.29)
      for (let i = 0; i < 3; i++)
        panel(blue, paint, a * 0.067, 0.04, -0.088 - i * 0.019, 0.009, 0.087, 0.009, 0.002, 0.23, a * 0.29)
    }
    hoop(-0.094, 0.034, tint)
  } else if (id === 'echo') {
    for (let j = 0; j < 3; j++) hoop(-0.049 - j * 0.087, 0.027 + j * 0.005, j === 1 ? brass : tint)
    for (const a of [-1, 1]) tube(steel, tint, a * 0.042, 0.034, -0.187, 0.011, 0.306)
  } else if (id === 'cinder') {
    for (const a of [-1, 1]) {
      tube(steel, paint, a * 0.05, 0.022, -0.188, 0.026, 0.27)
      for (let j = 0; j < 7; j++) tube(steel, tint, a * 0.05, 0.022, -0.11 - j * 0.027, 0.029, 0.012)
    }
  } else if (id === 'midnight') {
    tube(steel, brass, 0, 0.071, -0.063, 0.052, 0.045)
    tube(blue, paint, 0, 0.071, -0.038, 0.046, 0.007)
    for (let j = 0; j < 12; j++)
      tube(
        steel,
        brass,
        0.038 * Math.sin((j * Math.PI) / 6),
        0.071 + 0.038 * Math.cos((j * Math.PI) / 6),
        -0.032,
        0.0028,
        0.004,
        7,
      )
    b.box(steel, worn, 0, 0.086, -0.029, 0.003, 0.033, 0.004)
    b.box(steel, worn, 0.01, 0.071, -0.029, 0.024, 0.003, 0.004)
  } else if (id === 'undertow') {
    for (const a of [-1, 1]) {
      b.cyl(blue, paint, a * 0.058, -0.008, -0.133, 0.084, 0.046, 0, H, 24)
      b.cyl(steel, tint, a * 0.084, -0.008, -0.133, 0.071, 0.009, 0, H, 24)
      for (let j = 0; j < 8; j++)
        pin(a * 0.09, -0.008 + 0.055 * Math.sin((j * H) / 2), -0.133 + 0.055 * Math.cos((j * H) / 2), 0.008)
    }
  } else if (id === 'vesper') {
    for (const a of [-1, 1]) {
      panel(steel, brass, a * 0.035, 0.07, -0.136, 0.014, 0.064, 0.26, 0.006, 0.14)
      for (let j = 0; j < 5; j++)
        b.cyl(steel, brass, a * 0.046, 0.017, -0.116 - j * 0.035, 0.015, 0.068 - 0.008 * j, 0, 0, 12)
    }
  } else if (id === 'briar') {
    for (const a of [-1, 1])
      for (let j = 0; j < 7; j++)
        panel(
          steel,
          j % 2 ? tint : paint,
          a * 0.047,
          0.047,
          -0.12 - j * 0.035,
          0.018,
          0.088,
          0.033,
          0.008,
          -0.66,
          a * 0.26,
        )
  } else if (id === 'domino') {
    for (let j = 0; j < 3; j++) {
      panel(steel, tint, 0, 0.068, 0.008 - j * 0.081, 0.062, 0.014, 0.071)
      for (const a of [-1, 1])
        for (let i = 0; i <= j; i++)
          b.cyl(blue, coal, a * 0.014, 0.076, 0.008 - j * 0.081 - (i - j * 0.5) * 0.019, 0.005, 0.002)
    }
  }
  // Scuffed enamel inlay, beveled trim and a worn inventory stripe on
  // the camera-facing side of the fictional Ashford collection.
  const enamelTint = compact ? 0xa69b79 : twin ? 0xaa7454 : 0x878675
  for (const side of [-1, 1]) {
    panel(blue, 0x393c3d, side * (w - 0.005), 0.015, 0.107, 0.006, 0.048, 0.024, 0.002, 0, -side * 0.11)
    for (const j of [-1, 1]) {
      tube(steel, 0x9f9888, side * w * 0.68, 0.014 + j * 0.021, 0.12, 0.0039, 0.004, 12)
      tube(blue, 0x39383b, side * w * 0.68, 0.014 + j * 0.021, 0.122, 0.0021, 0.002, 6)
    }
    panel(steel, 0x9a9b97, side * (w - 0.002), 0.047, -0.058, 0.004, 0.004, 0.156, 0.0016)
    for (let j = 0; j < 3; j++) {
      const z = -0.142 + j * 0.006
      b.box(blue, enamelTint, side * (w + 0.0033), 0.018, z, 0.0013, 0.039, 0.0032, 0, 0, 0, -0.32)
    }
  }
  b.add(steel, 0x82817d, new T.TorusGeometry(0.009, 0.0014, 5, 18), 0, 0.018, 0.125)
  tube(blue, 0x16191a, 0, 0.018, 0.126, 0.0049, 0.002, 14)
  b.build(upper)
  // Layered lower silhouette, hand-worn leather and cross-hatched rubber.
  panel(blue, gunmetal, 0, -0.041, -0.029, 2 * w + 0.004, 0.044, 0.26, 0.008)
  panel(rubber, 0xcccccc, 0, -0.11, 0.057, 0.059, 0.164, 0.073, 0.012, -0.22)
  panel(blue, 0x878887, 0, -0.186, 0.077, 0.068, 0.022, 0.08, 0.006, -0.22)
  panel(blue, gunmetal, 0, -0.095, -0.012, 0.019, 0.011, 0.088, 0.003)
  panel(blue, gunmetal, 0, -0.074, -0.044, 0.02, 0.05, 0.012, 0.004, -0.14)
  const mz = magPose(id).z
  panel(blue, paint, 0, -0.064, mz, 0.078, 0.044, 0.112, 0.006)
  panel(steel, 0x9d9b91, 0, -0.084, mz, 0.081, 0.01, 0.115, 0.003)
  panel(rubber, coal, 0, -0.089, mz, 0.066, 0.004, 0.096, 0.002)
  for (const a of [-1, 1]) {
    panel(leather, twin || wrap ? tint : 0x777674, a * 0.029, -0.121, 0.06, 0.009, 0.114, 0.063, 0.004, -0.21)
    pin(a * 0.034, -0.079, 0.052, 0.006)
    pin(a * 0.034, -0.156, 0.067, 0.005)
    pin(a * (w + 0.002), -0.038, 0.058, 0.006)
    for (let j = 0; j < 4; j++)
      b.box(steel, gunmetal, a * 0.041, -0.064, mz + 0.025 - j * 0.017, 0.003, 0.021, 0.005)
  }
  // Folded, cloth-bound lower edge. Individual stitches catch the light
  // as the glove rolls away from the housing.
  for (const side of [-1, 1]) {
    panel(
      leather,
      wrap || twin ? 0xa07a54 : 0x6b706c,
      side * (w + 0.001),
      -0.043,
      -0.045,
      0.005,
      0.019,
      0.181,
      0.002,
    )
    for (let i = 0; i < 16; i++) {
      const z = 0.038 - i * 0.011
      b.box(rubber, 0x302a23, side * (w + 0.0034), -0.042, z, 0.001, 0.004, 0.009)
      b.box(steel, 0x978776, side * (w + 0.004), -0.042, z, 0.0008, 0.0013, 0.006, 0, 0, 0, 0.17)
    }
  }
  const brace = braceZ(id)
  if (!compact) {
    panel(rubber, 0xb0afaa, 0, -0.102, brace, 0.052, 0.156, 0.061, 0.012)
    for (let i = 0; i < 6; i++)
      panel(rubber, 0x838688, 0, -0.079 - i * 0.017, brace, 0.056, 0.01, 0.065, 0.004)
    panel(blue, gunmetal, 0, -0.175, brace, 0.061, 0.017, 0.071)
  } else {
    panel(blue, gunmetal, 0, -0.05, -0.181, 0.055, 0.048, 0.066)
    panel(rubber, 0x797e7f, 0, -0.106, brace, 0.049, 0.117, 0.058, 0.01)
  }
  const reach = length - 0.142
  if (twin || wrap) {
    for (const a of [-1, 1]) {
      panel(leather, twin ? 0xdbaa78 : 0xcf8264, a * (w + 0.002), -0.031, -0.038, 0.008, 0.023, 0.23, 0.004)
      for (const z of [0.056, -0.127]) pin(a * (w + 0.006), -0.031, z, 0.004)
    }
  }
  if (twin) {
    for (const a of [-1, 1]) {
      tube(blue, 0x82888a, a * 0.029, 0.02, -0.142 - reach / 2, 0.029, reach)
      tube(steel, 0xb3b4ad, a * 0.029, 0.02, -0.191, 0.031, 0.014)
    }
    panel(leather, id === 'tempest' ? 0xbd7950 : tint, 0, -0.017, -0.284, 0.119, 0.072, 0.23, 0.018)
    for (let j = 0; j < 11; j++) b.box(blue, 0x514138, 0, -0.015, -0.195 - j * 0.018, 0.121, 0.044, 0.005)
    panel(blue, gunmetal, 0, 0.047, -0.32, 0.013, 0.009, 0.344)
  } else {
    tube(blue, 0x7e8386, 0, 0.016, -0.142 - reach / 2, 0.024, reach)
    const depth = compact ? 0.053 : reach * (short ? 0.51 : 0.76),
      z = -0.145 - depth / 2
    panel(steel, tint, 0, 0.008, z, 2 * w + 0.001, 0.082, depth, 0.011)
    panel(blue, paint, 0, -0.023, z, w * 2 + 0.006, 0.055, depth, 0.009)
    if (!compact) {
      for (const a of [-1, 1]) {
        for (let j = 0; j < (short ? 3 : 6); j++) {
          const p = -0.172 - (j * depth) / (short ? 3.6 : 7)
          panel(blue, coal, a * w, 0.023, p, 0.006, 0.018, depth * 0.105, 0.003)
          b.box(steel, worn, a * w, 0.012, p, 0.007, 0.002, depth * 0.093)
        }
        b.box(blue, coal, a * 0.021, 0.049, z, 0.004, 0.004, depth * 0.95)
      }
      for (let i = 0; i < (wrap ? 7 : 2); i++) {
        const p = z + depth * 0.19 - i * (wrap ? 0.014 : 0.045)
        panel(
          wrap ? leather : rubber,
          wrap ? 0xc68668 : 0x898782,
          0,
          -0.016,
          p,
          w * 2 + 0.012,
          0.079,
          wrap ? 0.016 : 0.011,
          0.005,
          0.055,
        )
      }
    }
    tube(blue, short ? 0x666d74 : 0x51575a, 0, 0.016, -length, short ? 0.037 : 0.028, short ? 0.134 : 0.058)
    tube(steel, 0x989893, 0, 0.016, -length - 0.021, short ? 0.038 : 0.029, 0.006)
  }
  panel(blue, gunmetal, 0, 0.051, -length + 0.024, 0.015, 0.044, 0.026, 0.003)
  tube(steel, 0xe3ad67, 0, 0.068, -length + 0.038, 0.004, 0.003)
  // Worn thumb rests and a folded canvas retention tab below the grip.
  for (const a of [-1, 1]) {
    panel(rubber, 0x807f72, a * 0.033, -0.084, 0.061, 0.013, 0.035, 0.064, 0.005, -0.24)
    for (let i = 0; i < 7; i++)
      b.box(blue, 0x544c42, a * 0.039, -0.097 + i * 0.004, 0.064, 0.003, 0.0026, 0.046, 0, 0, 0, -0.22)
    pin(a * (w + 0.002), -0.039, 0.083, 0.0043)
    b.cyl(leather, 0xd96627, a * (w + 0.003), -0.034, 0.071, 0.0031, 0.0021, 0, H, 12)
  }
  b.add(
    steel,
    0x8e8177,
    new T.TorusGeometry(0.014, 0.0025, 6, 20).scale(0.89, 1.16, 1),
    0,
    -0.194,
    0.105,
    0.35,
  )
  panel(leather, 0xb59c79, 0, -0.191, 0.111, 0.018, 0.018, 0.025, 0.003, -0.41)
  b.build(base)
  return base
}

export function emitter(parent, maps, alloy, held = true) {
  const root = group(parent),
    cache = library.get(alloy) || {}
  library.set(alloy, cache)
  const instances = {}
  let active, model, right
  if (held) {
    right = glove(root, alloy)
    right.root.scale.setScalar(1 / 0.66)
    right.root.position.set(0, -0.119, 0.061)
    right.root.rotation.x = -0.16
  }
  const installed = magazine(root, alloy)
  installed.scale.setScalar(1 / 0.66)
  const flare = held
    ? new T.Sprite(
        new T.SpriteMaterial({
          map: gradient(),
          color: 0xffbf76,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      )
    : null
  const vapor = held
    ? new T.Sprite(
        new T.SpriteMaterial({
          transparent: true,
          depthWrite: false,
          color: 0xc1c6c4,
          map: texture(128, 128, (c) => {
            for (let i = 0; i < 26; i++) {
              const u = i / 25,
                x = 64 + Math.sin(u * 8) * u * 14,
                y = 108 - u * 81,
                r = 9 + 21 * u
              const puff = c.createRadialGradient(x, y, 0, x, y, r)
              puff.addColorStop(0, 'rgba(255,255,255,.22)')
              puff.addColorStop(1, 'rgba(190,198,202,0)')
              c.fillStyle = puff
              c.fillRect(0, 0, 128, 128)
            }
          }),
        }),
      )
    : null
  if (flare) {
    vapor.visible = false
    root.add(flare, vapor)
  }
  function configure(id) {
    if (active === id) return
    active = id
    if (model) root.remove(model)
    // The carousel revisits these instances frequently. Keep one per owner.
    model = instances[id] ??= (cache[id] ??= build(alloy, id)).clone()
    root.add(model)
    installed.position.copy(magPose(id))
  }
  function update(s, recoil, charge) {
    configure(s.gun)
    // Short snap back, a pause at the stop and a spring return. The hand
    // stays attached to the frame while the metal upper travels.
    const phase = 0.205 - s.blast
    const slide = T.MathUtils.smoothstep(phase, 0, 0.027) * (1 - T.MathUtils.smoothstep(phase, 0.038, 0.104))
    model.children[0].position.z = slide * (active === 'arc' ? 0.047 : 0.021)
    installed.visible = s.magazine || !!s.reload
    installed.position.y = -0.159 - charge * 0.31
    installed.rotation.x = charge * -0.26
    installed.scale.setScalar((1 - 0.92 * T.MathUtils.smoothstep(charge, 0.7, 0.98)) / 0.66)
    flare.visible = recoil > 0.072
    flare.position.set(0, 0.015, -designs[active][0] - 0.061)
    flare.material.opacity = Math.min(1, recoil * 8)
    flare.scale.setScalar(recoil * 1.68)
    const age = 1 - s.blast / 0.205
    vapor.visible = age > 0.11 && age < 1
    if (vapor.visible) {
      vapor.position.copy(flare.position)
      vapor.position.y += 0.012 + 0.078 * age * age
      vapor.position.z -= 0.16 * age
      vapor.scale.set(0.061 + 0.13 * age, 0.09 + 0.16 * age, 1)
      vapor.material.rotation = -0.25 + 0.48 * age
      vapor.material.opacity = 0.32 * Math.sin(Math.PI * age)
    }
  }
  function stow(hide) {
    model.visible = !hide
    if (hide) {
      installed.visible = false
      flare.visible = false
      vapor.visible = false
    }
  }
  configure('arc')
  return {
    root,
    right,
    installed,
    configure,
    update,
    stow,
    tip: () => V(0, 0.015, -designs[active][0] - 0.056),
  }
}

// Pool spent brass in one instanced draw. Motion is in the room's frame,
// so turning the wrist after a shot leaves the tumbling case behind.
export function brassEffects(scene, alloy) {
  const shape = [
    [0, -0.017],
    [0.0069, -0.017],
    [0.0075, -0.016],
    [0.0075, -0.014],
    [0.0061, -0.014],
    [0.0061, -0.012],
    [0.0072, -0.011],
    [0.0064, 0.017],
    [0.0057, 0.017],
    [0.0056, 0.007],
    [0, 0.007],
  ]
  const geo = new T.LatheGeometry(
    shape.map(([x, y]) => new T.Vector2(x, y)),
    12,
  )
  const material = new T.MeshPhongMaterial({
    color: 0xc79356,
    specular: 0xf7de94,
    shininess: 66,
    emissive: 0x271303,
    envMap: alloy.environment.value,
    combine: T.AddOperation,
    reflectivity: 0.61,
  })
  const mesh = new T.InstancedMesh(geo, material, 18),
    dummy = new T.Object3D()
  mesh.frustumCulled = false
  mesh.count = 0
  scene.add(mesh)
  const pool = Array.from({ length: mesh.instanceMatrix.count }, () => ({
    position: V(),
    speed: V(),
    age: 3,
  }))
  let index = 0,
    previous = 0
  return {
    get count() {
      return mesh.count
    },
    reset() {
      for (const c of pool) c.age = 3
      mesh.count = 0
      previous = 0
    },
    eject(root) {
      const c = pool[index++ % pool.length]
      root.localToWorld(c.position.set(0.045, 0.037, -0.05))
      c.speed
        .set(1.45, 0.91 + Math.random() * 0.51, -0.41 * Math.random())
        .transformDirection(root.matrixWorld)
        .multiplyScalar(1.96)
      c.age = 0
      c.hit = false
      c.spin = 26 + 19 * Math.random()
    },
    update(t) {
      const dt = Math.min(0.1, Math.max(0, t - previous))
      previous = t
      mesh.count = 0
      for (const c of pool) {
        if (c.age >= 1.54) continue
        c.age += dt
        c.position.addScaledVector(c.speed, dt)
        c.position.y -= 4.905 * dt * dt
        c.speed.y -= 9.81 * dt
        if (c.position.y < 0.026) {
          c.hit = true
          c.position.y = 0.026
          c.speed.set(c.speed.x * 0.69, -c.speed.y * 0.24, c.speed.z * 0.69)
        }
        dummy.position.copy(c.position)
        dummy.rotation.set(c.hit ? 0 : c.age * c.spin, c.age * 5, c.hit ? H : 0.27 + c.age * 19)
        dummy.scale.setScalar(1 - T.MathUtils.smoothstep(c.age, 1.23, 1.54))
        dummy.updateMatrix()
        mesh.setMatrixAt(mesh.count++, dummy.matrix)
      }
      mesh.visible = !!mesh.count
      if (mesh.count) mesh.instanceMatrix.needsUpdate = true
    },
  }
}
