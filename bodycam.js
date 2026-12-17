import * as T from './assets/three.module.min.js'

// The desktop camera records the linear scene once. A one-pixel meter
// adapts to the average and the center of the image entirely on the GPU.
// WebXR keeps both native eye projections and skips all offscreen passes.
const vertexShader = `
  varying vec2 vUv;
  void main(){ vUv=uv;gl_Position=vec4(position.xy,0.,1.); }
`
const grade = `
 vec3 film(vec3 c){
   float y=dot(c,vec3(.2126,.7152,.0722));
   c=mix(vec3(y),c,.806);
   c*=mix(vec3(.88,1.01,1.09),vec3(1.07,1.015,.94),smoothstep(.012,.39,y));
   // Soft shoulder for bare bulbs and reflections. Retain dark blue shadows.
   // A soft toe preserves separation in dark hair and folds, while a
   // longer highlight shoulder preserves detail under the headlamp.
   c=c*(1.46+.48*c)/(1.+1.21*c+.48*c*c);
   c*=mix(.916,1.052,smoothstep(.012,.235,y));
   return max(vec3(.001),c-.0012);
 }
`
const meter = `
 uniform sampler2D frame,previous;
 uniform float dt;
 varying vec2 vUv;
 void main(){
   vec3 center=textureLod(frame,vec2(.5),7.).rgb;
   vec3 average=textureLod(frame,vec2(.5),12.).rgb;
   float brightness=dot(mix(average,center,.31),vec3(.2126,.7152,.0722));
   float target=clamp(.223/sqrt(brightness+.009),.59,1.82);
   float old=texture2D(previous,vUv).r*2.;
   float k=old<.02||dt<0.?1.:1.-exp(-dt*(target<old?6.2:1.86));
   gl_FragColor=vec4(mix(old,target,k)*.5,0.,0.,1.);
 }
`
const lens = `
 uniform sampler2D frame,exposure;
 uniform float clock,aspect;
 varying vec2 vUv;
 ${grade}
 float noise(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 void main(){
   vec2 p=vUv*2.-1.,lens=p*vec2(aspect,1.);
   float r2=dot(lens,lens)/(1.+aspect*aspect);
   // Barrel distortion is symmetric about the interaction ray.
   vec2 uv=.5+.5*p*(.76+.184*r2+.056*r2*r2);
   vec2 offset=.00155*r2*p;
   vec3 rgb=vec3(texture2D(frame,uv+offset).r,texture2D(frame,uv).g,texture2D(frame,uv-offset).b);
   vec3 glow=textureLod(frame,uv,3.25).rgb*.5+textureLod(frame,uv,5.4).rgb*.5;
   float gain=texture2D(exposure,vec2(.5)).r*2.;
   float grain=noise(gl_FragCoord.xy+mod(floor(clock*30.),256.)*vec2(77.,36.))-.5;
   float chroma=noise(floor(gl_FragCoord.xy*.5)+floor(clock*23.))-.5;
   float pulse=1.+.006*sin(82.*clock+vUv.y*2.);
   vec3 image=rgb*.95+glow*.073+max(glow-.082,vec3(0.))*.32;
   image=film(image*gain*pulse);
   image*=1.-.58*smoothstep(.15,1.,r2);
   gl_FragColor=vec4(image,1.);
   #include <colorspace_fragment>
   float dark=1.-smoothstep(.05,.68,gl_FragColor.g);
   gl_FragColor.rgb+=grain*(.024+.023*dark)+chroma*vec3(.012,-.004,.016)*dark;
   gl_FragColor.rgb*=1.-.86*smoothstep(.87,1.02,r2);
 }
`

