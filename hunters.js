// A lane records a real wall face (and inward sign) or ceiling underside,
// along with a walkable strip below it. Each room has two approaches.
const lanes = {
  Decon: [
    [-15.64, 3.19, -12.98, -10.88, 1],
    [-10.31, 4.76, -15.74, -11.24],
  ],
  'Pump Hall': [
    [-15.96, 3.22, -12.94, -10.94, -1],
    [-19.23, 4.76, -16.96, -11.21],
  ],
  Intake: [
    [-28.86, 3.13, -16.36, -12.46, 1],
    [-24.96, 4.76, -15.92, -11.27],
  ],
  Darkroom: [
    [-12.82, 3.18, 26.62, 30.98, 1],
    [-9.04, 4.76, 22.99, 30.55],
  ],
  Cloakroom: [
    [-13.19, 3.3, 26.49, 31.28, -1],
    [-18.96, 4.76, 22.6, 31.32],
  ],
  'Platform Zero': [
    [-26.04, 3.15, 22.38, 31.37, 1],
    [-23.67, 4.76, 22.39, 31.46],
  ],
  'Medical Records': [
    [-7, 3.11, 22.34, 25.76, 1],
    [0.99, 4.83, 22.4, 31.6],
  ],
  'Theatre 9': [
    [2.17, 3.16, 22.4, 27.21, 1],
    [4.1, 4.81, 22.4, 31.5],
  ],
  Hydrotherapy: [
    [20, 3.24, 22.38, 31.7, -1],
    [15.85, 4.81, 22.4, 31.5],
  ],
  Laundry: [
    [-17.2, 3.12, -8.69, -3.44, -1],
    [-23.76, 4.76, -7.51, -1.27],
  ],
  Isolation: [
    [-17.2, 3.2, 1.35, 8.64, -1],
    [-23.26, 4.76, 1.32, 8.61],
  ],
  Dispatch: [
    [-17.2, 3.35, 13.53, 19.59, -1],
    [-21.79, 4.76, 11.36, 19.5],
  ],
  'Platform 04': [
    [-6.74, 3.34, -3.56, 4.06, 1],
    [1.98, 5.15, -6.7, 1.56],
  ],
  'North Relay': [
    [-6.97, 3.52, -16.7, -11.42, 1],
    [0, 6.66, -16.8, -11.35],
  ],
  Postmortem: [
    [-7.44, 3.21, -3.67, -1.12, -1],
    [-13.92, 4.93, -8.53, -1.41],
  ],
  Chapel: [
    [-7.44, 3.35, 1.31, 8.73, -1],
    [-12, 4.67, 1.31, 8.7],
  ],
  'Lost Property': [
    [-7.44, 3.16, 11.19, 15.67, -1],
    [-11.95, 4.97, 11.54, 18.78],
  ],
  'Ticket Hall': [
    [-7, 3.28, 11.24, 15.47, 1],
    [0.04, 4.93, 11.3, 19],
  ],
  'Boiler Room': [
    [10.8, 3.54, 11.19, 15.49, -1],
    [3.27, 4.96, 11.18, 19.21],
  ],
  'Cold Storage': [
    [19.96, 3.31, 11.29, 18.83, -1],
    [12.88, 4.9, 11.46, 19.14],
  ],
  'Grand Cinema': [
    [7.48, 3.69, 6.22, 8.94, 1],
    [9.45, 4.86, 1.38, 8.6],
  ],
  'Ward 6': [
    [19.93, 3.45, -8.68, -1.32, -1],
    [14.1, 4.83, -8.64, -1.28],
  ],
  Projection: [
    [19.93, 3.66, -16.94, -11.2, -1],
    [13.42, 4.83, -16.82, -11.32],
  ],
}
const { sin, cos, abs, min, max, hypot, PI } = Math
const sat = (v) => min(1, max(0, v))
const ease = (v) => sat(v) ** 2 * (3 - 2 * sat(v))
const mix = (a, b, t) => a + (b - a) * t
const gap = (a, b) => hypot(a.x - b.x, a.z - b.z)

