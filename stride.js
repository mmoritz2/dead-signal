// Solve the ankle in the character's local frame. Each step has a short
// double-support period, an anchored sole, toe-off, swing and heel strike.
const { sin, cos, PI, min, max, hypot, atan2, acos } = Math
const clamp = (x, a, b) => max(a, min(x, b))
const ease = (x) => {
  const t = clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}
export function stepLength(m) {
  const cadence = [1, 0.949, 1.038, 0.912][(m.id ?? 0) % 4]
  return (m.fast ? 1.52 : m.heavy ? 1.14 : 1.23) * m.scale * cadence
}

// Integrate secondary motion in simulation time, including the double
// support when one heel strikes and the previous foot is leaving the floor.
// Normalized local acceleration drives the chest, then the head follows it.
export function transferWeight(m, dt, previousAngle, previousSpeed, heel) {
  const b = (m.balance ??= { drop: 0, velocity: 0, tilt: 0, bank: 0, twist: 0, head: 0, arm: 0 })
  if (dt <= 0) return
  const side = m.id % 2 ? 1 : -1
  // A bad foot occasionally collapses on contact. Time the recovery in
  // seconds so that slowing down for the weight shift can't stall the pose.
  const period = 6 + 2 * ((m.id ?? 0) % 3)
  const half = Math.floor(m.stride / PI)
  const badHeel = (half + 2 * Math.floor((m.id ?? 0) / 3)) % period === (side === 1 ? 1 : 2)
  const duration = m.fast ? 0.42 : m.heavy ? 0.81 : 0.69
  if (heel && badHeel && m.pace > 0.52 && !m.attack && !m.stun && !m.boss) b.misstep = duration
  b.misstep = max(0, (b.misstep || 0) - dt)
  const phase = 1 - b.misstep / duration
  const pulse = (a, peak, end) => ease((phase - a) / (peak - a)) * (1 - ease((phase - peak) / (end - peak)))
  const amount = (m.fast ? 0.51 : m.heavy ? 0.74 : 1) * clamp((m.pace || 0) / 0.61, 0, 1)
  b.knee = amount * pulse(0, 0.24, 0.67)
  b.chest = amount * (pulse(0.05, 0.35, 0.76) - 0.26 * pulse(0.64, 0.83, 1))
  b.neck = amount * (pulse(0.16, 0.43, 0.84) - 0.19 * pulse(0.75, 0.9, 1))
  b.brace = amount * pulse(0.11, 0.48, 1)
  b.catchUp = amount * pulse(0.38, 0.64, 0.93)
  if (heel) {
    const foot = cos(m.stride) > 0 ? -1 : 1
    b.velocity -= min(m.pace, 2.8) * (0.17 + (foot === side ? 0.078 : 0)) * (m.heavy ? 1.48 : 1)
  }
  // Analytic damped spring. Do not depend on headset refresh rate.
  const w = m.heavy ? 17 : 22
  const v = b.velocity + 7 * b.drop
  const damping = Math.exp(-7 * dt)
  const rebound = (b.drop * cos(w * dt) + (v * sin(w * dt)) / w) * damping
  b.velocity = (v * cos(w * dt) - w * b.drop * sin(w * dt)) * damping - 7 * rebound
  b.drop = clamp(rebound, -0.039, 0.027)
  const change = m.angle - previousAngle
  const turn = clamp(atan2(sin(change), cos(change)) / dt, -4, 4)
  const accel = clamp((m.pace - previousSpeed) / dt, -9, 9)
  const damp = (x, target, k) => x + (target - x) * (1 - Math.exp(-k * dt))
  b.tilt = damp(b.tilt, accel * 0.016, 7)
  b.bank = damp(b.bank, turn * min(m.pace, 2) * 0.039, 8)
  b.twist = damp(b.twist, turn * 0.076, 10)
  b.head = damp(b.head, b.tilt + b.drop * 4, 12)
  b.arm = damp(b.arm, b.tilt * 1.8 + b.twist * 0.47 + b.drop * 3, 6)
}

