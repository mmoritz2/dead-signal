// Small local-space pose offsets, decoupled from pathing and hit detection.
const { abs, atan2, min, max, sin, cos, exp, PI } = Math
const limit = (x, lo, hi) => max(lo, min(x, hi))
function ramp(x, a, b) {
  const v = limit((x - a) / (b - a), 0, 1)
  return v * v * (3 - 2 * v)
}
export function contact(m, o, d, range, critical) {
  if (m.hunt) return
  // Project the contact onto this actor's shoulder axis, not the camera.
  const c = cos(m.angle),
    s = sin(m.angle)
  const side = limit(
    ((o.x + d.x * range - m.x) * c - (o.z + d.z * range - m.z) * s) / (0.25 * m.scale),
    -1,
    1,
  )
  const height = (o.y + d.y * range) / m.scale
  const direction = limit(-(d.x * s + d.z * c), -1, 1)
  const twist = limit(0.74 * side + 0.59 * (d.x * c - d.z * s), -1, 1)
  const impulse = (m.heavy ? 0.58 : 1) * (critical ? 1.16 : 0.94)
  m.reaction = {
    age: 0,
    twist,
    side,
    direction,
    impulse,
    low: 1 - ramp(height, 0.57, 1.05),
    high: critical ? 1 : 0,
  }
  advanceImpact(m, 0)
}
export function advanceImpact(m, dt) {
  const r = m.reaction
  if (!r) return
  r.age += dt
  if (r.age >= 0.76) {
    m.reaction = null
    return
  }
  // Contact, rebound, then a slower return to neutral. The head trails a
  // shoulder hit but leads the response on a direct blow.
  const t = r.age
  const wave = (delay, peak, end) => {
    const u = t - delay
    return (
      r.impulse *
      (ramp(u, 0, peak) * (1 - ramp(u, peak, end)) -
        0.24 * ramp(u, end * 0.54, end) * (1 - ramp(u, end, end + 0.21)))
    )
  }
  r.chest = wave(r.high ? 0.054 : 0.003, 0.089, 0.31) * (1 - 0.45 * r.low)
  r.neck = wave(r.high ? 0 : 0.064, 0.078, 0.289) * (1 + 0.33 * r.high)
  r.sink = wave(0.047, 0.16, 0.44) * (0.35 + 0.74 * r.low)
  r.arm = wave(0.086, 0.124, 0.423)
}

// Look through the turn before the shoulders settle. The pelvis initially
// resists a change in heading while the planted shoe carries the weight.
export function steer(m, dt, delta) {
  const b = (m.pivot ??= { look: 0, waist: 0, shoulder: 0, plant: 0 })
  const follow = (x, v, k) => x + (v - x) * (1 - exp(-dt * k))
  const anticipation = limit(delta, -1.13, 1.13)
  const yaw = limit(m.turn || 0, -1.4, 1.4)
  b.look = follow(b.look, anticipation, 21)
  b.shoulder = follow(b.shoulder, b.look, 11)
  b.waist = follow(b.waist, yaw, 7)
  b.plant = follow(b.plant, ramp(abs(yaw), 0.37, 1.4), 13)
  return 1 - 0.47 * b.plant
}

// A distress call and a fallen passenger use the same clear corridor. The
// lamp and the viewer can point in different directions in a headset.
export function distress(s, m, dt, clear, beamVisible, cycle) {
  const t = m.age,
    rescue = m.kind === 10
  const close = () => {
    s.fright = null
    s.frightIn = 4.2 + s.random() * 3.1
  }
  const dx = m.x - s.p.x,
    dz = m.z - s.p.z
  const range = Math.hypot(dx, dz)
  if (
    range < 1.09 ||
    range > 5.7 ||
    !clear(s, s.p, m, 0.19) ||
    s.mobs.some((n) => Math.hypot(n.x - s.p.x, n.z - s.p.z) < 1.75)
  )
    return close()
  const targetY = rescue ? 1.61 : 0.39
  const aimed = (x, y, z, d) => (x * d.x + y * (d.y || 0) + z * d.z) / Math.max(0.01, Math.hypot(x, y, z))
  const seen = aimed(dx, targetY - (s.view.height ?? 1.6), dz, s.view) > 0.951
  let lit = false
  if (s.beam?.mode && s.beam.mode !== 'off') {
    const { source: o, direction: d } = s.beam
    lit =
      aimed(m.x - o.x, targetY - o.y, m.z - o.z, d) > 0.973 &&
      beamVisible(s, o, { x: m.x, y: targetY, z: m.z })
  }
  if (m.phase === 'listen') {
    m.focus = limit(m.focus + dt * (lit ? 1.85 : seen ? 1 : -0.69), 0, 0.65)
    const near = range < 2.41
    if ((t > 0.32 && (m.focus > 0.29 || near)) || t > 1.33) {
      m.phase = 'twitch'
      m.cue = t
      m.trigger = lit ? 'lamp' : seen ? 'gaze' : near ? 'approach' : 'timeout'
      s.emit(rescue ? 'squelch' : 'knuckle', m)
    }
  }
  const since = m.cue == null ? -1 : t - m.cue
  const chase = since - (rescue ? 0.565 : 0.436)
  const p = ramp(chase, 0, rescue ? 0.49 : 0.408)
  const attack = ramp(chase, -0.08, 0.178)
  const travel = 1.792 * p
  const step = m.side * (rescue ? 0.185 : -0.14) * sin(PI * p)
  const old = { x: m.x, z: m.z }
  m.x = m.fromX - m.fx * travel - m.fz * step
  m.z = m.fromZ - m.fz * travel + m.fx * step
  const gap = Math.hypot(m.x - s.p.x, m.z - s.p.z)
  if (gap < 1.09 || !clear(s, s.p, m, 0.19) || !clear(s, old, m, 0.16)) return close()
  m.angle = atan2(s.p.x - m.x, s.p.z - m.z)
  m.reveal = ramp(since, 0, 0.166)
  m.unfold = attack
  m.pivotUp = ramp(since, 0.166, 0.568)
  m.charge = chase
  m.stride = (travel * 2 * PI) / cycle
  m.moving = sin(PI * p)
  m.pace = 3.47 * m.moving
  m.lift = (rescue ? 0.062 : 0.257) * m.moving
  m.fade = ramp(chase, 0.652, 0.941)
  m.attack = limit(1.65 - chase - 0.119, 0, 1.65)
  if (chase >= 0 && m.phase === 'twitch') {
    m.phase = 'rush'
    s.emit(rescue ? 'breach' : 'spring', m)
  }
  if (chase > 0.315 && !m.burst) {
    m.burst = true
    s.emit('jolt', m)
  }
  if (m.fade > 0) m.phase = 'recoiling'
  if (m.fade >= 1) close()
}
