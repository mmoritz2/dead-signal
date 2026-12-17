import { prefs } from './menu.js'
import { createMix } from './soundscape.js'
let ctx, out, noise, wind, mix
export function audio(on = true) {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = 0
    out.connect(ctx.destination)
    mix = createMix(ctx, out)
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    wind = ctx.createGain()
    wind.gain.value = 0.48
    const hum = ctx.createBufferSource()
    hum.buffer = noise
    hum.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 370
    hum.connect(filter).connect(wind)
    wind.connect(mix.ambience)
    hum.start()
    for (const f of [43, 44.3, 65]) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain()
      osc.frequency.value = f
      gain.gain.value = 0.04
      osc.connect(gain).connect(wind)
      osc.start()
    }
  }
  if (on) ctx.resume()
  out.gain.setTargetAtTime(on && prefs.sound ? (0.74 * prefs.volume) / 100 : 0, ctx.currentTime, 0.035)
}
function voice(freq, end, duration, level, pan = 0, delay = 0, type = 'sine') {
  const start = ctx.currentTime + delay,
    g = ctx.createGain(),
    p = ctx.createStereoPanner()
  p.pan.value = Math.max(-1, Math.min(1, pan))
  g.connect(p).connect(mix.bus)
  g.gain.setValueAtTime(0.0001, start)
  g.gain.linearRampToValueAtTime(level, start + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  const src = type === 'noise' ? ctx.createBufferSource() : ctx.createOscillator()
  let mod
  if (type === 'noise') {
    src.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 1
    src.connect(filter).connect(g)
    mod = filter.frequency
  } else {
    src.type = type
    src.connect(g)
    mod = src.frequency
  }
  mod.setValueAtTime(freq, start)
  mod.exponentialRampToValueAtTime(end, start + duration)
  src.start(start)
  src.stop(start + duration)
}
// A rough, irregularly pulsed voice through two moving vocal resonances.
// The peak of the close snarl lands with the jaw animation.
function rasp(angry, pan) {
  const start = ctx.currentTime,
    peak = angry ? 0.45 : 0.27,
    duration = angry ? 1.06 : 1.65
  const throat = ctx.createOscillator(),
    breath = ctx.createBufferSource()
  const position = ctx.createStereoPanner(),
    gain = ctx.createGain()
  const pitch = (angry ? 68 : 41) + Math.random() * 26
  position.pan.value = Math.max(-1, Math.min(1, pan))
  gain.connect(position).connect(mix.bus)
  throat.type = 'sawtooth'
  breath.buffer = noise
  const air = ctx.createGain()
  air.gain.value = 0.52
  breath.connect(air)
  const level = angry ? 0.39 : 0.17
  gain.gain.setValueAtTime(0.0001, start)
  for (let t = 0.027; t < duration; t += 0.027) {
    const arc = t < peak ? 0.26 + (0.74 * t) / peak : Math.pow(1 - (t - peak) / (duration - peak), 2)
    const flutter = 0.63 + 0.19 * Math.sin(t * 89) + Math.random() * 0.18
    gain.gain.linearRampToValueAtTime(level * arc * flutter, start + t)
    throat.frequency.linearRampToValueAtTime(pitch * (0.59 + 0.62 * arc + 0.16 * Math.random()), start + t)
  }
  gain.gain.linearRampToValueAtTime(0, start + duration)
  for (const f of [425, 1190]) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = f === 425 ? 2.9 : 5
    filter.frequency.setValueAtTime(f * 0.62, start)
    filter.frequency.linearRampToValueAtTime(f * (angry ? 1.54 : 1), start + peak)
    filter.frequency.exponentialRampToValueAtTime(f * 0.51, start + duration)
    throat.connect(filter)
    air.connect(filter)
    filter.connect(gain)
  }
  for (const source of [throat, breath]) {
    source.start(start)
    source.stop(start + duration)
  }
}
export function sound(key, pan = 0, point = null) {
  if (!ctx || !prefs.sound) return
  if (mix.play(key, point)) return
  const hiss = (f, e, t, v) => voice(f, e, t, v, pan, 0, 'noise')
  if (key === 'discharge') {
    voice(180, 39, 0.62, 0.29, pan)
    voice(1920, 65, 0.35, 0.096, pan, 0.035, 'sawtooth')
    for (const delay of [0, 0.033, 0.112, 0.145, 0.232, 0.29])
      voice(5420, 345, 0.086, 0.17 * (1 - delay * 2), pan, delay, 'noise')
    return
  }
  if (key === 'rebound') return voice(2480, 745, 0.16, 0.036, pan, 0.037, 'triangle')
  if (key === 'deadeye') return voice(130, 41, 0.41, 0.21, pan, 0.025)
  if (key === 'punch') return voice(1280, 1291, 0.4, 0.041, pan, 0.12)
  // Slightly detuned bowed tones bend away from each other as the lights fail.
  if (key === 'summon') {
    voice(141, 43, 3.2, 0.29, pan)
    for (const k of [-1, 1]) {
      voice(479 + 2 * k, 391 + 74 * k, 2.1, 0.07, 0.61 * k, 0.17, 'triangle')
      voice(1581 + 3 * k, 991 + 98 * k, 1.78, 0.019, 0.49 * k, 0.61)
    }
    return
  }
  if (key === 'wings') {
    for (let i = 0; i < 20; i++) {
      const q = i / 20
      voice(
        1050 + 700 * Math.random(),
        180 + q * 810,
        0.14,
        0.075 * (1 - q * 0.81),
        pan * (1 - q) + Math.sin(i * 4) * q,
        0.041 * i,
        'noise',
      )
    }
    return
  }
  if (key === 'glass') {
    for (const f of [1172, 1930, 2287, 3256, 4985])
      voice(f, f * 0.95, 0.5 + Math.random() * 0.43, 0.027, pan, Math.random() * 0.086)
    return
  }
  if (key === 'behind' || key === 'pursuit' || key === 'rattle') {
    hiss(684, 92, 0.28, 0.19)
    return
  }
  if (['skitter', 'rafters', 'landing'].includes(key)) {
    voice(185, 52, 0.13, 0.07, pan)
    voice(680, 170, 0.081, 0.024, pan, 0.034, 'triangle')
    return
  }
  if (['spring', 'dive', 'slip'].includes(key)) return rasp(true, pan)
  if (['sitUp', 'congregation', 'drawer', 'screech'].includes(key)) {
    voice(178, 34, 1.36, 0.29, pan)
    voice(944, 287, 0.83, 0.057, pan, 0.09, 'triangle')
    return
  }
  if (['jolt', 'foreboding'].includes(key)) {
    rasp(key === 'jolt', pan)
    return
  }
  if (key === 'catch') return sound('grasp', pan)
  if (
    [
      'banshee',
      'jackpot',
      'haven',
      'echo',
      'cinder',
      'midnight',
      'undertow',
      'vesper',
      'briar',
      'domino',
    ].includes(key)
  )
    key = 'fire'
  switch (key) {
    case 'conductor':
      for (const f of [92, 116, 138]) voice(f, f * 0.81, 2.9, 0.22, pan, 0.07, 'triangle')
      hiss(323, 58, 2.3, 0.35)
      break
    case 'whistle':
      for (const i of [0, 0.54, 1.03, 1.38]) voice(658, 872, 0.38, 0.12, 0, i, 'triangle')
      break
    case 'impact':
      voice(175, 28, 1.17, 0.52, pan)
      hiss(1660, 33, 1.5, 0.72)
      break
    case 'rewind':
      voice(280, 1730, 1.4, 0.18)
      hiss(70, 2600, 1.8, 0.26)
      break
    case 'victory':
    case 'film':
    case 'combo':
    case 'pickup':
      for (const [j, f] of [392, 494, 587, 784].entries())
        voice(f, f, 0.42, 0.115, pan, j * 0.082, 'triangle')
      if (key === 'victory') voice(196, 98, 2.45, 0.3)
      break
    case 'veil':
    case 'whisper':
    case 'dread':
      hiss(1100, 65, 2.4, 0.5)
      for (const hz of [68, 73, 138]) voice(hz * 1.5, hz * 0.49, 2.65, 0.125, pan, 0.01, 'triangle')
      for (let i = 0; i < 3; i++) voice(1480 - i * 100, 212, 1.5, 0.17, -pan, 0.4 + i * 0.32, 'noise')
      break
    case 'claim':
    case 'slam':
    case 'banish':
      voice(352, 176, 0.45, 0.19, pan)
      break
    case 'draw':
      for (let i = 0; i < 8; i++) voice(260 + i * 37, 300 + i * 38, 0.26, 0.12, 0, i * 0.17, 'triangle')
      break
    case 'reward':
      for (const f of [330, 494, 660]) voice(f, f, 0.81, 0.15)
      break
    case 'knock':
      for (const t of [0, 0.18, 0.67]) {
        voice(134, 32, 0.43, 0.46, pan, t)
        voice(1740, 130, 0.33, 0.39, pan, t, 'noise')
        voice(446, 401, 0.64, 0.049, pan, t)
      }
      break
    case 'volt':
    case 'rime':
      hiss(4050, 270, 0.23, 0.57)
      voice(key === 'volt' ? 159 : 211, 39, 0.3, 0.42)
      voice(2330, 130, 0.35, 0.18, pan, 0.06, 'noise')
      break
    case 'shatter':
      for (const f of [1100, 1580, 1920, 2510]) voice(f, f * 0.62, 0.47, 0.05, pan, 0.065 * Math.random())
      hiss(4300, 310, 0.51, 0.41)
      break
    case 'siphon':
      voice(94, 32, 0.66, 0.52)
      voice(441, 56, 0.41, 0.22, 0, 0, 'triangle')
      hiss(1360, 96, 0.51, 0.48)
      break
    case 'drain':
      voice(130, 760, 0.54, 0.15, pan, 0.08)
      break
    case 'wraith':
      hiss(2800, 245, 0.17, 0.39)
      voice(270, 54, 0.19, 0.27)
      break
    case 'tempest':
      hiss(1050, 56, 0.87, 0.8)
      voice(129, 34, 0.97, 0.57)
      break
    case 'phantom':
      hiss(2400, 340, 0.15, 0.36)
      voice(162, 51, 0.19, 0.31)
      break
    case 'step':
      hiss(290, 90, 0.21, 0.16)
      voice(81, 47, 0.24, 0.08, pan)
      break
    case 'fire':
      voice(510, 39, 0.28, 0.34)
      hiss(3900, 135, 0.32, 0.53)
      voice(132, 35, 0.52, 0.29)
      break
    case 'pulse':
      voice(260, 24, 1.2, 0.6)
      hiss(170, 3000, 1, 0.67)
      break
    case 'hit':
    case 'kill':
      hiss(900, 110, 0.28, 0.53)
      voice(880, key === 'kill' ? 1400 : 310, 0.1, 0.1, pan)
      break
    case 'grasp':
      hiss(940, 110, 0.12, 0.22)
      voice(166, 73, 0.11, 0.12)
      break
    case 'magazine':
      hiss(1130, 280, 0.2, 0.37)
      voice(212, 101, 0.092, 0.13)
      break
    case 'eject':
      hiss(3420, 190, 0.12, 0.44)
      voice(231, 64, 0.105, 0.16)
      voice(2120, 540, 0.12, 0.21, pan, 0.075, 'noise')
      break
    case 'clatter':
      for (const t of [0, 0.081, 0.13]) voice(3260, 362, 0.1, 0.26 - t, pan, t, 'noise')
      break
    case 'insert':
      hiss(1050, 145, 0.14, 0.48)
      voice(165, 51, 0.16, 0.31)
      voice(3800, 510, 0.084, 0.42, pan, 0.057, 'noise')
      voice(774, 392, 0.065, 0.09, pan, 0.06)
      break
    case 'reload':
      for (const t of [0, 0.11, 0.63, 0.92, 1.1]) voice(2400, 180, 0.19, 0.41, pan, t, 'noise')
      voice(156, 69, 0.18, 0.27, pan, 1.1)
      break
    case 'hurt':
      hiss(540, 65, 0.75, 0.8)
      voice(85, 35, 0.65, 0.55, pan)
      break
    case 'snarl':
    case 'groan': {
      const angry = key === 'snarl'
      rasp(angry, pan)
      hiss(angry ? 1200 : 490, 120, 1.24, angry ? 0.31 : 0.14)
      voice(angry ? 98 : 72, 35, 1.26, angry ? 0.17 : 0.067, pan, 0.04)
      break
    }
    case 'switch':
      hiss(370, 60, 1, 0.47)
      voice(420, 900, 0.45, 0.2)
      break
    case 'round':
    case 'clear':
    case 'escape':
      for (let i = 0; i < 3; i++)
        voice(196, 196 * (key === 'round' ? 0.52 : 1 + i * 0.5), 1.55, 0.21, 0, i * 0.28)
      break
  }
}

