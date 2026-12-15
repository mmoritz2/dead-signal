import * as T from './assets/three.module.min.js'
import { Batch, group, V, lit, neon, texture } from './geometry.js'

// Project the reflector optics from the light's own perspective. A slightly
// uneven focus and faint rings at the edge separate the hotspot from its spill.
function reflector() {
  return texture(512, 512, (c, w, h) => {
    const pixels = c.createImageData(w, h)
    for (let i = 0; i < w * h; i++) {
      const x = ((i % w) - 256) / 256,
        y = (Math.floor(i / w) - 256) / 256
      const a = Math.atan2(y, x),
        r = Math.hypot(x, y) * (1 + 0.004 * Math.sin(9 * a) + 0.008 * Math.sin(4 * a))
      const rim = Math.exp(-((r - 0.36) ** 2) * 850) * 0.054 + Math.exp(-((r - 0.715) ** 2) * 1100) * 0.022
      const falloff = 0.12 * Math.exp(-r * r * 2.6) + 0.88 / (1 + (r / 0.343) ** 5) + rim
      const streak =
        (Math.sin(27 * a) * 0.014 + Math.sin(18 * a) * 0.023 + Math.cos(25 * r) * 0.037) * Math.min(1, r * 3)
      const light = 255 * Math.pow(falloff * (1 + streak), 1 / 2.2)
      pixels.data.set(
        [light * (1 - 0.09 * r), light * (0.98 + 0.026 * r), light * (0.926 + 0.16 * r), 255],
        i * 4,
      )
    }
    c.putImageData(pixels, 0, 0)
  })
}

// Free-floating dust stays in world space when the player sweeps the beam.
// One draw, no transparent full-screen overlay or stereo postprocessing.
function dust(scene, position, direction) {
  const geometry = new T.BufferGeometry(),
    xyz = []
  for (let i = 0; i < 3200; i++) xyz.push(Math.random() * 12, Math.random() * 8, Math.random() * 12)
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  const uniforms = {
    source: { value: position },
    axis: { value: direction },
    clock: { value: 0 },
    center: { value: V() },
  }
  const particles = new T.Points(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
   uniform vec3 source,axis,center;
   uniform float clock;
   varying float brightness;
   void main(){
      vec3 box=vec3(12.,8.,12.);
      vec3 drift=vec3(.17*sin(clock*.55+position.y*4.),-clock*(.036+.016*sin(position.z*2.)),.08*cos(clock+position.x));
      vec3 p=mod(position+drift-center+box*.5,box)-box*.5;
      vec3 v=p+center-source;
      float z=dot(axis,v);
      float core=max(0.,1.-length(v-z*axis)/max(.01,z*.53));
      brightness=core*core*.63*smoothstep(.25,1.2,z)*(1.-smoothstep(3.,5.9,length(p)))*(.6+.4*sin(position.y*236.+clock));
      gl_Position=projectionMatrix*viewMatrix*vec4(p+center,1.);
      gl_PointSize=clamp((2.2+1.6*cos(position.x*77.))/max(.12,gl_Position.w),1.,6.);
   }`,
      fragmentShader: `
   varying float brightness;
   void main(){
     gl_FragColor=vec4(1.,.95,.83,brightness*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));
   }`,
    }),
  )
  particles.frustumCulled = false
  scene.add(particles)
  return (s, eye, on) => {
    particles.visible = on
    uniforms.center.value.copy(eye)
    uniforms.clock.value = s.time
  }
}

function housing(scene, alloy) {
  const body = group(scene),
    b = new Batch(),
    steel = lit(alloy[1], { specular: 0x657076, shininess: 48, emissive: 0x0a1015 }),
    rubber = lit(null, { emissive: 0x040606 })
  const glass = neon(),
    H = Math.PI * 0.5
  b.box(rubber, 0x161b1e, 0.034, -0.013, 0.03, 0.054, 0.055, 0.052)
  b.cyl(steel, 0x474a45, 0, 0, 0.014, 0.022, 0.135, H, 0, 20)
  for (let j = 0; j < 8; j++) b.cyl(rubber, 0x161a1d, 0, 0, 0.014 + j * 0.008, 0.023, 0.004, H, 0, 18)
  for (const [z, r, h, col] of [
    [0.083, 0.023, 0.009, 0x525855],
    [-0.01, 0.024, 0.006, 0xc79954],
    [-0.035, 0.027, 0.043, 0x22282a],
    [-0.064, 0.031, 0.022, 0x535a5c],
    [-0.075, 0.03, 0.005, 0xad8946],
  ]) {
    b.cyl(steel, col, 0, 0, z, r, h, H, 0, 24)
  }
  for (let i = 0; i < 5; i++) b.cyl(rubber, 0x202122, 0, 0, -0.019 - i * 0.007, 0.029, 0.003, H, 0, 24)
  b.cyl(glass, 0xffe6b8, 0, 0, -0.078, 0.026, 0.002, H, 0, 20)
  b.box(glass, 0x81ffcb, 0, 0.023, 0.027, 0.011, 0.003, 0.008)
  b.build(body)
  return body
}

export function flashlight(scene, renderer, alloy) {
  // Keep the near field readable on pale surfaces. Only this lamp uses
  // the spotlight path. The original distance cutoff still applies.
  T.ShaderChunk.lights_pars_begin = T.ShaderChunk.lights_pars_begin.replace(
    'light.color = spotLight.color * spotAttenuation;',
    'light.color = spotLight.color * spotAttenuation * (lightDistance / (lightDistance + 2.7));',
  )
  const lamp = new T.SpotLight(0xfff9eb, 26, 20, 0.56, 0.42, 1)
  lamp.map = reflector()
  lamp.castShadow = true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  lamp.shadow.mapSize.setScalar(renderer.xr.isPresenting || navigator.maxTouchPoints > 1 ? 512 : 1024)
  lamp.shadow.camera.near = 0.08
  lamp.shadow.bias = -0.00017
  lamp.shadow.normalBias = 0.014
  scene.add(lamp, lamp.target)
  const direction = V(),
    axis = V(0, 0, -1)
  const dustCloud = dust(scene, lamp.position, direction)
  const body = housing(scene, alloy)
  const lightState = { mode: 'head', source: lamp.position, direction }
  const q = new T.Quaternion()
  return (s, hands, held, eye, forward, camera) => {
    const left = hands.left
    const on = s.light !== 'off'
    const wrist = s.light === 'wrist' && left?.hand.visible && held.mode === 'free' && s.roll?.side !== 'left'
    lightState.mode = !on ? 'off' : wrist ? 'wrist' : 'head'
    s.beam = lightState
    body.visible = !!wrist
    if (wrist) {
      const grip = left.grip.visible ? left.grip : left.hand
      grip.getWorldPosition(body.position)
      left.hand.getWorldQuaternion(body.quaternion)
      body.translateX(-0.063)
      body.translateY(0.008)
      direction.copy(axis).applyQuaternion(body.quaternion)
      lamp.position.copy(body.position).addScaledVector(direction, 0.08)
    } else {
      camera.getWorldQuaternion(q)
      lamp.position.set(-0.136, 0.072, -0.04).applyQuaternion(q).add(eye)
      direction.copy(forward)
    }
    lamp.intensity = on ? 26 : 0
    lamp.shadow.autoUpdate = on
    lamp.target.position.copy(lamp.position).addScaledVector(direction, 5)
    dustCloud(s, eye, on)
  }
}