export function attachHunter(s, m, room, ceiling) {
  const [x, y, north, south, inward] = lanes[room][Number(ceiling)]
  const sign = s.p.z > (north + south) / 2 ? 1 : -1
  const side = inward || 0
  const begin = sign > 0 ? north : south
  m.x = x + side * 0.49
  m.z = begin
  m.y = ceiling ? y - 0.48 : y + 0.26
  m.angle = sign > 0 ? 0 : PI
  m.breed = ceiling ? 'Skitter' : 'Latch'
  m.scale = ceiling ? 0.94 : 1
  m.speed = ceiling ? 1.78 : 1.42
  m.fast = true
  m.hunt = {
    phase: 'crawl',
    clock: 0,
    side,
    sign,
    base: y,
    begin,
    end: sign > 0 ? south : north,
    roll: ceiling ? PI : (-sign * side * PI) / 2,
    exposure: 0,
    prone: 1,
    coil: 0,
    reach: 0,
    step: 0,
  }
  s.emit(ceiling ? 'rafters' : 'skitter', m)
}

// Both the rig and the collision spheres share the pelvis, roll and heading.
// This still works when the player's view ray is pointing straight up.
export function hunterCenters(m) {
  const h = m.hunt
  const point = (up, front, r) => {
    const x = -sin(h.roll) * up
    return {
      x: m.x + (x * cos(m.angle) + front * sin(m.angle)) * m.scale,
      y: m.y + cos(h.roll) * up * m.scale,
      z: m.z + (front * cos(m.angle) - x * sin(m.angle)) * m.scale,
      r: r * m.scale,
    }
  }
  const tilt = 0.22 + 1.2 * h.prone
  return [
    point(0.695 * cos(tilt) - 0.11 * sin(tilt), 0.695 * sin(tilt) + 0.11 * cos(tilt), 0.23),
    point(0.39 * cos(tilt), 0.39 * sin(tilt), 0.294),
    point(0, 0, 0.286),
    point(-0.11, -0.33 * h.prone, 0.235),
  ]
}
export function traceHunter(m, o, d, maxRange) {
  let result
  for (const [i, p] of hunterCenters(m).entries()) {
    const x = p.x - o.x,
      y = p.y - o.y,
      z = p.z - o.z
    const t = x * d.x + y * d.y + z * d.z
    const delta = p.r * p.r - (x * x + y * y + z * z - t * t)
    if (t <= 0 || delta < 0) continue
    const length = max(0.03, t - Math.sqrt(delta))
    if (length < maxRange) {
      result = { length, critical: i === 0 }
      maxRange = length
    }
  }
  return result
}

// Lock the target before takeoff. Check the swept arc against furniture,
// doorways and the room perimeter. If a route is blocked, drop short.
function landing(s, m, h, clear) {
  const dx = s.p.x - m.x,
    dz = s.p.z - m.z,
    n = hypot(dx, dz) || 1
  const range = min(h.side ? 6.6 : 5.4, max(0, n - 0.82))
  for (let r = range; r > 0; r -= 0.34) {
    const p = { x: m.x + (dx * r) / n, z: m.z + (dz * r) / n }
    if (!clear(s, p, p, 0.34)) continue
    let prev = m,
      open = true
    for (let j = 1; j <= 16; j++) {
      const t = j / 16
      const q = { x: mix(m.x, p.x, t), z: mix(m.z, p.z, t) }
      // Use the lower end of each vertical slice to conservatively
      // allow the leap above a crate but never through a closed gate.
      const foot = mix(m.y - 0.95, 0, t * t)
      if (!clear(s, prev, q, 0.3, foot)) {
        open = false
        break
      }
      prev = q
    }
    if (open) return p
  }
  return { x: m.x, z: m.z }
}
function release(m, h, p, dazzled) {
  h.phase = 'leap'
  h.clock = 0
  h.lostGrip = dazzled
  h.from = { x: m.x, y: m.y, z: m.z, angle: m.angle, roll: h.roll }
  h.to = p
  const turn = Math.atan2(p.x - m.x, p.z - m.z) - m.angle
  h.turn = gap(m, p) > 0.01 ? Math.atan2(sin(turn), cos(turn)) : 0
  h.duration = Math.sqrt((2 * (m.y - 0.46)) / 10.8) + (h.side && !dazzled ? 0.13 : 0)
}