// A quiet rail rhythm accelerates as the horde closes in. Use the simulation
// clock so pausing or stepping a test does not build up scheduled sounds.
let run,
  nextBeat = 0,
  beat = 0
export function tension(s, front, eye) {
  if (!ctx || !prefs.sound || s.mode !== 'playing') return
  mix.update(s, front, eye)
  if (s !== run) {
    run = s
    nextBeat = 0
    beat = 0
  }
  if (s.time < nextBeat) return
  let nearest = null,
    range = Infinity
  for (const m of s.mobs) {
    const r = Math.hypot(m.x - s.p.x, m.z - s.p.z)
    if (r < range) {
      range = r
      nearest = m
    }
  }
  const boss = s.mobs.some((m) => m.boss),
    pressure = Math.max(0, 1 - range / 8)
  nextBeat = s.time + (boss ? 0.33 : 0.55) - pressure * 0.103
  if (s.rest || s.effects.freeze || !nearest || s.dark || s.roll || s.visitor || s.train) return
  const pattern = [55, 55, 82.41, 55, 58.27, 55, 73.42, 51.91]
  const f = pattern[beat % 8]
  if (pressure || boss || beat % 2 === 0) {
    voice(f * 1.2, f, 0.45, 0.043 + 0.073 * pressure, 0, 0, 'triangle')
    voice(151, 46, 0.22, 0.041 + 0.09 * pressure)
    if (boss || pressure > 0.38) voice(880, 264, 0.22, 0.055, 0, 0.14, 'noise')
  }
  beat++
}
