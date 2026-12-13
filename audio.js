import { prefs } from './menu.js'
let ctx, out, noise, wind
export function audio(on = true) {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = 0
    out.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    wind = ctx.createGain()
    wind.connect(out)
    const hum = ctx.createBufferSource()
    hum.buffer = noise
    hum.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 370
    hum.connect(filter).connect(wind)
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
  out.gain.setTargetAtTime(on && prefs.sound ? 0.63 : 0, ctx.currentTime, 0.035)
}
function voice(freq, end, duration, level, pan = 0, delay = 0, type = 'sine') {
  const start = ctx.currentTime + delay,
    g = ctx.createGain(),
    p = ctx.createStereoPanner()
  p.pan.value = Math.max(-1, Math.min(1, pan))
  g.connect(p).connect(out)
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
export function sound(key, pan = 0) {
  if (!ctx || !prefs.sound) return
  const hiss = (f, e, t, v) => voice(f, e, t, v, pan, 0, 'noise')
  switch (key) {
    case 'dread':
      hiss(1100, 65, 2.4, 0.5)
      for (const hz of [68, 73, 138]) voice(hz * 1.5, hz * 0.49, 2.65, 0.125, pan, 0.01, 'triangle')
      for (let i = 0; i < 3; i++) voice(1480 - i * 100, 212, 1.5, 0.17, -pan, 0.4 + i * 0.32, 'noise')
      break
    case 'draw':
      for (let i = 0; i < 8; i++) voice(260 + i * 37, 300 + i * 38, 0.26, 0.12, 0, i * 0.17, 'triangle')
      break
    case 'reward':
      for (const f of [330, 494, 660]) voice(f, f, 0.81, 0.15)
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
      voice(860, 67, 0.34, 0.16, pan, 0, 'triangle')
      voice(160, 550, 0.29, 0.12)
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
    case 'reload':
      voice(160, 970, 1.3, 0.13)
      voice(930, 930, 0.22, 0.14, 0, 1.22)
      break
    case 'hurt':
      hiss(540, 65, 0.75, 0.8)
      voice(85, 35, 0.65, 0.55, pan)
      break
    case 'snarl':
    case 'groan': {
      const angry = key === 'snarl',
        f = angry ? 164 : 83 + Math.random() * 32
      hiss(angry ? 1200 : 490, 120, 1.42, angry ? 0.53 : 0.3)
      for (const n of [1, 1.04, 1.51])
        voice(f * n, f * 0.45, 1.36, angry ? 0.096 : 0.049, pan, 0.04, 'triangle')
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
