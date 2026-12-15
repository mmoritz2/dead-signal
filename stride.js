// Solve the ankle in the character's local frame. Each step has a short
// double-support period, an anchored sole, toe-off, swing and heel strike.
const { sin, cos, PI, min, max, hypot, atan2, acos } = Math
const clamp = (x, a, b) => max(a, min(x, b))
const ease = (x) => {
  const t = clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}
export function stepLength(m) {
  return (m.fast ? 1.52 : m.heavy ? 1.14 : 1.23) * m.scale
}

export function plantFoot(leg, m, walk, run, drag, hips, fall, fold) {
  const side = leg.a
  const phase = (m.stride / (2 * PI) + (side > 0 ? 0.5 : 0)) % 1
  const support = 0.56 - 0.095 * run
  const cycle = stepLength(m) / m.scale
  const reach = cycle * support * 0.5
  const swing = clamp((phase - support) / (1 - support), 0, 1)
  const arc = sin(PI * swing)
  const contact = phase < support
  const stride = contact ? reach - phase * cycle : reach * (2 * ease(swing) - 1)
  let x = side * (0.124 + 0.029 * arc + 0.021 * drag)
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
  const lift = arc * (0.083 + 0.092 * run - 0.076 * drag) * walk + max(0.147 * roll, -0.061 * roll)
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