// Both legs must reach the ground at double support. Limit the pelvis
// from each ankle before solving either leg, avoiding a locked-knee pop.
export function supportHeight(m, walk, run) {
  const phase = m.stride / PI
  const contact = phase - Math.floor(phase)
  const weight = 0.5 + 0.5 * cos(contact * 2 * PI)
  const reach = (stepLength(m) / m.scale) * (0.28 - 0.0475 * run)
  const floor = 0.101 + Math.sqrt(0.799 ** 2 - reach * reach - 0.049 ** 2)
  return 0.882 - (0.882 - floor) * weight * walk
}

export function plantFoot(leg, m, walk, run, drag, hips, fall, fold) {
  const side = leg.a
  const phase = (m.stride / (2 * PI) + (side > 0 ? 0.5 : 0)) % 1
  const support = 0.56 - 0.095 * run
  const cycle = stepLength(m) / m.scale
  const reach = cycle * support * 0.5
  const swing = clamp((phase - support) / (1 - support), 0, 1)
  const arc = sin(PI * (swing + (0.071 * run - 0.097 * drag) * sin(PI * swing)))
  const contact = phase < support
  const stride = contact
    ? reach - phase * cycle
    : reach * (2 * ease(swing) - 1) - 0.062 * sin(2 * PI * swing) * arc * (1 - 0.49 * drag)
  let x = side * (0.124 + (0.029 + 0.035 * drag) * arc + 0.021 * drag)
  let z = stride * walk + side * 0.117 * (1 - walk)
  const c = cos(m.angle),
    s = sin(m.angle)
  let yaw = side * 0.087
  // Preserve the world position while the pelvis rotates towards the next
  // path segment. Let go if pushed past the leg's reach or if teleported.
  const pass = Math.floor(m.stride / (2 * PI) + (side > 0 ? 0.5 : 0))
  if (contact && walk > 0.25 && !fall) {
    if (leg.plant !== pass) {
      leg.plant = pass
      leg.x = m.x + (x * c + z * s) * m.scale
      leg.z = m.z + (z * c - x * s) * m.scale
      leg.angle = m.angle + yaw
    }
    const dx = (leg.x - m.x) / m.scale,
      dz = (leg.z - m.z) / m.scale
    const anchorX = dx * c - dz * s,
      anchorZ = dx * s + dz * c
    const drift = hypot(anchorX - x, anchorZ - z)
    const grip =
      (1 - ease((drift - 0.11) / 0.24)) * ease((support - phase) / 0.065) * ease((walk - 0.25) / 0.45)
    x += clamp(anchorX - x, -0.123, 0.123) * grip
    z += clamp(anchorZ - z, -0.13, 0.13) * grip
    const d = leg.angle - m.angle - yaw
    yaw += clamp(atan2(sin(d), cos(d)), -0.52, 0.52) * grip
  } else leg.plant = null
  const toe = ease((phase - support + 0.122) / 0.122) * (1 - ease(swing / 0.59))
  const roll =
    (0.39 * toe - (phase < 0.11 ? 1 - ease(phase / 0.11) : ease((swing - 0.72) / 0.28)) * 0.145) *
    (1 - 0.65 * drag) *
    walk
  const catchStep = side === (m.id % 2 ? 1 : -1) ? 0 : (m.balance?.catchUp ?? 0)
  const lift =
    arc * (0.094 + 0.102 * run - 0.087 * drag + 0.087 * catchStep) * walk + max(0.147 * roll, -0.061 * roll)
  const down = hips.y - 0.101 - lift
  const lateral = x - side * 0.092 - hips.x
  const forward = z - hips.z
  const span = hypot(down, lateral)
  const len = clamp(hypot(span, forward), 0.225, 0.8089)
  const bend = acos(clamp((len * len + 0.435 ** 2 - 0.374 ** 2) / (0.87 * len), -1, 1))
  const knee = acos(clamp((len * len - 0.435 ** 2 - 0.374 ** 2) / (0.87 * 0.374), -1, 1))
  leg.roll = roll * (1 - fall)
  leg.yaw = yaw
  leg.tilt = atan2(lateral, down) * (1 - fall) + side * 0.29 * fall
  leg.thighPitch = (-atan2(forward, span) - bend) * (1 - fall) - 0.25 * fall
  leg.knee = knee * (1 - fall) + 0.34 * fall + 0.56 * fold
  leg.lift = lift
  leg.soleX = x
  leg.soleZ = z
}