function leap(m, h, dt) {
  h.clock += dt
  h.exposure = max(0, h.exposure - 3 * dt)
  const t = sat(h.clock / h.duration)
  const a = h.from
  m.x = mix(a.x, h.to.x, t)
  m.z = mix(a.z, h.to.z, t)
  const lift = h.side && !h.lostGrip ? 0.7 : 0
  m.y = mix(a.y, 0.46, t * t) + lift * t * (1 - t)
  m.angle = a.angle + h.turn * ease(t * 2.4)
  h.roll = a.roll * (1 - ease((t - 0.06) * 1.56))
  h.coil = 1 - ease(t * 4)
  h.prone = 1 - 0.58 * ease(t * 1.17)
  h.reach = Math.sin(t * PI)
  return t === 1
}

export function fallHunter(m, dt) {
  const h = m.hunt
  if (!h) return
  if (h.phase === 'recover') {
    delete m.hunt
    delete m.y
    return
  }
  if (h.phase !== 'leap') release(m, h, { x: m.x, z: m.z }, true)
  if (leap(m, h, dt)) {
    delete m.hunt
    delete m.y
  }
}

export function tickHunter(s, m, dt, clear, hurt, visible) {
  const h = m.hunt
  if (h.phase === 'leap') {
    if (leap(m, h, dt)) {
      h.phase = 'recover'
      h.clock = 0
      s.emit('landing', m)
      if (!h.lostGrip && !m.stun && gap(m, s.p) < 1.29 && clear(s, m, s.p, 0)) hurt(s, h.side ? 16 : 20, m)
      s.route = 0
    }
    return
  }
  h.clock += dt
  if (h.phase === 'recover') {
    const t = ease(h.clock / 0.48)
    m.y = 0.46 + 0.415 * t - 0.095 * sin(PI * sat(h.clock / 0.19))
    h.prone = 0.42 * (1 - t)
    if (t === 1) {
      delete m.hunt
      delete m.y
      m.next = null
      m.moving = m.pace = 0
      s.route = 0
    }
    return
  }
  const beam = s.beam
  let focus = false
  if (beam && beam.mode !== 'off') {
    const a = beam.source,
      d = beam.direction
    const x = m.x - a.x,
      y = m.y - a.y,
      z = m.z - a.z,
      n = hypot(x, y, z)
    focus = n < 13 && d.x * x + d.y * y + d.z * z > 0.964 * n && visible(s, a, m)
  }
  h.exposure = sat(h.exposure + dt * (focus ? 1.78 : -2.25))
  if (m.stun || h.exposure >= 1) {
    m.stun = max(m.stun, 1.94)
    release(m, h, { x: m.x, z: m.z }, true)
    s.emit('slip', m)
    return
  }
  if (h.phase === 'crawl') {
    const rate = (h.side ? 1.74 : 2.35) * (1 + 0.16 * sin(m.stride * 2)) * (focus ? 0.55 : 1)
    const step = min(abs(h.end - m.z), dt * rate)
    m.z += step * h.sign
    m.stride += step * 5.7
    m.pace = rate
    h.step += step
    const t = (m.z - h.begin) / (h.end - h.begin)
    m.y = h.side
      ? h.base + 0.26 - 0.49 * t + 0.066 * sin(m.stride)
      : h.base - 0.48 + 0.036 * cos(2 * m.stride)
    if (h.step > 0.65) {
      h.step -= 0.65
      s.emit('skitter', m)
    }
    if (t >= 0.999 || (t > 0.32 && gap(m, s.p) < (h.side ? 5.45 : 3.9))) {
      h.phase = 'coil'
      h.clock = 0
      s.emit('spring', m)
    }
  } else {
    h.coil = ease(h.clock / 0.63)
    if (h.clock > (h.side ? 0.92 : 1.04)) {
      release(m, h, landing(s, m, h, clear), false)
      s.emit('dive', m)
    }
  }
}
