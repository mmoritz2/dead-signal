import { cues } from './cues.js'
import { room, guns } from './survival.js'

let mix
export const audioState = () => mix?.state() || { loaded: false }
export function createMix(ctx, out) {
  const bus = ctx.createGain(),
    ambience = ctx.createGain(),
    reflections = ctx.createConvolver(),
    wet = ctx.createGain()
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -12
  limiter.knee.value = 10
  limiter.ratio.value = 9
  limiter.attack.value = 0.002
  limiter.release.value = 0.19
  bus.connect(limiter).connect(out)
  ambience.connect(bus)
  const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.6), ctx.sampleRate)
  for (let side = 0; side < 2; side++) {
    const data = impulse.getChannelData(side)
    let prev = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate
      prev = prev * 0.57 + (Math.random() - 0.5) * 0.43
      data[i] = t < 0.021 ? 0 : prev * Math.exp(-5 * t)
    }
    for (const t of [0.031, 0.053, 0.097, 0.139]) data[Math.floor((t + 0.005 * side) * ctx.sampleRate)] = 1
  }
  reflections.buffer = impulse
  bus.connect(reflections).connect(wet).connect(limiter)
  wet.gain.value = 0.24

  const tracked = new Set(),
    previous = {},
    counts = {}
  let hushUntil = 0
  let bank,
    serial = 0,
    session,
    beat = 0,
    nextBeat = 0,
    nextRail = 0,
    nextMoan = 0,
    nextCreak = 0
  let walking = 0,
    foot = 0,
    x = 0,
    z = 0,
    lastStep = -1,
    lastHit = -1
  const ready = fetch(new URL('./assets/ashford.mp3', import.meta.url))
    .then((r) => {
      if (!r.ok) throw Error(r.status)
      return r.arrayBuffer()
    })
    .then((bytes) => ctx.decodeAudioData(bytes))
    .then((b) => {
      bank = b
    })
    .catch(() => console.warn('Sample bank unavailable. Using synthesized cues.'))

  function clip(key, gain = 1, point = null, speed = 1, delay = 0, pan = 0) {
    if (!bank) return false
    const list = cues[key]
    let index = Math.floor(Math.random() * list.length)
    if (index === previous[key]) index = (index + 1) % list.length
    previous[key] = index
    const [start, duration] = list[index],
      src = ctx.createBufferSource(),
      amp = ctx.createGain()
    src.buffer = bank
    src.playbackRate.value = speed
    amp.gain.value = gain
    src.connect(amp)
    let node
    if (point && tracked.size < 16) {
      node = ctx.createPanner()
      node.panningModel = tracked.size < 5 && key !== 'step' ? 'HRTF' : 'equalpower'
      node.distanceModel = 'inverse'
      node.refDistance = 2.3
      node.rolloffFactor = 0.5
      node.positionX.value = point.x
      node.positionZ.value = point.z
      node.positionY.value = point.y ?? (key === 'step' ? 0.14 : 1.5)
      const link = { node, point }
      tracked.add(link)
      src.onended = () => tracked.delete(link)
    } else {
      node = ctx.createStereoPanner()
      node.pan.value = pan
    }
    amp.connect(node).connect(bus)
    src.start(ctx.currentTime + delay, start, duration)
    counts[key] = (counts[key] || 0) + 1
    return true
  }
  const vary = () => 0.91 + Math.random() * 0.18
  function play(key, p) {
    if (!bank) return false
    const now = ctx.currentTime
    if (guns[key]?.perk) {
      const f = 0.945 + 0.11 * Math.random()
      clip(key, 0.53, null, f)
      if (key === 'midnight' || key === 'vesper')
        clip('bell', 0.071, null, key === 'midnight' ? 0.51 : 1.53, 0.082)
      return true
    }
    switch (key) {
      case 'discharge':
        clip('snap', 0.52, p, 0.71)
        clip('crash', 0.44, p, 0.62, 0.039)
        clip('rail', 0.24, p, 1.6, 0.092)
        return false
      case 'deadeye':
        clip('thud', 0.41, p, 0.62)
        clip('snap', 0.4, p, 1.44, 0.034)
        return false
      case 'rebound':
        clip('rail', 0.13, p, 1.97, 0.036)
        return false
      case 'punch':
        clip('lock', 0.46, null, 1.15)
        return clip('bell', 0.17, null, 1.69, 0.123)
      case 'rafters':
        clip('crash', 0.28, p, 1.48)
        return clip('scrape', 0.43, p, 0.74, 0.13)
      case 'skitter':
        clip('snap', 0.24, p, 1.45 * vary())
        return clip('scrape', 0.22, p, 1.86 * vary(), 0.052)
      case 'spring':
        clip('snarl', 0.54, p, 0.68)
        return clip('hinge', 0.3, p, 1.86, 0.24)
      case 'slip':
        clip('snap', 0.46, p, 1.22)
        return clip('shriek', 0.37, p, 1.51)
      case 'dive':
        clip('veil', 0.34, p, 2.08)
        return clip('shriek', 0.46, p, p.hunt.side ? 1.21 : 0.91, 0.09)
      case 'landing':
        clip('thud', 0.55, p, 0.79)
        return clip('crash', 0.19, p, 1.75, 0.055)
      case 'distress':
        hushUntil = now + 1.5
        ambience.gain.setTargetAtTime(0.011, now, 0.11)
        clip('lock', 0.27, p, 1.75)
        clip('echo', 0.23, p, 1.54, 0.04)
        return clip('murmur', 0.4, p, 1.24, 0.124)
      case 'squelch':
        clip('snap', 0.29, p, 1.37)
        clip('bell', 0.21, p, 2.13, 0.026)
        return clip('veil', 0.27, p, 1.36, 0.11)
      case 'breach':
        clip('rail', 0.29, p, 0.76)
        clip('rush', 0.45, p, 1.69, 0.07)
        return clip('snarl', 0.52, p, 0.89, 0.19)
      case 'rasp':
        clip('scrape', 0.28, p, 0.7)
        return clip('breath', 0.34, p, 0.84, 0.095)
      case 'knuckle':
        for (const t of [0, 0.061, 0.157]) clip('snap', 0.29, p, 1.48 - 2.9 * t, t)
        return clip('hinge', 0.22, p, 1.72, 0.13)
      case 'spring':
        clip('thud', 0.34, p, 1.17)
        clip('rush', 0.36, p, 1.32, 0.047)
        return clip('shriek', 0.48, p, 1.14, 0.167)
      case 'unrest':
        hushUntil = now + 1.17
        ambience.gain.setTargetAtTime(0.013, now, 0.09)
        clip('breath', 0.26, p, 0.92)
        return clip('hinge', 0.19, p, 1.24)
      case 'sitUp':
        clip('thud', 0.48, p, 0.72)
        clip('shriek', 0.48, p, 0.93, 0.035)
        return clip('crash', 0.24, p, 1.63, 0.26)
      case 'congregation':
        clip('bell', 0.32, p, 0.48)
        for (const sign of [-1, 1]) {
          const side = { x: -12 + sign * 2.5, z: 5 }
          clip('snap', 0.31, side, 0.65 + sign * 0.12, 0.084 + sign * 0.057)
          clip('murmur', 0.32, side, 1 + sign * 0.29, 0.29 + sign * 0.21)
        }
        return clip('veil', 0.24, p, 0.74)
      case 'drawer':
        clip('crash', 0.31, p, 0.91)
        clip('snarl', 0.47, p, 0.78, 0.09)
        return clip('lock', 0.32, p, 0.7, 0.28)
      case 'scrabble':
        return clip('scrape', 0.32, p, 1.49)
      case 'doubleTake':
        return clip('snarl', 0.34, p, 1.33, 0.27)
      case 'primed':
        clip('hinge', 0.38, p, 0.82)
        clip('lock', 0.26, p, 0.56, 0.23)
        return clip('bell', 0.24, p, 1.32, 0.32)
      case 'ripCurtain':
        clip('scrape', 0.43, p, 1.68)
        return clip('snap', 0.21, p, 0.66, 0.073)
      case 'clothRush':
        clip('rush', 0.34, p, 1.67)
        clip('shriek', 0.39, p, 1.19, 0.056)
        return clip('breath', 0.32, p, 0.83, 0.48)
      case 'grateDrop':
        clip('hinge', 0.42, p, 1.74)
        clip('crash', 0.38, p, 0.97, 0.105)
        return clip('rail', 0.26, p, 1.47, 0.24)
      case 'splashDown':
        clip('thud', 0.52, p, 0.68)
        clip('rush', 0.39, p, 1.54, 0.014)
        return clip('snarl', 0.46, p, 0.94, 0.121)
      case 'floodgate':
        clip('lock', 0.31, p, 0.61)
        clip('scrape', 0.41, p, 0.74, 0.073)
        return clip('rail', 0.33, p, 0.75, 0.251)
      case 'undertowRush':
        clip('thud', 0.43, p, 0.67)
        clip('shriek', 0.33, p, 0.72, 0.025)
        clip('snarl', 0.31, { x: p.x - 0.64, z: p.z + 0.81 }, 1.21, 0.13)
        return clip('breath', 0.39, p, 0.87, 0.64)
      case 'toll':
        clip('bell', 0.46, p, 0.72)
        return clip('bell', 0.26, p, 1.08, 0.46)
      case 'summon':
        hushUntil = now + 1.3
        ambience.gain.setTargetAtTime(0.019, now, 0.095)
        clip('veil', 0.32, p, 0.72)
        clip('hinge', 0.16, p, 0.57, 0.32)
        clip('breath', 0.22, p, 1.09, 0.38)
        return false
      case 'pursuit':
        return clip('step', 0.41, p, 0.64 + 0.34 * Math.random())
      case 'behind':
        return clip('murmur', 0.42, p, 1.44)
      case 'screech':
        clip('shriek', 0.53, p, 0.79)
        clip('snarl', 0.21, p, 1.65, 0.07)
        clip('thud', 0.39, null, 0.64, 0.05)
        return false
      case 'wings':
        clip('rush', 0.29, p, 1.56)
        return false
      case 'rattle':
        clip('lock', 0.18, p, 0.84)
        return clip('lock', 0.23, p, 1.14, 0.21)
      case 'glass':
        clip('crash', 0.43, p, 1.45)
        clip('thud', 0.32, p, 0.72)
        clip('thud', 0.19, p, 0.92, 0.34)
        clip('scrape', 0.18, p, 0.68, 0.44)
        return false
      case 'catch':
        clip('snap', 0.4, p, 1.08)
        return clip('bell', 0.14, null, 1.89, 0.05)
      case 'repeat':
        return clip('echo', 0.25, p, 0.84)
      case 'coin':
        clip('snap', 0.21, p, 1.8)
        return clip('bell', 0.18, null, 2.35, 0.08)
      case 'chime':
        clip('bell', 0.31, null, 0.55)
        return clip('murmur', 0.19, p, 1.25)
      case 'shutter':
        clip('snap', 0.44, p, 1.9)
        clip('lock', 0.24, p, 1.38, 0.055)
        clip('shriek', 0.38, p, 1.14, 0.15)
        return clip('veil', 0.27, p, 1.62, 0.48)
      case 'locker':
        for (const [x, t] of [
          [-1.93, 0],
          [1.93, 0.09],
          [0, 0.19],
        ])
          clip('crash', 0.31, { x: p.x + x, z: p.z }, 1.33 - t * 2, t)
        clip('snarl', 0.48, p, 0.82, 0.24)
        return clip('hinge', 0.23, p, 1.64, 0.73)
      case 'lastTrain':
        clip('rail', 0.41, p, 0.76)
        clip('bell', 0.24, p, 1.74, 0.043)
        return clip('thud', 0.33, p, 0.78, 0.16)
      case 'stowaway':
        clip('rush', 0.38, p, 1.59)
        clip('shriek', 0.41, p, 0.89, 0.105)
        return clip('lock', 0.29, p, 0.74, 0.62)
      case 'scatter':
        clip('crash', 0.41, p, 1.39)
        clip('snarl', 0.5, p, 0.77, 0.087)
        for (const delay of [0.04, 0.17, 0.235, 0.42, 0.73]) clip('snap', 0.23, p, 1.63 - delay, delay)
        return clip('veil', 0.29, p, 1.34, 0.16)
      case 'revive':
        clip('rail', 0.4, p, 0.61)
        clip('shriek', 0.46, p, 1.17, 0.064)
        clip('thud', 0.34, p, 0.75, 0.14)
        return clip('breath', 0.47, p, 0.81, 0.68)
      case 'surface':
        clip('rush', 0.48, p, 1.6)
        clip('fall', 0.34, p, 0.76, 0.018)
        clip('snarl', 0.47, p, 0.92, 0.11)
        return clip('rush', 0.19, p, 0.91, 0.74)
      case 'drum':
        clip('hinge', 0.37, p, 1.53)
        clip('thud', 0.52, p, 0.68, 0.047)
        clip('snarl', 0.46, p, 1.38, 0.09)
        return clip('lock', 0.25, p, 0.94, 0.46)
      case 'rattleBars':
        clip('rail', 0.33, p, 1.36)
        clip('snarl', 0.39, p, 0.8, 0.049)
        for (const delay of [0, 0.074, 0.23, 0.48]) clip('lock', 0.36 - delay * 0.32, p, 0.87 + delay, delay)
        return false
      case 'deadAir':
        clip('bell', 0.39, p, 2.41)
        clip('bell', 0.27, p, 2.26, 0.152)
        clip('snap', 0.3, p, 1.8, 0.43)
        return clip('murmur', 0.39, p, 0.76, 0.49)
      case 'contact':
        clip('lock', 0.37, p, 0.72)
        return clip('snap', 0.23, p, 1.54, 0.124)
      case 'grid':
        clip('rail', 0.32, p, 0.51, 0.15)
        return clip('bell', 0.27, null, 1.19, 0.32)
      case 'listenMask':
        clip('snap', 0.26, p, 1.62)
        return clip('breath', 0.29, p, 1.27, 0.055)
      case 'unmask':
        clip('snap', 0.35, p, 0.77)
        clip('shriek', 0.31, p, 0.82, 0.086)
        return clip('crash', 0.26, p, 1.68, 0.56)
      case 'listen':
        hushUntil = now + 2.2
        ambience.gain.setTargetAtTime(0.027, now, 0.12)
        clip('breath', 0.35, p, 0.77)
        return clip('scrape', 0.2, p, 0.61, 0.08)
      case 'neckTurn':
        hushUntil = now + 1.02
        clip('snap', 0.44, p, 0.62)
        clip('scrape', 0.29, p, 1.72, 0.144)
        return clip('murmur', 0.21, p, 0.74, 0.25)
      case 'pursuit':
        clip('step', 0.43, p, 0.97)
        clip('step', 0.52, p, 1.06, 0.154)
        return clip('snarl', 0.42, p, 0.69, 0.057)
      case 'mourn':
        hushUntil = now + 2.1
        ambience.gain.setTargetAtTime(0.017, now, 0.113)
        clip('breath', 0.35, p, 0.68)
        return clip('murmur', 0.17, p, 1.33, 0.207)
      case 'gasp':
        clip('breath', 0.33, p, 1.79)
        return clip('lock', 0.13, p, 0.61, 0.113)
      case 'uncover':
        clip('veil', 0.41, p, 1.77)
        clip('snap', 0.33, p, 0.67, 0.025)
        return clip('snarl', 0.41, p, 0.66, 0.11)
      case 'echoStep':
        hushUntil = now + 1.93
        ambience.gain.setTargetAtTime(0.018, now, 0.091)
        clip('step', 0.28, p.chorus[0], 0.8)
        return clip('step', 0.17, p, 1.35, 0.22)
      case 'doubleKnock':
        clip('lock', 0.29, p, 1.12)
        return clip('lock', 0.36, p, 0.72, 0.124)
      case 'split':
        clip('fall', 0.38, p.chorus[0], 0.64)
        clip('rush', 0.43, p, 1.37, 0.03)
        return clip('snarl', 0.38, p, 1.45, 0.109)
      case 'winch':
        hushUntil = now + 1.58
        ambience.gain.setTargetAtTime(0.028, now, 0.046)
        clip('hinge', 0.21, p, 0.76)
        return clip('rail', 0.3, p, 1.69, 0.152)
      case 'strain':
        clip('scrape', 0.27, p, 0.66)
        return clip('breath', 0.36, p, 1.43, 0.08)
      case 'reel':
        clip('rush', 0.37, p, 1.57)
        return clip('lock', 0.29, p, 0.85, 0.18)
      case 'vigil':
        hushUntil = now + 1.87
        ambience.gain.setTargetAtTime(0.029, now, 0.063)
        clip('murmur', 0.26, p.chorus[0], 0.71)
        return clip('murmur', 0.28, p.chorus[1], 1.16, 0.19)
      case 'vigilTurn':
        clip('snap', 0.31, p.chorus[0], 0.91)
        clip('snap', 0.27, p, 1.24, 0.132)
        return clip('snap', 0.31, p.chorus[1], 0.7, 0.31)
      case 'shatterMask':
        clip('crash', 0.24, p, 1.73)
        return clip('snarl', 0.41, p, 0.76, 0.05)
      case 'foreboding':
        // Make space for the movement cue before the sudden entrance.
        hushUntil = now + 1.4
        ambience.gain.setTargetAtTime(0.04, now, 0.048)
        clip('murmur', 0.34, p, 1.24)
        return clip('scrape', 0.13, p, 1.56, 0.1)
      case 'jolt':
        clip('shriek', 0.67, p, p.kind === 0 ? 0.86 : p.kind === 1 ? 1.14 : 1)
        clip('crash', 0.35, p, 0.83 + 0.09 * p.kind, p.kind === 2 ? 0.29 : 0.042)
        clip('thud', 0.33, null, 0.67, 0.19)
        return true
      case 'grasp':
      case 'magazine':
        return clip('snap', 0.22, null, 0.76, 0, -0.19)
      case 'insert':
      case 'eject':
        clip('snap', 0.32, null, key === 'insert' ? 1 : 0.84, 0.018)
        return false
      case 'clatter':
        return clip('crash', 0.16, p, 1.56)

      case 'draw':
        clip('lock', 0.47, p, 0.81)
        clip('lock', 0.38, p, 1.12, 0.092)
        clip('hinge', 0.36, p, 1.19, 0.15)
        clip('rush', 0.31, p, 1.68, 0.13)
        serial = 0
        return true
      case 'tick':
        clip('bell', 0.19, p, [0.5, 0.595, 0.749, 0.891, 1, 1.189, 1.498, 1.782][serial++ % 8])
        clip('lock', 0.13, p, 2.1)
        return true
      case 'reward':
        for (const [i, f] of [1, 1.5, 2, 2.38].entries()) clip('bell', 0.24, p, f, i * 0.076)
        return true
      case 'claim':
        return clip('rush', 0.39, null, 2.6)
      case 'slam':
        return clip('lock', 0.53, p, 0.67)
      case 'veil':
        clip('lock', 0.41, null, 0.56)
        clip('murmur', 0.33, p, 0.91)
        clip('veil', 0.54, p, vary())
        clip('breath', 0.24, p, 0.74, 0.64)
        return true
      case 'whisper':
        clip('snarl', 0.51, p, 0.76)
        return clip('breath', 0.34, null, 1.53)
      case 'banish':
        clip('rush', 0.36, null, 2)
        clip('bell', 0.33, null, 1.5, 0.18)
        return clip('bell', 0.25, null, 0.75, 0.32)
      case 'groan':
        return clip('groan', 0.56, p, vary())
      case 'snarl':
        return clip('snarl', 0.65, p, p?.heavy ? 0.76 : vary())
      case 'step':
        if (now - lastStep < 0.074) return true
        lastStep = now
        return clip('step', p?.heavy ? 0.49 : 0.34, p, p?.heavy ? 0.78 : vary())
      case 'hit':
      case 'kill':
        if (now - lastHit < 0.04) return true
        lastHit = now
        clip('thud', 0.41, p, vary())
        if (key === 'kill') clip('fall', 0.43, p, vary(), 0.047)
        return true
      case 'hurt':
        clip('thud', 0.4, null, 0.74)
        return false
      case 'impact':
        clip('lock', 0.41, p, 0.49)
        return false
      case 'knock':
        for (const t of [0, 0.18, 0.67]) clip('lock', 0.52, p, 0.72 + Math.random() * 0.12, t)
        return true
      case 'conductor':
        clip('rail', 0.42, p, 0.88)
        return false
      case 'fire':
      case 'wraith':
      case 'tempest':
      case 'phantom':
      case 'volt':
      case 'rime':
      case 'siphon':
        return clip(key, key === 'wraith' ? 0.46 : 0.56, null, 0.95 + Math.random() * 0.1)
      default:
        return false
    }
  }
  function update(s, dir, eye) {
    const t = s.time,
      listener = ctx.listener
    if (s !== session) {
      nextBeat = 0
      nextRail = 1.4
      nextMoan = 3.6
      nextCreak = 6
      session = s
      hushUntil = 0
      walking = foot = beat = 0
      x = s.p.x
      z = s.p.z
    }
    // HRTF follows world positions (including moving enemies) as the view turns.
    const flat = Math.hypot(dir.x, dir.z) || 1
    const ux = (-dir.y * dir.x) / flat,
      uz = (-dir.y * dir.z) / flat
    if (listener.positionX) {
      listener.positionX.value = eye.x
      listener.positionZ.value = eye.z
      listener.positionY.value = eye.y
      listener.forwardX.value = dir.x
      listener.forwardY.value = dir.y
      listener.forwardZ.value = dir.z
      listener.upX.value = ux
      listener.upY.value = flat
      listener.upZ.value = uz
    } else {
      listener.setPosition(eye.x, eye.y, eye.z)
      listener.setOrientation(dir.x, dir.y, dir.z, ux, flat, uz)
    }
    for (const { point, node } of tracked) {
      node.positionX.value = point.x
      node.positionZ.value = point.z
      if (point.breed || point.kind === 6) node.positionY.value = point.y ?? 1.3
    }
    const dist = Math.hypot(s.p.x - x, s.p.z - z)
    x = s.p.x
    z = s.p.z
    if (dist < 1.5) walking += dist
    if (walking > 0.99) {
      walking = 0
      if (s.p.x < -7.2 && s.p.z < -10 && s.valves.length < 3)
        clip('rush', 0.078, null, 1.71 * vary(), 0.049, foot % 2 ? 0.22 : -0.22)
      clip('step', 0.115, null, 1.25 * vary(), 0, foot++ % 2 ? 0.24 : -0.24)
    }
    if (t < nextBeat) return
    const hall = ['Platform 04', 'Ticket Hall', 'Grand Cinema', 'Chapel', 'Postmortem'].includes(room(s.p))
    wet.gain.setTargetAtTime(
      s.p.x < -7.2 && s.p.z < -10 ? 0.39 : s.dark ? 0.49 : hall ? 0.31 : 0.16,
      ctx.currentTime,
      0.25,
    )
    let closest,
      range = Infinity
    for (const m of s.mobs) {
      const d = Math.hypot(m.x - x, m.z - z)
      if (d < range) {
        range = d
        closest = m
      }
    }
    const danger = Math.max(0, 1 - range / 7),
      urgent = s.hp < 40 || s.dark
    if (ctx.currentTime < hushUntil) return
    if (s.visitor) {
      const danger = Math.max(0, 1 - Math.hypot(s.visitor.x - x, s.visitor.z - z) / 4)
      ambience.gain.setTargetAtTime(0.065, ctx.currentTime, 0.055)
      nextBeat = t + 0.77 - 0.42 * danger
      clip('heart', 0.108 + 0.105 * danger, null, 1 + 0.22 * danger)
      return
    }
    ambience.gain.setTargetAtTime(s.dark ? 0.16 : s.roll ? 0.42 : 0.87, ctx.currentTime, 0.18)
    nextBeat = t + 0.83 - 0.29 * danger - (urgent ? 0.13 : 0)
    if (bank && t >= nextRail && !s.roll && !s.dark) {
      clip('rail', hall ? 0.21 : 0.12, null, vary(), 0, Math.random() - 0.5)
      nextRail = t + 14 + Math.random() * 16
    }
    if (t > nextCreak && !s.roll && !s.dark) {
      const sign = Math.random() < 0.5 ? -1 : 1
      const behind = { x: x - dir.x * 1.9 - dir.z * sign * 1.8, z: z - dir.z * 1.9 + dir.x * sign * 1.8 }
      clip(hall ? 'scrape' : 'hinge', 0.16, behind, hall ? vary() : 0.54)
      if (s.jumps) clip('murmur', 0.19, behind, vary(), 0.68)
      nextCreak = t + 8 + Math.random() * 8
    }
    if (s.effects.freeze || s.rest) return
    if (closest && range < 8 && t >= nextMoan) {
      clip(range < 3 ? 'snarl' : 'groan', 0.39, closest, closest.heavy ? 0.72 : vary())
      nextMoan = t + 2.7 + Math.random() * 2.1
    }
    if (danger > 0.39 || urgent) {
      const level = 0.065 + danger * 0.119 + (urgent ? 0.085 : 0)
      clip('heart', level)
      clip('heart', level * 0.68, null, 1.15, 0.142)
      if (beat % 5 === 0) clip('breath', level * 0.7, null, 0.91 + danger * 0.3)
    }
    beat++
  }
  mix = {
    bus,
    ambience,
    play,
    update,
    ready,
    state: () => ({ loaded: !!bank, voices: tracked.size, counts }),
  }
  return mix
}