export function bodyCamera(renderer) {
  const size = new T.Vector2()
  const shot = new T.WebGLRenderTarget(1, 1, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const pixels = [0, 1].map(() => new T.WebGLRenderTarget(1, 1, { depthBuffer: false }))
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const screen = new T.Scene()
  function pass(fragmentShader, uniforms) {
    return new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    })
  }
  const frame = { value: shot.texture }
  const meterPass = pass(meter, { frame, previous: { value: null }, dt: { value: 0 } })
  const lensPass = pass(lens, { frame, exposure: { value: null }, clock: { value: 0 }, aspect: { value: 1 } })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), meterPass)
  quad.frustumCulled = false
  screen.add(quad)
  // The same response and color temperature in VR, applied directly to
  // illuminated surfaces. No lens distortion on top of headset optics.
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    grade + '\nvec3 CustomToneMapping( vec3 color ){return film(color*toneMappingExposure);}',
  )
  // Approximate the air column with two samples along each eye ray. Clip
  // it to the visible surface and take both samples relative to the actual
  // spotlight so a wrist sweep stays independent of the viewer's gaze.
  T.ShaderChunk.opaque_fragment =
    `
  #if defined(PHONG) && NUM_SPOT_LIGHTS > 0
    float pathLength=length(vViewPosition);
    vec3 pathRay=-vViewPosition/max(pathLength,.01);
    float extent=min(8.,pathLength);
    vec3 nearDust=pathRay*(extent*.34)-spotLights[0].position;
    vec3 farDust=pathRay*(extent*.79)-spotLights[0].position;
    vec3 shaftAxis=-spotLights[0].direction;
    float first=smoothstep(.864,.998,dot(normalize(nearDust),shaftAxis));
    float last=smoothstep(.864,.998,dot(normalize(farDust),shaftAxis));
    float column=(first*first*.6+last*last*.4)*smoothstep(.36,7.8,extent);
    outgoingLight+=vec3(.00022,.000286,.00034)*spotLights[0].color*column;
  #endif
  ` + T.ShaderChunk.opaque_fragment
  // A hint of sensor noise in deep shadow and contrast roll-off in each eye.
  // Only light-reactive surfaces get the finish. Leave text and indicators crisp.
  T.ShaderChunk.fog_fragment += `
  #if defined(TONE_MAPPING) && defined(PHONG)
    float sensor=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    float darkRoom=1.-smoothstep(.02,.51,gl_FragColor.g);
    // Gentle peripheral light falloff in view space preserves the stereo
    // projection. The sensor pattern never changes the tracked camera.
    float offAxis=1.-abs(normalize(vViewPosition).z);
    gl_FragColor.rgb*=1.-.19*smoothstep(.085,.56,offAxis);
    gl_FragColor.rgb+=vec3(.004,.0065,.008)*darkRoom+sensor*(.009+.019*darkRoom);
  #endif`
  let last = 0,
    index = 0,
    sway = 0,
    stride = 0,
    roll = 0,
    turn = 0,
    previousYaw = 0
  const steady = matchMedia('(prefers-reduced-motion: reduce)')
  return {
    reset() {
      last = sway = stride = roll = turn = previousYaw = 0
    },
    pose(cam, s, yaw, walking, enabled) {
      const dt = Math.min(0.08, Math.max(0, s.time - last))
      const active = enabled && !steady.matches
      const jolt = s.hurt > 0 ? Math.exp(-(0.66 - s.hurt) * 11) * Math.sin((0.66 - s.hurt) * 34) : 0
      const angular = yaw - previousYaw
      previousYaw = yaw
      const input = active && Math.abs(angular) < 0.48 ? T.MathUtils.clamp(angular, -0.1, 0.1) : 0
      turn = turn * Math.exp(-dt * 12) + input * 0.29
      sway = T.MathUtils.damp(sway, active && walking ? 1 : 0, 10, dt)
      stride += dt * sway * 9
      roll = T.MathUtils.damp(roll, turn * 0.51 + Math.sin(stride) * sway * 0.015, 11, dt)
      cam.rotation.z = active ? roll + 0.0017 * Math.sin(s.time * 2) + 0.049 * jolt : 0
      cam.position.y = enabled
        ? 1.54 + (active ? 0.022 * sway * Math.sin(2 * stride) + 0.003 * Math.sin(2.6 * s.time) : 0)
        : 1.62
      if (cam.fov !== (enabled ? 91 : 72)) {
        cam.fov = enabled ? 91 : 72
        cam.updateProjectionMatrix()
      }
      return active ? turn : 0
    },
    render(scene, cam, s, enabled, xr) {
      const dt = Math.min(0.15, Math.max(0, s.time - last))
      last = s.time
      renderer.toneMapping = xr ? T.CustomToneMapping : T.NoToneMapping
      if (xr || !enabled) {
        if (xr)
          renderer.toneMappingExposure = T.MathUtils.damp(
            renderer.toneMappingExposure,
            s.light === 'off'
              ? 1.53
              : s.blast > 0.12
                ? 0.71
                : T.MathUtils.lerp(1.04, 1.64, T.MathUtils.smoothstep(s.meterDistance ?? 6, 0.64, 6.7)),
            4,
            dt,
          )
        renderer.render(scene, cam)
        return
      }
      renderer.getDrawingBufferSize(size)
      shot.setSize(size.x, size.y)
      renderer.setRenderTarget(shot)
      renderer.render(scene, cam)
      const { calls, triangles } = renderer.info.render
      const current = pixels[index]
      index = 1 - index
      meterPass.uniforms.previous.value = pixels[index].texture
      meterPass.uniforms.dt.value = s.time <= dt ? -1 : dt
      quad.material = meterPass
      renderer.setRenderTarget(current)
      renderer.render(screen, camera)
      lensPass.uniforms.clock.value = s.time
      lensPass.uniforms.exposure.value = current.texture
      lensPass.uniforms.aspect.value = cam.aspect
      quad.material = lensPass
      renderer.setRenderTarget(null)
      renderer.render(screen, camera)
      renderer.info.render.calls += calls + 1
      renderer.info.render.triangles += triangles + 2
    },
  }
}
