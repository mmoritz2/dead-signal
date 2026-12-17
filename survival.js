import {
  floodNames,
  floodIndex,
  floodWalls,
  equipment as pumps,
  valves,
  floodIncidents,
  floodSpawns,
} from './flood-plan.js'
import { contact, advanceImpact, steer, distress } from './response.js'
import { subNames, subIndex, subWalls, subProps, subIncidents, passes, subArrivals } from './platform-plan.js'
import {
  clinicNames,
  clinicIndex,
  entryWalls,
  partitions as clinicWalls,
  equipment,
  incidents,
  files,
} from './clinic-plan.js'
import { wingNames, wingIndex, separators, fixtures, circuits, thresholds, arrivals } from './service-plan.js'
import { stepLength, transferWeight } from './stride.js'
import { attachHunter, traceHunter, fallHunter, tickHunter } from './hunters.js'
// All gameplay distances are in metres. North is -Z.
export const bounds = [-29, 20, -18, 33]
// The south passage connects the platform to the back of the auditorium.
export const southWalls = [
  [-4.25, 10, 5.5, 0.38, 5],
  [8, 10, 13, 0.38, 5],
  [18.75, 10, 2.5, 0.38, 5],
  [2, 10.75, 0.38, 1.5, 5],
  [2, 17.75, 0.38, 6.5, 5],
  [11, 13.25, 0.38, 6.5, 5],
  [11, 20.25, 0.38, 1.5, 5],
]
export const boilers = [
  [5.45, 15.95],
  [8.5, 13.4],
]
export const fuses = [
  { x: -3, z: 19, room: 'Ticket Hall' },
  { x: 18, z: 12.6, room: 'Cold Storage' },
]
export const pillars = [-6, 0, 6].flatMap((z) => [-3.75, 3.75].map((x) => [x, z, 0.86, 0.86, 6]))
export const crates = [
  [-1.95, -3, 2.3, 1.1, 1.22],
  [2, 3, 2, 1.1, 1.22],
  [-3, -14, 2, 1.2, 1.6],
  [3, -14, 2, 1.2, 1.6],
]
// Coils sit on the raised freight cases and the ticket counter. Keep the
// gameplay positions and the electrical effects on the same anchors.
export const coils = [
  ...crates.slice(0, 3).map(([x, z, , , h]) => ({ x, y: h + 0.35, z })),
  { x: -2.55, y: 1.45, z: 15.75 },
]
export const coilRadius = 5.25,
  recharge = 15
export const tickets = {
  deadeye: { name: 'Deadeye', detail: 'Headshot kills explode' },
  rebound: { name: 'Ricochet', detail: 'Shots bounce to a second target' },
  aftershock: { name: 'Aftershock', detail: 'Your pulse strikes twice' },
  medic: { name: 'Field medic', detail: 'Heal 25 HP every 3 kills' },
  payday: { name: 'Payday', detail: 'Double scrap from kills' },
  hot: { name: 'Hot streak', detail: '5s Overdrive every 4 kills' },
}
// East wing opens off the platform. The relay and ward form the two ends of a loop.
export const partitions = [
  [7.2, -16.75, 0.4, 2.5, 6],
  [7.2, -5, 0.4, 15, 6],
  [7.2, 7.75, 0.4, 4.5, 6],
  [10.95, 0, 7.5, 0.42, 5],
  [18.65, 0, 2.7, 0.42, 5],
  [8.6, -10, 2.8, 0.42, 5],
  [16.4, -10, 7.2, 0.42, 5],
]
export const seats = [
  [12, 2.75],
  [12, 7.25],
  [14.5, 2.75],
  [14.5, 7.25],
]
export const beds = [
  [10, -3],
  [10, -7],
  [17.8, -6],
]
export const boxes = { cache: [-2.15, 1.8], vault: [10.6, -14.9] }
// The train's service door opens into the old west wing. Both entrances
// are free, and the route never bypasses the north gate.
export const westWalls = [
  ...floodWalls,
  ...pumps,
  [-7.19, -12.75, 0.43, 10.5, 5],
  [-7.19, 6, 0.43, 21, 5],
  [-7.19, 20.25, 0.43, 1.5, 5],
  ...[0, 10].flatMap((z) => [
    [-15.25, z, 3.5, 0.34, 5],
    [-8.75, z, 3.5, 0.34, 5],
  ]),
]
export const pews = [2.55, 4.94, 7.33].flatMap((z) => [-14.53, -9.47].map((x) => [x, z, 2.34, 0.64, 1]))
export const bells = [
  { x: -15.25, z: -3, room: 'Postmortem' },
  { x: -15.68, z: 6.32, room: 'Chapel' },
  { x: -15.23, z: 14.44, room: 'Lost Property' },
]
export const westProps = [
  [-12, -6, 2.46, 1.08, 0.96],
  [-16.49, -6, 1.02, 5.5, 2.9],
  [-10.22, -9.52, 4.81, 0.96, 2.25],
  ...pews,
  [-16.5, 5, 0.87, 4.64, 1.21],
  [-16.53, 16.81, 0.94, 7.88, 3.5],
  [-9.79, 20.46, 5.2, 1, 3.5],
  [-9.9, 13.47, 2.71, 0.96, 1.46],
  [-13.7, 16.23, 2, 0.9, 1.04],
]
export const walls = [
  ...separators,
  ...fixtures,
  ...westWalls,
  ...westProps,
  ...southWalls,
  ...entryWalls,
  ...clinicWalls,
  ...equipment,
  ...subWalls,
  ...subProps,
  [-23, 21.12, 12, 0.24, 5],
  ...boilers.map(([x, z]) => [x, z, 2.1, 2.1, 4.8]),
  [-3, 15.75, 3.6, 1, 1.1],
  [15, 15.7, 1.7, 3, 2.6],
  [-4.275, 20.72, 5.1, 1.11, 3.5],
  [14.05, 20.68, 5.62, 0.92, 4.1],
  ...pillars,
  ...crates,
  [-4.5, -10, 5, 0.65, 6],
  [4.5, -10, 5, 0.65, 6],
  ...partitions,
  ...seats.map(([x, z]) => [x, z, 0.76, 2.44, 1.12]),
  ...beds.map(([x, z]) => [x, z, 2.1, 1, 1]),
  ...Object.values(boxes).map(([x, z]) => [x, z, 1.7, 0.8, 0.94]),
  [18.95, 5, 2, 8, 0.38],
  [15.7, -14, 1.4, 1, 1.96],
]
export const gate = [0, -10, 4, 0.5, 4]
const wardDoor = [16, 0, 2.65, 0.45, 4],
  shortcut = [7.2, -14, 0.45, 3, 4]
export const stations = {
  gate: [0, -9.4, 'Open gate', 300],
  ward: [16, 0.4, 'Open Ward 6', 250],
  power: [0, -17.4, 'Restore power', 0],
  boost: [-6.5, -3, 'Amplify damage', 450],
  med: [6.5, -3, 'Restore health', 150],
  exit: [-6.5, 6, 'Board train', 0],
  cache: [...boxes.cache, 'Mystery box', 200],
  vault: [...boxes.vault, 'Mystery box', 200],
  wallBuy: [13, 9.6, 'Buy Wraith', 300],
  portal: [19.25, -14, 'Return to platform', 0],
  voltRack: [-6.6, 14, 'Volt • chain lightning', 250],
  rimeRack: [19.6, 17.2, 'Rime • freeze & shatter', 350],
  foundry: [6.5, 20.55, 'Claim Siphon • life drain', 0],
}
// Collect the missing film in the east wing to earn a single rewind.
export const reels = [
  { x: 10.15, z: 5, room: 'Grand Cinema' },
  { x: 13.55, z: -4.75, room: 'Ward 6' },
  { x: 12.9, z: -13.25, room: 'Projection' },
]
export const powers = {
  surge: { name: 'Overdrive', color: 0xffaa26, duration: 12, detail: 'Unlimited ammo' },
  freeze: { name: 'Time stop', color: 0x5aefff, duration: 6, detail: 'Infected frozen' },
  shield: { name: 'Shield', color: 0x59ff96, duration: 10, detail: 'Damage blocked' },
}
export const guns = {
  arc: { name: 'Arc pistol', capacity: 12, delay: 0.205, dmg: 52, bonus: 125, color: 0x59fff5 },
  wraith: { name: 'Wraith', capacity: 32, delay: 0.088, dmg: 46, bonus: 98, color: 0xef5231 },
  tempest: { name: 'Tempest', capacity: 7, delay: 0.55, dmg: 185, bonus: 290, color: 0xf9ad35 },
  phantom: { name: 'Phantom', capacity: 16, delay: 0.24, dmg: 88, bonus: 172, color: 0xb484ff },
  volt: { name: 'Volt', capacity: 14, delay: 0.31, dmg: 75, bonus: 142, color: 0xc4ff41 },
  rime: { name: 'Rime', capacity: 20, delay: 0.17, dmg: 54, bonus: 107, color: 0x72bcff },
  banshee: {
    name: 'Banshee',
    capacity: 8,
    delay: 0.43,
    dmg: 98,
    bonus: 164,
    color: 0x79deca,
    perk: 'Stuns the crowd',
  },
  jackpot: {
    name: 'Jackpot',
    capacity: 21,
    delay: 0.14,
    dmg: 47,
    bonus: 111,
    color: 0xffcd54,
    perk: '+50 scrap per kill',
  },
  haven: {
    name: 'Haven',
    capacity: 10,
    delay: 0.29,
    dmg: 70,
    bonus: 138,
    color: 0x55d6ff,
    perk: 'Kills grant a shield',
  },
  echo: {
    name: 'Echo',
    capacity: 19,
    delay: 0.195,
    dmg: 62,
    bonus: 102,
    color: 0xd3a4ff,
    perk: 'Hits repeat after a delay',
  },
  cinder: {
    name: 'Cinder',
    capacity: 23,
    delay: 0.13,
    dmg: 45,
    bonus: 93,
    color: 0xff752a,
    perk: 'Burns infected over time',
  },
  midnight: {
    name: 'Midnight',
    capacity: 12,
    delay: 0.275,
    dmg: 76,
    bonus: 145,
    color: 0x8384ff,
    perk: '3 kills stop time',
  },
  undertow: {
    name: 'Undertow',
    capacity: 9,
    delay: 0.37,
    dmg: 88,
    bonus: 153,
    color: 0x53d7d2,
    perk: 'Pulls a crowd together',
  },
  vesper: {
    name: 'Vesper',
    capacity: 28,
    delay: 0.12,
    dmg: 48,
    bonus: 115,
    color: 0xffed9b,
    perk: 'Hits recharge pulse',
  },
  briar: {
    name: 'Briar',
    capacity: 18,
    delay: 0.22,
    dmg: 79,
    bonus: 143,
    color: 0x95cf6a,
    perk: 'Splits on impact',
  },
  domino: {
    name: 'Domino',
    capacity: 26,
    delay: 0.15,
    dmg: 50,
    bonus: 100,
    color: 0xf4e3ca,
    perk: 'Streaks build damage',
  },
  siphon: { name: 'Siphon', capacity: 9, delay: 0.34, dmg: 139, bonus: 245, color: 0xff3567 },
}
export const prizes = Object.keys(guns).filter((id) => id !== 'arc' && id !== 'siphon')
export const room = (p) =>
  floodIndex(p) >= 0
    ? floodNames[floodIndex(p)]
    : p.z > 21
      ? (subNames[subIndex(p)] ?? clinicNames[clinicIndex(p)])
      : p.x < -17
        ? wingNames[wingIndex(p)]
        : p.x < -7.2
          ? p.z < 0
            ? 'Postmortem'
            : p.z < 10
              ? 'Chapel'
              : 'Lost Property'
          : p.z > 10
            ? p.x < 2
              ? 'Ticket Hall'
              : p.x < 11
                ? 'Boiler Room'
                : 'Cold Storage'
            : p.x < 7.2
              ? p.z < -10
                ? 'North Relay'
                : 'Platform 04'
              : p.z > 0
                ? 'Grand Cinema'
                : p.z > -10
                  ? 'Ward 6'
                  : 'Projection'
function syncDoors(s) {
  s.blocks = [
    ...walls,
    ...(s.gate ? [] : [gate]),
    ...(s.ward ? [] : [wardDoor]),
    ...(s.power ? [] : [shortcut]),
  ]
  nav(s)
  s.route = 0
}
function equip(s, id) {
  s.gun = id
  s.capacity = guns[id].capacity + (s.boost ? 6 : 0)
  s.magazine = true
  s.ammo = s.capacity
  s.reload = 0
  message(s, guns[id].name + (guns[id].perk ? ' • ' + guns[id].perk : ' equipped'), 2.45)
}
export function swap(s) {
  if (!s.spare || s.mode !== 'playing') return
  const prev = s.gun,
    ammo = s.ammo,
    magazine = s.magazine
  equip(s, s.spare)
  s.ammo = s.savedAmmo
  s.magazine = s.savedMagazine
  s.savedMagazine = magazine
  s.savedAmmo = ammo
  s.spare = prev
  if (!s.ammo && !s.manualMagazines) reload(s)
  s.emit('switch')
}
function acquire(s, id) {
  if (s.gun !== id) {
    s.spare = s.gun
    s.savedAmmo = s.ammo
    s.savedMagazine = s.magazine
  }
  equip(s, id)
}
const spawns = [
  [0, -9.1],
  [-5.6, -9],
  [5.6, -9],
  [6.6, 1],
  [-6.6, 1],
  [0, 9.5],
  [6, 9],
  [-6, 9],
  [5, -17],
  [-5, -17],
]
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
export const vec = (x, z) => ({ x, z })
// Slab intersection shared by path finding and occlusion.
function intersection(p, dx, dz, [x, z, w, d], margin) {
  const a = (x - w / 2 - margin - p.x) / (dx || 1e-9),
    b = (x + w / 2 + margin - p.x) / (dx || 1e-9)
  const c = (z - d / 2 - margin - p.z) / (dz || 1e-9),
    e = (z + d / 2 + margin - p.z) / (dz || 1e-9)
  const entry = Math.max(0, Math.min(a, b), Math.min(c, e))
  return entry <= Math.min(Math.max(a, b), Math.max(c, e)) ? entry : Infinity
}
function clear(s, a, b, r = 0.293, minHeight = 0) {
  return !s.blocks.some((w) => w[4] >= minHeight && intersection(a, b.x - a.x, b.z - a.z, w, r) < 1)
}
function beamVisible(s, a, b) {
  for (const w of s.blocks) {
    const from = b.y > a.y ? a : b,
      to = from === a ? b : a
    const t = intersection(from, to.x - from.x, to.z - from.z, w, 0)
    if (t < 1 && from.y + t * (to.y - from.y) < w[4]) return false
  }
  return true
}
function nav(s) {
  const nodes = []
  for (const [x, z, w, d] of s.blocks)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const p = vec(x + a * (w / 2 + 0.39), z + b * (d / 2 + 0.39))
        if (p.x > bounds[0] + 0.3 && p.x < 19.7 && p.z > -17.7 && p.z < bounds[3] - 0.3 && clear(s, p, p))
          nodes.push(p)
      }
  for (const p of nodes) p.links = nodes.filter((q) => p !== q && clear(s, p, q))
  s.nodes = nodes
}
function routes(s) {
  let todo = [...s.nodes]
  for (const n of todo) n.cost = clear(s, n, s.p) ? dist(n, s.p) : Infinity
  while (todo.length) {
    todo.sort((a, b) => b.cost - a.cost)
    const n = todo.pop()
    if (!isFinite(n.cost)) break
    for (const q of n.links) q.cost = Math.min(q.cost, n.cost + dist(q, n))
  }
  for (const m of s.mobs) {
    m.next = null
    if (m.hunt) continue
    if (clear(s, m, s.p)) continue
    let best = Infinity
    for (const n of s.nodes) {
      const cost = dist(m, n) + n.cost
      if (cost < best && clear(s, m, n) && dist(m, n) > 0.045) {
        m.next = n
        best = cost
      }
    }
  }
}
export function move(s, p, dx, dz, r = 0.32) {
  p.x = clamp(p.x + dx, bounds[0] + r, bounds[1] - r)
  p.z = clamp(p.z + dz, bounds[2] + r, bounds[3] - r)
  for (const [x, z, w, d] of s.blocks) {
    const ox = w / 2 + r - Math.abs(p.x - x),
      oz = d / 2 + r - Math.abs(p.z - z)
    if (ox > 0 && oz > 0) {
      if (ox < oz) p.x = x + Math.sign(p.x - x || 1) * (w / 2 + r)
      else p.z = z + Math.sign(p.z - z || 1) * (d / 2 + r)
    }
  }
}
export function create(emit = () => {}, random = Math.random) {
  const s = {
    mode: 'playing',
    p: vec(0, 6),
    hp: 100,
    round: 1,
    time: 0,
    kills: 0,
    score: 0,
    chain: 0,
    longest: 0,
    streakTime: 0,
    points: 0,
    pointsTime: 0,
    coilTimers: coils.map(() => 0),
    zaps: [],
    perks: [],
    choice: null,
    echoPulse: null,
    perkKills: {},
    critical: 0,
    drops: [],
    effects: { surge: 0, freeze: 0, shield: 0 },
    dropIndex: 0,
    film: [],
    fuses: [],
    claimed: false,
    arcs: [],
    arcTime: 0,
    enteredSouth: false,
    locker: null,
    shards: null,
    drain: null,
    rewind: false,
    warning: null,
    blastZone: null,
    bosses: 0,
    pulseFx: 0,
    scrap: 0,
    ammo: 12,
    manualMagazines: false,
    magazine: true,
    savedMagazine: true,
    capacity: 12,
    gate: false,
    power: false,
    boost: false,
    blocks: [],
    ward: false,
    gun: 'arc',
    spare: null,
    savedAmmo: 0,
    roll: null,
    draws: 0,
    bag: [],
    midnightKills: 0,
    haunt: null,
    view: { x: 0, y: 0, z: -1 },
    warp: 0,
    dark: 0,
    scare: 10,
    jumps: true,
    fright: null,
    frightIn: 4.5,
    frightKind: -1,
    frightCount: 0,
    visitor: null,
    bells: [],
    roomShock: null,
    circuits: [],
    shockTimes: Array(ambiences.length).fill(0),
    files: [],
    passes: [],
    valves: [],
    visitorIn: 1.9,
    visits: 0,
    lastRoom: 'Platform 04',
    train: null,
    trainIn: 1.2,
    dread: 0,
    blast: 0,
    mobs: [],
    dead: [],
    id: 0,
    pending: 5,
    spawnIn: 1,
    rest: 0,
    reload: 0,
    fire: 0,
    shock: 0,
    hurt: 0,
    hit: 0,
    msg: '',
    timer: 0,
    route: 0,
    emit,
    random,
  }
  syncDoors(s)
  spawn(s)
  return s
}
function spawn(s, ambush) {
  const i = s.id++,
    options = spawns.slice(0, s.gate ? 10 : 8)
  if (s.round > 1 || s.p.x > 7.5) options.push([9, 9], [17, 1.3])
  if (s.ward || s.power) options.push([19, -8], [14, -17])
  if (s.p.x < -7.2)
    options.push([-15, -8.7], [-8.55, -1.45], [-15.2, 1.34], [-8.25, 8.9], [-15.46, 19.77], [-9, 11.25])
  if (s.p.x < -15.4) options.push(...arrivals)
  if (floodIndex(s.p) >= 0) options.push(...floodSpawns)
  if (subIndex(s.p) >= 0) options.push(...subArrivals)
  if (s.p.z > 21)
    options.push([-6.21, 31.8], [0.96, 32.07], [3.33, 22.34], [9.8, 31.6], [12.17, 31.82], [19.18, 22.65])
  if (s.p.z > 10) options.push([-6, 20], [0.3, 11.1], [9.6, 20], [12.3, 11.3], [19, 20])
  let [x, z] = options[i < 3 ? i : (i * 7 + s.round * 3) % options.length]
  for (const [nx, nz] of options) {
    if (dist(s.p, { x, z }) > 5 && !s.mobs.some((m) => dist(m, { x, z }) < 1.5)) break
    x = nx
    z = nz
  }
  // Start in sight. On later waves prefer varied entrances a short walking route away.
  if (i === 0) z = -5.85
  if (s.round > 1 || s.p.x < -7.2 || s.p.z > 21) {
    const close = options.filter(([x, z]) => {
      const p = { x, z },
        distance = dist(p, s.p)
      return (
        distance > 5.2 &&
        distance < 18 &&
        !s.mobs.some((m) => dist(m, p) < 1.55) &&
        (clear(s, p, s.p) || s.nodes.some((n) => n.cost + dist(n, p) < 21 && clear(s, p, n)))
      )
    })
    if (close.length) [x, z] = close[Math.floor(s.random() * close.length)]
  }
  const boss = !ambush && s.round % 3 === 0 && s.pending === 4 + s.round * 2
  if (boss) {
    const site = options.find(([x, z]) => {
      const r = dist(s.p, { x, z })
      return r > 5 && r < 12 && clear(s, { x, z }, s.p, 0)
    })
    if (site) [x, z] = site
  }
  if (ambush) [x, z] = ambush
  const heavy = boss || (!ambush && s.round >= 3 && i % 5 === 0),
    fast = !!ambush || (!heavy && s.round >= 2 && i % 3 === 1)
  const scale = boss ? 1.43 : heavy ? 1.15 : fast ? 0.94 : 1
  const hp = boss ? 900 + 150 * s.round : (heavy ? 270 : 100) + 15 * (s.round - 1)
  s.mobs.push({
    id: i,
    x,
    z,
    scale,
    heavy,
    fast,
    hp,
    maxHp: hp,
    boss,
    call: 1.25,
    speed: Math.min(2.2, 0.83 + s.round * 0.12 + (i % 3) * 0.08) * (fast ? 1.64 : heavy ? 0.78 : 1),
    stride: i,
    pace: 0,
    turn: 0,
    moving: 0,
    travel: 0,
    angle: Math.atan2(s.p.x - x, s.p.z - z),
    stun: 0,
    attack: 0,
    flash: 0,
  })
  // Two different ambushes in wave one, then alternating approaches.
  // They replace existing spawns and never displace a boss or fuse runner.
  const hunter = s.mobs.at(-1)
  const ceiling = i % 6 === 3
  if (
    !ambush &&
    !heavy &&
    (i % 6 === 1 || ceiling) &&
    !s.mobs.some((m) => m.hunt && !!m.hunt.side !== ceiling && room(m) === room(s.p))
  ) {
    attachHunter(s, hunter, room(s.p), ceiling)
  }
  if (!ambush && !hunter.hunt && !heavy && (i === 0 || i % 3 === 2)) hunter.mask = (Math.floor(i / 3) + 1) % 4
  hunter.responder =
    !ambush && !hunter.hunt && !boss && (hunter.mask == null || i === 0) && (i % 4 === 0 || heavy)
  hunter.drowned = !boss && (floodIndex(s.p) >= 0 || (!hunter.responder && i % 3 === 1))
  if (!ambush) s.pending--
  s.route = 0
  if (boss) {
    s.emit('conductor', { x, z })
    message(s, 'The Conductor has arrived', 2.15)
  } else if (!hunter.hunt) s.emit('groan', { x, z })
}
export function objective(s) {
  if (floodIndex(s.p) >= 0)
    return s.valves.length === 3
      ? 'Pumps running • Exit via Decon or Laundry'
      : 'Red valves  ' + s.valves.length + '/3 • ' + floodNames.find((_, i) => !s.valves.includes(i))

  if (subIndex(s.p) >= 0)
    return s.passes.length === 3
      ? 'All tickets found • Return via cloakroom'
      : 'Blue tickets  ' + s.passes.length + '/3 • ' + subNames.find((_, i) => !s.passes.includes(i))
  if (s.p.z > 21)
    return s.files.length === 3 ? 'All records recovered' : 'Collect amber files  ' + s.files.length + '/3'
  if (s.p.x < -17) {
    if (s.circuits.length === 3) return 'Grid online • Return to west wing'
    const next = wingNames.find((name, i) => !s.circuits.includes(i))
    return (
      'Breakers ' +
      s.circuits.length +
      '/3 • ' +
      (s.circuits.includes(wingIndex(s.p)) ? next : 'Find amber switch')
    )
  }
  if (s.p.x < -7.2)
    return s.bells.length < 3
      ? 'Find the lost bells  ' + s.bells.length + '/3'
      : 'Return via train or Ticket Hall'

  if (s.p.z > 10 && !s.claimed)
    return s.fuses.length === 2
      ? 'Claim Siphon · Boiler Room'
      : s.fuses.length
        ? 'Fuse 1/2 · ' + fuses[1 - s.fuses[0]].room
        : 'Find 2 fuses · Hall + Cold Storage'
  return !s.gate
    ? 'Open north gate · 300 scrap'
    : !s.power
      ? 'Restore power · north relay'
      : s.round < 4
        ? 'Survive through round 03'
        : 'Board train · west platform'
}
export const drawTime = 2.6,
  collectTime = 0.64
const boxPosition = (key) => ({ x: boxes[key][0], z: boxes[key][1] })
export function boxInReach(s, key) {
  const distance = dist(s.p, boxPosition(key))
  const welcome = key === 'cache' && !s.draws && s.p.z >= 2 && s.p.z < 8
  return distance <= (s.roll?.key === key ? 5.3 : welcome ? 5.2 : 2.58)
}
export function nearby(s) {
  const index = wingIndex(s.p)
  if (
    index >= 0 &&
    !s.circuits.includes(index) &&
    dist(s.p, circuits[index]) < 1.85 &&
    clear(s, s.p, circuits[index], 0.02)
  )
    return { key: 'breaker', index, label: 'Restore ' + wingNames[index] + ' circuit', cost: 0, lock: '' }
  for (const [key, [x, z, label, cost]] of Object.entries(stations)) {
    const range = dist(s.p, { x, z })
    if (boxes[key]) {
      // A first free pull from the spawn lane, then normal proximity at either chest.
      const active = s.roll?.key === key
      if (!boxInReach(s, key)) continue
      const fee = s.draws ? cost : 0
      if (s.roll) {
        const ready = active && s.roll.phase === 'ready'
        const msg = ready
          ? 'Take ' + guns[s.roll.id].name
          : s.roll.phase === 'collect'
            ? 'Collecting…'
            : 'Drawing…'
        return { key, label: msg, lock: ready ? '' : msg, cost: 0 }
      }
      return { key, label: 'Mystery Box · ' + (fee ? fee + ' scrap' : 'Free draw'), cost: fee, lock: '' }
    }
    if (s[key] || range > 2.15 || s.p.x < -7.2) continue
    if (key === 'wallBuy' && s.gun === 'wraith') continue
    if ((key === 'voltRack' && s.gun === 'volt') || (key === 'rimeRack' && s.gun === 'rime')) continue
    if (key === 'foundry' && s.gun === 'siphon') continue
    if (key === 'portal' && s.warp) continue
    let lock = ''
    if (key === 'foundry' && s.fuses.length < 2) lock = 'Siphon locked • ' + s.fuses.length + '/2 fuses'
    if ((key.endsWith('Rack') || key === 'foundry' || key === 'wallBuy') && s.roll) lock = 'Drawing…'
    if (key === 'portal' && !s.power) lock = 'Restore power first'
    if (key === 'exit' && (!s.power || s.round < 4)) lock = 'Requires power + 3 cleared rounds'
    if (key === 'boost' && !s.power) lock = 'Restore power first'
    if (key === 'med' && s.hp === 100) lock = 'Full health'
    return { key, label: lock || label + (cost ? ' · ' + cost + ' scrap' : ''), cost, lock }
  }
}
function message(s, msg, t = 1.6) {
  s.msg = msg
  s.timer = t
}
export function use(s) {
  if (s.mode !== 'playing') return
  const a = nearby(s)
  if (!a || a.lock) return
  if (boxes[a.key] && s.roll) return s.manualMagazines ? undefined : collectPrize(s)
  if (s.scrap < a.cost) return message(s, 'Need ' + (a.cost - s.scrap) + ' more scrap')
  s.scrap -= a.cost
  if (a.key === 'breaker') {
    s.circuits.push(a.index)
    s.score += 250
    s.emit('contact', circuits[a.index])
    if (s.circuits.length === 3) {
      s.scrap += 400
      s.effects.freeze = Math.max(s.effects.freeze, 12)
      s.warning = null
      s.emit('grid', circuits[a.index])
      message(s, 'Grid online • +400 scrap and 12s time stop', 3.1)
    } else message(s, wingNames[a.index] + ' online • Breakers ' + s.circuits.length + '/3', 2.1)
    return
  }
  if (a.key === 'gate') {
    s.gate = true
    syncDoors(s)
    message(s, 'North gate open')
  }
  if (a.key === 'ward') {
    s.ward = true
    syncDoors(s)
    message(s, 'Ward 6 open')
    s.scare = 0.15
  }
  if (boxes[a.key]) {
    let choices = s.bag.filter((k) => k !== s.gun && k !== s.spare)
    if (!choices.length) {
      s.bag = [...prizes]
      choices = s.bag.filter((k) => k !== s.gun && k !== s.spare)
    }
    const id = choices[Math.floor(s.random() * choices.length)]
    s.bag.splice(s.bag.indexOf(id), 1)
    if (s.haunt) {
      s.haunt = null
      s.dark = 0
    }
    s.draws++
    s.roll = {
      key: a.key,
      id,
      phase: 'opening',
      age: 0,
      index: 0,
    }
    s.emit('draw', boxPosition(a.key))
    return
  }
  if (a.key === 'wallBuy') acquire(s, 'wraith')
  if (a.key === 'voltRack') acquire(s, 'volt')
  if (a.key === 'rimeRack') acquire(s, 'rime')
  if (a.key === 'foundry') {
    acquire(s, 'siphon')
    if (!s.claimed) {
      s.score += 1000
      s.emit('victory')
    }
    s.claimed = true
    message(s, 'Siphon • kills restore health', 2.5)
  }
  if (a.key === 'portal') {
    s.p = vec(0, 6)
    s.warp = 12
    s.route = 0
    s.emit('teleport', s.p)
    for (const m of s.mobs) if (dist(s.p, m) < 4) m.stun = 2
    message(s, 'Back on platform 04')
  }
  if (a.key === 'power') {
    s.power = true
    syncDoors(s)
    message(s, 'Power restored • projection shortcut open')
  }
  if (a.key === 'med') {
    s.hp = 100
    message(s, 'Health restored')
  }
  if (a.key === 'boost') {
    s.boost = true
    s.capacity += 6
    s.magazine = true
    s.ammo = s.capacity
    s.reload = 0
    message(s, 'Double damage • larger magazines')
  }
  if (a.key === 'exit') {
    s.mode = 'escaped'
    s.score += 2500
  }
  s.emit(a.key === 'exit' ? 'escape' : 'switch')
}
export function reload(s) {
  if (s.ammo < s.capacity && !s.reload) {
    s.reload = 1.28
    s.emit('reload')
  }
}
function canChange(s) {
  return s.manualMagazines && s.mode === 'playing' && !s.reload && !s.effects.surge
}
export function takeMagazine(s) {
  if (!canChange(s) || !s.magazine) return null
  const remaining = s.ammo
  s.magazine = false
  s.ammo = 0
  s.emit('eject')
  return remaining
}
export function seatMagazine(s, remaining = s.capacity) {
  if (!canChange(s) || s.magazine || remaining <= 0) return false
  s.magazine = true
  s.ammo = Math.min(remaining, s.capacity)
  s.fire = Math.max(0.12, s.fire)
  s.emit('insert')
  return true
}
// One offensive ticket and one utility ticket, without replacement. In
// endless play, draw two from the remaining category if one runs out.
function offer(s) {
  const left = Object.keys(tickets).filter((k) => !s.perks.includes(k))
  if (!left.length) return
  const pick = (options) =>
    options.length > 1 ? options[Math.floor(s.random() * options.length)] : options[0]
  const attacks = ['deadeye', 'rebound', 'aftershock']
  const first = pick(left.filter((k) => attacks.includes(k))) || pick(left)
  const rest = left.filter((k) => k !== first)
  const second = pick(rest.filter((k) => !attacks.includes(k))) || pick(rest)
  s.choice = second ? [first, second] : [first]
  if (!second) redeem(s, 0)
}
export function redeem(s, index) {
  const key = s.choice?.[index]
  if (!key || s.mode !== 'playing' || !s.rest) return false
  s.choice = null
  s.perks.push(key)
  s.perkKills[key] = 0
  s.emit('punch')
  message(s, tickets[key].name + '  •  ' + tickets[key].detail, 2.4)
  return true
}
export function rush(s) {
  if (s.mode !== 'playing' || s.rest <= 0.001) return
  const auto = redeem(s, 0)
  const bonus = Math.ceil(s.rest) * 50
  s.score += bonus
  s.rest = 0.001
  message(s, (auto ? tickets[s.perks.at(-1)].name + '  •  ' : '') + 'Early departure  +' + bonus, 1.55)
}
function hurt(s, amount, source) {
  if (s.hurt || s.effects.shield) return
  s.hp = Math.max(0, s.hp - amount)
  s.hurt = 0.66
  s.emit('hurt', source)
  if (s.hp) return
  if (!s.rewind) {
    s.mode = 'lost'
    return
  }
  s.rewind = false
  s.hp = 100
  s.effects.shield = 6
  s.shock = 0
  s.emit('rewind')
  message(s, 'Rewind • back from the dead', 2.6)
}
function loot(s, dt) {
  if (
    s.locker === null &&
    s.p.x > 11.3 &&
    s.p.z > 16.99 &&
    s.p.z < 21 &&
    dist(s.p, { x: 15.47, z: 20 }) < 4.2
  ) {
    s.locker = 0
    s.emit('knock', { x: 15.47, z: 20 })
  }
  if (s.locker !== null && s.locker < 2) {
    const t = s.locker
    s.locker += dt
    if (t < 1.12 && s.locker >= 1.12) {
      s.emit('shatter', { x: 15.47, z: 20 })
      spawn(s, [15.47, 19.76])
      const runner = s.mobs.at(-1)
      runner.stun = 0.5
      runner.angle = Math.atan2(s.p.x - runner.x, s.p.z - runner.z)
    }
  }
  if (!s.enteredSouth && s.p.z > 10.5 && s.p.x >= -7.2) {
    s.enteredSouth = true
    message(s, 'Two fuses unlock Siphon • follow the gold lights', 2.7)
    s.emit('knock', fuses[s.p.x > 11 ? 1 : 0])
  }
  for (const [i, f] of fuses.entries()) {
    if (s.fuses.includes(i) || dist(s.p, f) > 1.1 || !clear(s, s.p, f, 0)) continue
    s.fuses.push(i)
    s.scrap += 100
    s.score += 350
    s.scare = 0.12
    const sites = i
      ? [
          [12.2, 13],
          [18.2, 19.9],
        ]
      : [
          [0.5, 13.3],
          [-5.9, 13],
        ]
    for (const site of sites) spawn(s, site)
    s.emit('knock', f)
    message(
      s,
      s.fuses.length === 2 ? 'Siphon unlocked • Boiler Room' : 'Fuse 1/2 • next in ' + fuses[1 - i].room,
      2.5,
    )
  }
  for (const k of Object.keys(powers)) if (!s.rest) s.effects[k] = Math.max(0, s.effects[k] - dt)
  for (const [i, r] of reels.entries()) {
    if (s.film.includes(i) || dist(s.p, r) > 1.15 || !clear(s, s.p, r, 0)) continue
    s.film.push(i)
    s.score += 500
    s.rewind = s.film.length === reels.length
    message(
      s,
      s.rewind ? 'Rewind • one extra life' : 'Film ' + s.film.length + '/3 • collect all 3 for an extra life',
      2.7,
    )
    s.emit('film')
  }
  for (let i = s.drops.length - 1; i >= 0; i--) {
    const drop = s.drops[i]
    drop.left -= dt
    if (drop.left <= 0) {
      s.drops.splice(i, 1)
      continue
    }
    if (dist(s.p, drop) > 1.2 || !clear(s, s.p, drop, 0)) continue
    s.drops.splice(i, 1)
    const info = powers[drop.type]
    s.effects[drop.type] = info.duration
    if (drop.type === 'surge') {
      s.magazine = true
      s.ammo = s.capacity
      s.reload = 0
    }
    if (drop.type === 'freeze') s.warning = null
    s.score += 150
    s.emit('pickup')
    message(s, info.name + ' • ' + info.detail, 1.6)
  }
}
function damage(s, m, value) {
  m.hp -= value
  m.flash = 0.12
  s.hit = 0.13
  if (m.hp <= 0) {
    s.kills++
    s.chain = s.streakTime ? s.chain + 1 : 1
    s.longest = Math.max(s.chain, s.longest)
    s.streakTime = 4.5
    s.points = (m.boss ? 1000 : m.heavy ? 200 : 100) * Math.min(5, s.chain)
    s.score += s.points
    s.pointsTime = 1.15
    if (s.chain % 3 === 0) {
      s.shock = 0
      s.emit('combo')
    }
    s.scrap += (m.boss ? 500 : m.heavy ? 180 : 100) * (s.perks.includes('payday') ? 2 : 1)
    if (s.perks.includes('medic') && ++s.perkKills.medic % 3 === 0 && s.hp < 100) {
      s.hp = Math.min(100, s.hp + 25)
      s.emit('pickup')
    }
    if (s.perks.includes('hot') && ++s.perkKills.hot % 4 === 0) {
      s.effects.surge = Math.max(5, s.effects.surge)
      s.magazine = true
      s.ammo = s.capacity
      s.reload = 0
      s.emit('pickup')
    }
    if (m.boss) {
      s.bosses++
      s.warning = null
      s.emit('victory')
      message(s, 'Conductor down • +' + (s.perks.includes('payday') ? 1000 : 500) + ' scrap', 2)
    }
    if (m.boss || s.kills % 4 === 1) {
      const type = ['surge', 'freeze', 'shield'][s.dropIndex++ % 3]
      s.drops.push({ x: m.x, z: m.z, left: 16, type })
    }
    s.mobs.splice(s.mobs.indexOf(m), 1)
    if (m.reaction) m.collapse = clamp(m.reaction.twist * 1.14, -0.93, 0.93)
    m.down = 0
    s.dead.push(m)
    s.emit('kill', m)
  } else s.emit('hit', m)
}
export function pulse(s) {
  if (s.shock > 0) return
  s.shock = 12
  shockwave(s, { ...s.p }, 70)
  if (s.perks.includes('aftershock')) s.echoPulse = { ...s.p, delay: 0.84 }
}
function shockwave(s, center, power) {
  s.pulseFx = 0.65
  s.emit('pulse', center)
  for (const m of [...s.mobs])
    if (dist(center, m) < 4.8 && clear(s, center, m, 0)) {
      m.stun = 2.7
      m.attack = 0
      damage(s, m, power)
    }
}
function chest(m) {
  return { x: m.x, y: m.y ?? m.scale * 1.32, z: m.z }
}
function nearbyTargets(s, o, radius) {
  return s.mobs.filter((m) => {
    const q = chest(m)
    return Math.hypot(q.x - o.x, q.y - o.y, q.z - o.z) <= radius && beamVisible(s, o, q)
  })
}
export function coilCount(s, index) {
  return nearbyTargets(s, coils[index], coilRadius).length
}
function burst(s, o, targets, kind) {
  // Keep endpoints after a kill so a lethal discharge still connects.
  s.zaps.push({ o, ends: targets.map(chest), kind, age: 0 })
  s.emit(kind, o)
}
function discharge(s, index) {
  const o = coils[index],
    targets = nearbyTargets(s, o, coilRadius)
  s.coilTimers[index] = recharge
  burst(s, o, targets, 'discharge')
  const before = s.kills
  for (const m of targets) {
    m.stun = Math.max(m.stun, m.boss ? 0.48 : 2)
    m.attack = 0
    damage(s, m, 185)
  }
  const kills = s.kills - before
  if (kills >= 2) s.scrap += 75
  if (!s.roll && !targets.some((m) => m.boss && m.hp <= 0))
    message(
      s,
      kills >= 2
        ? 'Arc trap   ×' + kills + '   •   +75 bonus scrap'
        : targets.length
          ? 'Arc trap   •   ' + targets.length + ' hit'
          : 'Trap empty  •  Lure them closer',
      1.6,
    )
}
// Secondary hits never re-trigger a shot perk or spend a second round.
function trickShot(s, target, critical, value) {
  const o = chest(target)
  if (s.perks.includes('rebound')) {
    const next = nearbyTargets(s, o, 4.5)
      .filter((m) => m !== target)
      .sort((a, b) => dist(a, o) - dist(b, o))[0]
    if (next) {
      burst(s, o, [next], 'rebound')
      damage(s, next, value * 0.65)
    }
  }
  if (critical && target.hp <= 0 && s.perks.includes('deadeye')) {
    const targets = nearbyTargets(s, o, 3.6)
    burst(s, { ...o, y: o.y + 0.25 }, targets, 'deadeye')
    for (const m of targets) damage(s, m, 125)
  }
}
export function trace(s, o, d) {
  let length = Math.min(
      40,
      (d.x > 0 ? bounds[1] - o.x : bounds[0] - o.x) / (d.x || -1e-9),
      (d.z > 0 ? bounds[3] - o.z : bounds[2] - o.z) / (d.z || -1e-9),
      (d.y > 0 ? 7 - o.y : -o.y) / (d.y || -1e-9),
    ),
    target,
    critical
  for (const w of s.blocks) {
    const t = intersection(o, d.x, d.z, w, 0)
    if (t < length && o.y + t * d.y <= w[4]) length = t
  }
  for (const m of s.mobs) {
    if (m.hunt) {
      const hit = traceHunter(m, o, d, length)
      if (hit) {
        target = m
        critical = hit.critical
        length = hit.length
      }
      continue
    }
    const dx = m.x - o.x,
      dz = m.z - o.z,
      t = (dx * d.x + dz * d.z) / (d.x * d.x + d.z * d.z || 1)
    if (t <= 0 || t > length) continue
    const y = (o.y + d.y * t) / m.scale,
      offset = Math.hypot(dx - d.x * t, dz - d.z * t) / m.scale
    if (y >= 0.02 && y <= 1.91 && offset < (y > 1.46 ? 0.24 : 0.33)) {
      target = m
      critical = y > 1.46
      length = t
    }
  }
  let coil
  for (const [i, c] of coils.entries()) {
    const t = Math.max(
      0,
      ((c.x - o.x) * Math.sign(d.x || 1) - 0.27) / Math.abs(d.x || 1e-9),
      ((c.y - o.y) * Math.sign(d.y || 1) - 0.35) / Math.abs(d.y || 1e-9),
      ((c.z - o.z) * Math.sign(d.z || 1) - 0.27) / Math.abs(d.z || 1e-9),
    )
    if (
      t >= length ||
      Math.abs(o.y + t * d.y - c.y) > 0.351 ||
      Math.abs(o.x + t * d.x - c.x) > 0.271 ||
      Math.abs(o.z + t * d.z - c.z) > 0.271
    )
      continue
    length = t
    coil = i
    target = critical = undefined
  }
  return { length: Math.max(0.05, length), target, critical, coil }
}
function relicHit(s, m, k) {
  const id = s.gun
  if (id === 'echo' && m.hp > 0) (m.echoes ??= []).push({ time: s.time + 0.31, value: 58 * k })
  if (id === 'cinder' && m.hp > 0) {
    m.burning = 1.35
    m.heat = k
  }
  if (id === 'vesper') s.shock = Math.max(0, s.shock - 1.25)
  if (m.hp <= 0) {
    if (id === 'jackpot') {
      s.scrap += 50
      s.emit('coin', m)
    }
    if (id === 'haven') s.effects.shield = Math.max(s.effects.shield, 1.9)
    if (id === 'midnight' && ++s.midnightKills % 3 === 0) {
      s.effects.freeze = Math.max(s.effects.freeze, 3)
      s.warning = null
      s.emit('chime', m)
    }
  }
  if (['banshee', 'undertow', 'briar'].includes(id)) {
    const group = s.mobs.filter((n) => dist(m, n) < 3.45 && clear(s, m, n, 0))
    if (id === 'briar') {
      const linked = group
        .filter((n) => n !== m)
        .sort((a, b) => dist(a, m) - dist(b, m))
        .slice(0, 2)
      s.arcs = [m, ...linked]
      s.arcTime = 0.19
      for (const n of linked) damage(s, n, 48 * k)
    } else {
      for (const n of group) {
        if (id === 'banshee') {
          n.stun = Math.max(n.stun, n.boss ? 0.23 : 1.1)
          n.attack = 0
        } else if (n !== m && !n.boss) n.pull = { x: m.x, z: m.z, left: 0.52 }
      }
    }
  }
  s.relicBurst = { x: m.x, z: m.z, left: 0.42, color: guns[id].color, inward: id === 'undertow' }
}
function delayedEffects(s, dt) {
  for (const m of [...s.mobs]) {
    if (m.echoes?.length && m.echoes[0].time <= s.time) {
      damage(s, m, m.echoes.shift().value)
      s.emit('repeat', m)
      if (m.hp <= 0) continue
    }
    if (m.burning > 0) {
      const before = Math.ceil(m.burning / 0.45)
      m.burning = Math.max(0, m.burning - dt)
      if (Math.ceil(m.burning / 0.45) < before) damage(s, m, 24 * m.heat)
    }
    if (m.pull?.left > 0 && !s.effects.freeze && !m.hunt) {
      m.pull.left -= dt
      const { x, z } = m.pull,
        d = dist(m.pull, m)
      if (d > 0.74) move(s, m, (x - m.x) * dt * 2.6, (z - m.z) * dt * 2.6, 0.3)
    }
  }
}
export function shoot(s, o, d) {
  if (s.fire > 0 || s.reload || !s.ammo) return
  const spec = guns[s.gun]
  s.fire = spec.delay * (s.effects.surge ? 0.66 : 1)
  s.blast = 0.205
  if (!s.effects.surge) s.ammo--
  if (!s.ammo && !s.manualMagazines) reload(s)
  const { length, target, critical, coil } = trace(s, o, d)
  s.emit('fire', { x: o.x + d.x * length, y: o.y + d.y * length, z: o.z + d.z * length })
  if (coil != null && !s.coilTimers[coil]) discharge(s, coil)
  if (target) {
    const k = (s.boost ? 2 : 1) * (s.gun === 'domino' ? 1 + Math.min(5, s.chain) * 0.24 : 1)
    const shatter = s.gun === 'rime' && target.ice > 0
    contact(target, o, d, length, critical)
    const value = k * (critical ? spec.bonus : spec.dmg) * (shatter ? 3 : 1)
    damage(s, target, value)
    if (critical) s.critical = 0.18
    if (s.perks.length) trickShot(s, target, critical, value)
    if (spec.perk) relicHit(s, target, k)
    if (s.gun === 'rime') {
      if (shatter) {
        s.emit('shatter', target)
        target.ice = 0
        s.shards = { x: target.x, z: target.z, left: 0.42 }
      } else if (target.hp > 0) {
        target.ice = target.boss ? 0.35 : 1.65
        target.stun = target.ice
        target.attack = 0
      }
    }
    if (s.gun === 'siphon' && target.hp <= 0) {
      s.hp = Math.min(100, s.hp + 9)
      s.drain = { x: target.x, z: target.z, left: 0.45 }
      s.emit('drain', target)
    }
    if (s.gun === 'volt') {
      let source = target
      const seen = new Set([source])
      s.arcs = [source]
      s.arcTime = 0.19
      for (const amount of [76, 57, 42]) {
        const next = s.mobs
          .filter((n) => !seen.has(n) && dist(source, n) < 4 && clear(s, source, n, 0))
          .sort((a, b) => dist(source, a) - dist(source, b))[0]
        if (!next) break
        seen.add(next)
        s.arcs.push(next)
        damage(s, next, k * amount)
        source = next
      }
    }
    if (s.gun === 'tempest' || s.gun === 'phantom') {
      for (const n of [...s.mobs]) {
        if (dist(target, n) < (s.gun === 'tempest' ? 2.6 : 3.6) && clear(s, target, n, 0)) {
          damage(s, n, k * (s.gun === 'tempest' ? 100 : 42))
          if (s.gun === 'phantom') n.stun = 0.85
        }
      }
    }
  }
}
// The simulation owns the prize and the cue timing, even if the player walks away.
export const clicks = [0.58, 0.75, 0.93, 1.13, 1.36, 1.62, 1.92, 2.26, drawTime]
export function grabPrize(s, side) {
  const r = s.roll
  if (!s.manualMagazines || s.mode !== 'playing' || r?.phase !== 'ready' || !r.offer || !r.near?.[side])
    return false
  r.phase = 'held'
  r.side = side
  r.age = 0
  s.emit('catch', r.offer)
  return true
}
export function releasePrize(s) {
  if (s.mode !== 'playing' || s.roll?.phase !== 'held') return
  collectPrize(s)
}
function collectPrize(s) {
  const r = s.roll
  if (r.phase !== 'ready' && r.phase !== 'held') return
  r.phase = 'collect'
  r.age = 0
  s.emit('claim', boxPosition(r.key))
}
function tickBox(s, dt) {
  const r = s.roll
  if (!r) return
  r.age += dt
  if (r.phase === 'opening') {
    while (r.index < clicks.length && r.age >= clicks[r.index]) {
      r.index++
      if (r.index < clicks.length) s.emit('tick', boxPosition(r.key))
    }
    if (r.age >= drawTime) {
      r.phase = 'ready'
      r.age = 0
      s.emit('reward', boxPosition(r.key))
    }
  } else if (r.phase === 'ready') {
    if (r.age >= (s.manualMagazines ? 18 : 1.8)) collectPrize(s)
  } else if (r.phase === 'held') {
    return
  } else if (r.age >= (r.side ? 0.26 : collectTime)) {
    acquire(s, r.id)
    s.emit('slam', boxPosition(r.key))
    s.frightIn = Math.min(s.frightIn, 1.5 + s.random() * 3)
    s.roll = null
  }
}
function startHaunt(s) {
  const theta = Math.atan2(s.view.x, -s.view.z)
  for (const r of [4.8, 3.1, 2.3]) {
    for (const offset of [s.random() < 0.5 ? 0.58 : -0.58, 0, -0.83, 0.83, 1.7, -1.7, Math.PI]) {
      const x = s.p.x + Math.sin(theta + offset) * r,
        z = s.p.z - Math.cos(theta + offset) * r
      if (
        x < bounds[0] + 0.4 ||
        x > 19.6 ||
        z < -17.5 ||
        z > bounds[3] - 0.5 ||
        !clear(s, s.p, { x, z }, 0.19)
      )
        continue
      s.dark = s.power ? 3.8 : 5.4
      s.haunt = { x, z, focus: 0, age: 0, lunged: false }
      s.emit('veil', s.haunt)
      return
    }
  }
}
function tickHaunt(s, dt) {
  const h = s.haunt
  h.age += dt
  if (!s.dark || s.rest) {
    s.haunt = null
    s.dark = 0
    return
  }
  const dx = h.x - s.p.x,
    dz = h.z - s.p.z,
    r = Math.hypot(dx, dz) || 0.001
  const watching = (dx * s.view.x + dz * s.view.z) / r > 0.956 && clear(s, s.p, h, 0)
  h.focus = Math.min(1, Math.max(0, h.focus + (watching ? 1.04 : -0.66) * dt))
  if (h.focus >= 1) {
    s.scrap += 100
    s.score += 250
    s.effects.freeze = Math.max(s.effects.freeze, 4)
    s.warning = null
    s.banish = { x: h.x, z: h.z, start: s.time }
    s.emit('banish', h)
    message(s, 'Banished  +100 scrap  •  Time stop', 2)
    s.dark = 0
    s.haunt = null
    return
  }
  if (!watching && r > 1.65 && clear(s, s.p, h, 0.12)) {
    const d = Math.min(r - 1.65, dt * (s.dark < 1.6 ? 3.7 : 1.04))
    h.x -= (dx * d) / r
    h.z -= (dz * d) / r
  }
  if (!h.lunged && (s.dark < 1.5 || r < 2.15)) {
    h.lunged = true
    s.emit('whisper', h)
  }
}
// The Passenger stands still under a direct gaze. Its footsteps, mask and
// final burst of moths share one world-space position in both eyes.
function arrive(s) {
  const yaw = Math.atan2(s.view.x, -s.view.z)
  const side = s.random() < 0.5 ? -1 : 1
  const flank = s.visits && s.random() < 0.46
  const angles = flank ? [1.28, -1.16, 0.53, -0.44, 0.25] : [0.32, -0.32, 0.255, -0.255, 0.53, -0.53]
  for (const distance of [4.05, 3.2, 2.4]) {
    for (const offset of angles) {
      const a = yaw + offset * side
      const x = s.p.x + Math.sin(a) * distance,
        z = s.p.z - Math.cos(a) * distance
      if (
        x < bounds[0] + 0.42 ||
        x > 19.58 ||
        z < -17.58 ||
        z > bounds[3] - 0.42 ||
        !clear(s, s.p, { x, z }, 0.22)
      )
        continue
      if (s.mobs.some((m) => dist(m, { x, z }) < 0.8)) continue
      s.visits++
      s.visitor = {
        x,
        z,
        side: Math.sign(offset) * side,
        phase: 'arrive',
        age: 0,
        clock: 0,
        stare: 0,
        foot: 0,
        watching: false,
        moving: false,
        step: 0,
        close: false,
        delay: 0.6 + s.random() * 0.5,
      }
      s.emit('summon', s.visitor)
      return
    }
  }
  s.visitorIn = 1
}
function dismiss(s) {
  s.visitor = null
  s.visitorIn = 13 + s.random() * 10
  s.frightIn = Math.max(2.5, s.frightIn)
}
function changePhase(h, phase) {
  h.phase = phase
  h.clock = 0
  h.moving = false
}
function tickVisitor(s, dt) {
  const here = room(s.p)
  if (s.lastRoom !== here) {
    s.lastRoom = here
    if (s.visits && !s.visitor) s.visitorIn = Math.min(s.visitorIn, 2.3 + s.random() * 2.8)
  }
  const h = s.visitor
  if (!s.jumps || s.rest || s.roll || s.warning || s.effects.freeze || s.haunt || s.fright) {
    if (h) dismiss(s)
    return
  }
  if (!h) {
    s.visitorIn -= dt
    if (
      s.visitorIn <= 0 &&
      s.scare > 1.2 &&
      s.frightIn > 0 &&
      !s.train &&
      !s.mobs.some((m) => dist(m, s.p) < 2.7)
    )
      arrive(s)
    return
  }
  h.age += dt
  h.clock += dt
  const range = dist(s.p, h)
  if (range < 0.98 || range > 7.6 || !clear(s, s.p, h, 0.025)) return dismiss(s)
  const facing = ((h.x - s.p.x) * s.view.x + (h.z - s.p.z) * s.view.z) / range
  // Accept a look at the mask or upper body, including from seated height.
  const eyeY = s.view.height ?? 1.62,
    up = s.view.y || 0
  const upper = h.close ? eyeY : 2.065
  const aim = clamp(eyeY + range * up, Math.min(eyeY, upper - 0.46), upper + 0.1) - eyeY
  const alignment = (facing * range + up * aim) / Math.hypot(range, aim)
  h.watching = alignment > (h.watching ? 0.963 : 0.976)
  if (h.phase === 'scatter') {
    if (h.clock >= 0.88) dismiss(s)
    return
  }
  if (h.phase === 'cry') {
    if (h.clock > 0.68) {
      changePhase(h, 'scatter')
      s.emit('wings', h)
    }
    return
  }
  if (s.mobs.some((m) => dist(m, s.p) < 1.98)) {
    changePhase(h, 'scatter')
    s.emit('wings', h)
    return
  }
  if (h.phase === 'arrive') {
    if (h.age >= h.delay) changePhase(h, 'hunt')
    return
  }
  if (h.watching) {
    h.stare += dt
    h.moving = false
    if (h.stare >= 1.64 && !h.close) {
      changePhase(h, 'scatter')
      s.emit('wings', h)
      return
    }
  } else {
    h.stare = Math.max(0, h.stare - 2 * dt)
    // Stay on the original side if the player turns. Never follow the camera.
    const step = Math.min(Math.max(0, range - 1.26), dt * (h.clock < 0.46 ? 1.25 : 4.85))
    h.moving = step > 0.001
    if (h.moving) {
      h.x += ((s.p.x - h.x) * step) / range
      h.z += ((s.p.z - h.z) * step) / range
      h.step += step
      if (h.step > h.foot) {
        s.emit('pursuit', h)
        h.foot = h.step + 0.65
      }
    }
  }
  if (range < 1.59 && !h.close) {
    h.close = true
    h.wait = 0
    s.emit('behind', h)
  }
  if (h.close) h.wait += dt
  if ((h.close && (facing > 0.64 || h.wait > 1.6)) || h.clock > 5.4) {
    changePhase(h, 'cry')
    s.emit('screech', h)
  }
}
function tickTrain(s, dt) {
  if (!s.jumps || s.roll || s.rest || s.haunt || s.warning || s.effects.freeze) {
    s.train = null
    return
  }
  if (s.train) {
    const pane = s.train
    pane.age += dt
    if (!pane.hit && pane.age >= 0.45) {
      pane.hit = true
      s.emit('glass', pane)
    }
    if (pane.age > 3) s.train = null
    return
  }
  if (
    (s.trainIn -= dt) > 0 ||
    s.visitor ||
    s.fright ||
    s.view.x > -0.57 ||
    s.p.x < -6.12 ||
    room(s.p) !== 'Platform 04'
  )
    return
  const z = s.p.z + ((-6.72 - s.p.x) * s.view.z) / s.view.x
  if (Math.abs(z) > 9.95 || (z > -8 && z < -4) || !clear(s, s.p, { x: -6.72, z }, 0.04)) return
  const window = { x: -6.72, z: Math.floor(z / 2) * 2 + 1, age: 0, hit: false }
  if (!clear(s, s.p, window, 0.04)) return
  s.train = window
  s.trainIn = 14 + 12 * s.random()
  s.emit('rattle', window)
}
const ambiences = [
  { x: -12, z: -6, hit: 0.68, sound: 'sitUp' },
  { x: -14.53, z: 4.94, hit: 0.78, sound: 'congregation' },
  { x: -16, z: 18, hit: 0.53, sound: 'drawer' },
  ...thresholds,
  ...incidents,
  ...subIncidents,
  ...floodIncidents,
]
function tickRooms(s, dt) {
  const flood = floodIndex(s.p)
  const index =
    flood >= 0
      ? 12 + flood
      : s.p.z > 21
        ? subIndex(s.p) >= 0
          ? 9 + subIndex(s.p)
          : 6 + clinicIndex(s.p)
        : s.p.x < -17
          ? 3 + wingIndex(s.p)
          : s.p.x >= -7.2
            ? -1
            : s.p.z < 0
              ? 0
              : s.p.z < 10
                ? 1
                : 2
  if (
    index >= 0 &&
    index < 3 &&
    !s.bells.includes(index) &&
    dist(s.p, bells[index]) < 1.09 &&
    clear(s, s.p, bells[index], 0.03)
  ) {
    s.bells.push(index)
    s.emit('toll', bells[index])
    s.score += 250
    if (s.bells.length === 3) {
      s.effects.shield = Math.max(s.effects.shield, 15)
      s.scrap += 300
      message(s, 'Three bells  •  +300 scrap and shield', 3)
    } else message(s, 'Lost bell  ' + s.bells.length + '/3   •   +250', 2.1)
  }
  if (flood >= 0 && !s.valves.includes(flood)) {
    const handle = valves[flood]
    if (dist(s.p, handle) < 1.18 && clear(s, s.p, handle, 0.02)) {
      s.valves.push(flood)
      s.emit('primed', handle)
      s.scrap += 125
      if (s.valves.length === 3) {
        s.effects.surge = Math.max(24, s.effects.surge)
        message(s, 'Intake drained • 24s unlimited ammo', 3)
      } else message(s, 'Valve ' + s.valves.length + '/3   +125 scrap', 2)
    }
  }
  if (index >= 9 && index < 12 && !s.passes.includes(index - 9)) {
    const ticket = passes[index - 9]
    if (dist(s.p, ticket) < 1.06 && clear(s, s.p, ticket, 0.025)) {
      s.passes.push(index - 9)
      s.scrap += 150
      s.emit('coin', ticket)
      if (s.passes.length === 3) {
        s.effects.shield = Math.max(20, s.effects.shield)
        message(s, 'Last train • +150 scrap and 20s shield', 2.5)
      } else message(s, 'Blue ticket  ' + s.passes.length + '/3   +150 scrap', 2.1)
    }
  }
  if (index >= 6 && index < 9 && !s.files.includes(index - 6)) {
    const file = files[index - 6]
    if (dist(s.p, file) < 1.14 && clear(s, s.p, file, 0.02)) {
      s.files.push(index - 6)
      const reward = s.files.length === 3 ? 400 : 100
      s.scrap += reward
      s.emit('chime', file)
      message(s, 'Patient file  ' + s.files.length + '/3   +' + reward + ' scrap', 2.1)
    }
  }
  if (!s.jumps || s.roll || s.warning || s.haunt || s.effects.freeze || s.rest || s.fright || s.visitor) {
    s.roomShock = null
    return
  }
  const r = s.roomShock
  if (r) {
    r.age += dt
    // Let a brisk approach compress the anticipation. Otherwise the player
    // could walk through the carriage door before the second cue lands.
    if (r.index >= 9) {
      const range = dist(s.p, r)
      if (r.age < r.hit + 0.9) r.age += Math.min(dt * 1.8, Math.max(0, r.range - range) * 0.36)
      r.range = range
    }
    if (r.index !== index || r.age >= 3.34 || (index >= 9 && !clear(s, s.p, r, -0.15, 1.43))) {
      s.roomShock = null
      return
    }
    if (!r.struck && r.age >= r.hit) {
      r.struck = true
      s.emit(r.sound, r)
    }
    if (r.index >= 12) {
      if (s.mobs.some((m) => dist(s.p, m) < 1.5)) {
        s.roomShock = null
        return
      }
      if (!r.second && r.age >= r.hit + r.follow) {
        r.second = true
        s.emit(r.release, r)
      }
    }
    if (r.index === 11 && !r.second && r.age >= r.hit + 0.51) {
      r.second = true
      s.emit('stowaway', r)
    }
    return
  }
  if (index < 0 || (index < 6 && s.p.x > -8.35) || s.shockTimes[index] > s.time) return
  const place = ambiences[index]
  const d = dist(place, s.p)
  // Keep the carriage apparition on the platform side of the entrance.
  if (index === 11 && (s.p.x < -25.21 || Math.abs(s.p.z - place.z) > 1.85)) return
  const dot = (place.x - s.p.x) * s.view.x + (place.z - s.p.z) * s.view.z
  if (index >= 3) {
    if (
      d > (index >= 12 ? 5.46 : index >= 9 ? 4.58 : index >= 6 ? 3.94 : 6.65) ||
      dot < d * 0.52 ||
      !clear(s, s.p, place, -0.15, 1.43)
    )
      return
  } else if (index !== 1 && (d > 6.15 || dot < d * 0.49)) return
  if (index === 1 && (s.p.z < 1.25 || s.p.z > 8.75)) return
  if (s.mobs.some((m) => dist(s.p, m) < 1.85)) return
  s.shockTimes[index] = s.time + 36 + s.random() * 12
  s.roomShock = { index, ...place, age: 0, struck: false, range: d }
  s.emit('unrest', s.roomShock)
}
function tickDread(s, dt) {
  tickRooms(s, dt)
  if (s.roomShock) {
    const darkness = s.roomShock.age < 1.36 ? 0.7 : 0.09
    s.dread += (darkness - s.dread) * (1 - Math.exp(-dt * 4))
    return
  }
  tickTrain(s, dt)
  tickVisitor(s, dt)
  const h = s.visitor
  const amount = h
    ? h.phase === 'scatter'
      ? 0
      : h.phase === 'cry'
        ? 1
        : 0.84
    : s.fright
      ? 0.72
      : s.train?.hit && s.train.age < 1.5
        ? 0.53
        : 0
  s.dread += (amount - s.dread) * (1 - Math.exp(-dt * (amount > s.dread ? 5.8 : 2.9)))
}
// The Witness stands with its back turned. Looking at the figure or
// lighting it starts the turn. Once it runs it cannot steer after you.
function witness(s, m, dt) {
  const dx = m.x - s.p.x,
    dz = m.z - s.p.z,
    r = Math.hypot(dx, dz)
  if (r < 1.04 || r > 5.6 || !clear(s, s.p, m, 0.09) || s.mobs.some((n) => dist(s.p, n) < 1.53)) {
    s.fright = null
    s.frightIn = 4.5
    return
  }
  const bearing = Math.atan2(-dx, -dz)
  if (m.phase === 'waiting') {
    const dy = 1.49 - (s.view.height ?? 1.62)
    const seen = dx * s.view.x + dz * s.view.z + dy * s.view.y > 0.976 * Math.hypot(dx, dy, dz)
    let lit = false
    if (s.beam?.mode && s.beam.mode !== 'off') {
      const { source, direction } = s.beam
      const x = m.x - source.x,
        y = 1.42 - source.y,
        z = m.z - source.z
      lit =
        x * direction.x + y * direction.y + z * direction.z > 0.973 * Math.hypot(x, y, z) &&
        beamVisible(s, source, { x: m.x, y: 1.42, z: m.z })
    }
    m.focus = clamp(m.focus + dt * (lit ? 1.65 : seen ? 1 : -0.4), 0, 1)
    m.angle = Math.atan2(-m.fx, -m.fz) + 2.76 * m.side
    if (m.age < 0.38 || (m.focus < 0.24 && m.age < 1.52 && r > 2.25)) return
    m.phase = 'turn'
    m.cue = m.age
    s.emit('neckTurn', m)
  }
  const t = m.age - m.cue
  if (t < 0.61) {
    m.reveal = clamp(t / 0.61, 0, 1)
    const pivot = clamp((t - 0.22) / 0.39, 0, 1)
    m.angle = bearing + 2.76 * m.side * (1 - pivot * pivot * (3 - 2 * pivot))
    m.moving = Math.sin(Math.PI * pivot) * 0.54
    m.stride = pivot * Math.PI
    return
  }
  if (m.phase === 'turn') {
    m.phase = 'rush'
    m.fx = dx / r
    m.fz = dz / r
    m.distance = r - 1.265
    m.reveal = 1
    m.angle = bearing
    s.emit('pursuit', m)
  }
  const run = t - 0.61
  const k = clamp(run / 0.49, 0, 1)
  const travel = Math.max(0, m.distance) * k * k * (3 - 2 * k)
  m.x = m.fromX - m.fx * travel
  m.z = m.fromZ - m.fz * travel
  m.stride = Math.PI + (travel * 2 * Math.PI) / stepLength(m)
  m.attack = 1.65 - run - 0.06
  m.moving = Math.sin(k * Math.PI)
  m.pace = 3 * m.moving
  m.fade = clamp((run - 0.66) / 0.27, 0, 1)
  if (!m.burst && run > 0.25) {
    m.burst = true
    s.emit('jolt', m)
  }
  if (m.fade >= 1 || dist(s.p, m) < 1.035 || !clear(s, s.p, m, 0.08)) {
    s.fright = null
    s.frightIn = 5 + s.random() * 4.5
  }
}

// The Inversion and the Vigil keep the original approach lane even when the
// viewer moves. Test the lane again before any rush, including the sides.
// The Mourner listens for the player before uncovering her face. In Double
// Exposure a body drops as a second silhouette breaks from behind its shoulder.
// Both actors stay on the original approach, so a sidestep can evade them.
function nightFright(s, m, dt) {
  const t = m.age,
    twin = m.kind === 9
  const finish = () => {
    s.fright = null
    s.frightIn = 4.7 + 3.2 * s.random()
  }
  const valid = (p) => {
    const d = dist(s.p, p)
    return d > 1.13 && d < 5.75 && clear(s, s.p, p, 0.18)
  }
  if (!valid(m) || s.mobs.some((n) => dist(n, s.p) < 1.68)) return finish()
  const ease = (x, a, b) => {
    const u = clamp((x - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)
  }
  const stare = ((m.x - s.p.x) * s.view.x + (m.z - s.p.z) * s.view.z) / Math.max(0.01, dist(m, s.p))
  if (m.phase === 'listen') {
    m.focus = clamp(m.focus + dt * (stare > 0.949 ? 1 : -0.7), 0, 0.6)
    if (t > 0.28 && (m.focus > 0.25 || t > 1.04)) {
      m.phase = 'twitch'
      m.cue = t
      s.emit(twin ? 'doubleKnock' : 'gasp', twin ? m.chorus[0] : m)
    }
  }
  const age = m.cue == null ? -1 : t - m.cue
  const launch = twin ? 0.365 : 0.537
  const chase = age - launch
  const easeIn = ease(chase, 0, twin ? 0.405 : 0.45)
  const escape = ease(chase, 0.672, 1.027)
  const distance = 1.886 * easeIn
  const lane = twin
    ? 0.715 * ease(age, 0.25, 0.5) * (1 - ease(chase, 0.13, 0.44))
    : 0.135 * Math.sin(easeIn * Math.PI)
  const sweep = m.side * lane
  const oldX = m.x,
    oldZ = m.z
  m.x = m.fromX - distance * m.fx - m.fz * sweep
  m.z = m.fromZ - distance * m.fz + m.fx * sweep
  if (!valid(m) || !clear(s, { x: oldX, z: oldZ }, m, 0.16)) return finish()
  if (twin) {
    const decoy = m.chorus[0]
    decoy.age = t
    decoy.turn = ease(age, 0, 0.31)
    decoy.fold = ease(chase, -0.039, 0.32)
    decoy.fade = ease(chase, 0.12, 0.55)
    decoy.hidden = !valid(decoy)
    if (decoy.hidden && chase < 0) return finish()
  }
  m.unfold = ease(chase, -0.062, 0.147)
  m.reveal = ease(age, 0.009, 0.164)
  m.stride = (distance * 2 * Math.PI) / stepLength(m)
  m.moving = Math.sin(Math.PI * easeIn)
  m.pace = m.moving * 3.91
  m.angle = Math.atan2(-m.fx, -m.fz) + m.side * lane * 0.64
  m.lift = twin ? 0.109 * m.moving : 0.053 * m.moving
  m.attack = clamp(1.65 - (chase + 0.117), 0, 1.65)
  m.fade = escape
  if (chase >= 0 && m.phase === 'twitch') {
    m.phase = 'rush'
    s.emit(twin ? 'split' : 'uncover', m)
  }
  if (chase > 0.277 && !m.burst) {
    m.burst = true
    s.emit('jolt', m)
  }
  if (escape > 0) m.phase = 'recoiling'
  if (escape >= 1) finish()
}
function specialFright(s, m) {
  const t = m.age,
    inverted = m.kind === 6
  const ease = (a, b) => {
    const u = clamp((t - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)
  }
  const distance = dist(m, s.p)
  const finish = () => {
    s.fright = null
    s.frightIn = 4.1 + s.random() * 3.3
  }
  if (
    distance < (inverted ? 1.08 : 1.15) ||
    distance > 5.8 ||
    !clear(s, s.p, m, 0.17) ||
    s.mobs.some((n) => dist(s.p, n) < 1.58)
  )
    return finish()
  const onset = inverted ? 0.47 : 0.96
  const p = ease(onset, onset + (inverted ? 0.43 : 0.48))
  if (m.phase === 'still' && t >= (inverted ? 0.18 : 0.41)) {
    m.phase = 'turn'
    s.emit(inverted ? 'strain' : 'vigilTurn', m)
  }
  if (m.phase === 'turn' && t >= onset) {
    m.phase = 'rush'
    if (!inverted) {
      m.unmasked = s.time
      s.emit('shatterMask', m)
    }
  }
  if (!m.burst && t > onset + 0.19) {
    m.burst = true
    s.emit('jolt', m)
  }
  const travel = (inverted ? 1.87 : 1.81) * p
  m.x = m.fromX - m.fx * travel
  m.z = m.fromZ - m.fz * travel
  if (dist(m, s.p) < (inverted ? 1.08 : 1.15) || !clear(s, s.p, m, 0.17)) return finish()
  const retreat = ease(onset + 0.69, onset + 1.03)
  m.attack = clamp(1.65 - (t - onset + 0.058), 0, 1.65)
  m.reveal = ease(inverted ? 0.14 : 0.39, inverted ? 0.43 : 0.66)
  if (inverted) {
    const fall = ease(0.015, 0.284)
    const bounce = Math.sin(Math.max(0, t - 0.274) * 14) * Math.exp(-5 * Math.max(0, t - 0.274))
    m.lift = 3.02 + 1.88 * (1 - fall) - 0.143 * bounce + 0.17 * (1 - p) + 2.37 * retreat
    m.y = m.lift - 1.47
    m.pull = p
    if (retreat > 0 && m.phase !== 'recoiling') {
      m.phase = 'recoiling'
      s.emit('reel', m)
    }
  } else {
    m.stride = (travel * 2 * Math.PI) / stepLength(m)
    m.moving = Math.sin(Math.PI * p)
    m.pace = 3.3 * m.moving
    m.fade = retreat
    for (const f of m.chorus) {
      const range = dist(f, s.p)
      f.hidden = range < 1.28 || !clear(s, s.p, f, 0.21)
      f.age = t
      f.reveal = f.side === m.side ? ease(0.23, 0.48) : ease(0.53, 0.78)
      f.fade = ease(1.11, 1.56)
      f.angle = Math.atan2(s.p.x - f.x, s.p.z - f.z) + f.side * 0.57 * (1 - f.reveal)
    }
  }
  if (retreat >= 1) finish()
}

// A world-space apparition never enters the target list or takes control of
// the camera. Pick a clear lane at the start of the wind-up and commit to it.
function tickFright(s, dt) {
  if (s.visitor || s.train || s.roomShock) return
  if (s.mobs.some((m) => m.hunt && m.hunt.phase !== 'crawl')) {
    s.fright = null
    return
  }
  if (!s.jumps || s.rest || s.effects.freeze || s.warning || s.haunt || s.roll) {
    if (s.fright) {
      s.fright = null
      s.frightIn = 3 + s.random() * 2
    }
    return
  }
  if (!s.fright) {
    if ((s.frightIn -= dt) > 0) return
    if (s.mobs.some((m) => dist(s.p, m) < 1.95)) {
      s.frightIn = 1.1
      return
    }
    const forward = Math.atan2(s.view.x, -s.view.z)
    const side = s.random() < 0.5 ? 1 : -1
    const witnessDue = s.frightCount % 4 === 0 && s.time > 1 && (s.frightCount > 0 || s.frightKind < 0)
    const sequence = s.frightCount % 12
    let kind
    if (s.narrowLane) kind = 6
    else if (sequence === 4 || sequence === 11) kind = 10
    else if (sequence === 7 || sequence === 10) kind = 11
    else if (witnessDue) {
      const pick = s.frightCount === 0 ? s.random() : 1
      kind = pick < 0.34 ? (side === 1 ? 10 : 11) : pick < 0.57 ? (side === 1 ? 8 : 9) : 5
    } else if (sequence === 3) kind = 8
    else if (sequence === 5 || sequence === 9) kind = 9
    else if (sequence === 1 || sequence === 6) kind = 6
    else if (sequence === 2) kind = 7
    else kind = (s.frightKind + 1 + Math.floor(s.random() * 4)) % 5
    for (const angle of [side * 0.35, -side * 0.35, 0, side * 0.74, -side * 0.74]) {
      const theta = forward + angle,
        fx = Math.sin(theta),
        fz = -Math.cos(theta)
      const x = s.p.x + 3.12 * fx,
        z = s.p.z + 3.12 * fz
      if (
        x < bounds[0] + 0.4 ||
        x > 19.6 ||
        z < -17.6 ||
        z > bounds[3] - 0.4 ||
        !clear(s, s.p, { x, z }, 0.17)
      )
        continue
      const chorus = []
      if (kind === 9) {
        // Reserve a separate clear approach for the flank before spawning.
        const flank = { x: x - 0.74 * side * fz - 0.47 * fx, z: z + 0.74 * side * fx - 0.47 * fz }
        const decoy = { x: x - 0.49 * fx, z: z - 0.49 * fz }
        if (!clear(s, s.p, flank, 0.25) || !clear(s, { x, z }, flank, 0.25) || !clear(s, s.p, decoy, 0.22))
          continue
        chorus.push({
          ...decoy,
          id: 3,
          kind: 9,
          extra: true,
          side,
          angle: Math.atan2(fx, fz),
          stride: 0,
          moving: 0,
          pace: 0,
          scale: 1.07,
          age: 0,
          lift: 0,
          flash: 0,
          attack: 0,
          stun: 0,
          fade: 0,
          turn: 0,
          fold: 0,
        })
      }
      if (kind === 7) {
        for (const flank of [-1, 1]) {
          const f = { x: x - fz * 0.88 * flank - fx * 0.24, z: z + fx * 0.88 * flank - fz * 0.24 }
          if (clear(s, s.p, f, 0.23))
            chorus.push({
              ...f,
              id: flank === 1 ? 3 : 1,
              kind: 7,
              side: flank,
              mask: flank === 1 ? 0 : 2,
              extra: true,
              stride: 0,
              age: 0,
              angle: 0,
              scale: flank === 1 ? 0.986 : 1.071,
              moving: 0,
              pace: 0,
              lift: 0,
              attack: 0,
              flash: 0,
              stun: 0,
              reveal: 0,
            })
        }
        if (chorus.length < 2) continue
      }
      s.narrowLane = false
      s.frightKind = kind
      s.frightCount++
      s.fright = {
        x,
        z,
        fromX: x,
        fromZ: z,
        fx,
        fz,
        side,
        kind,
        age: -0.33 - s.random() * 0.56,
        burst: false,
        id: Math.floor(s.random() * 4),
        angle: Math.atan2(-fx, -fz),
        scale: 1,
        fast: true,
        flash: 0,
        stun: 0,
        stride: 0,
        attack: 0,
        lift: 0,
      }
      if (kind >= 8) {
        Object.assign(s.fright, {
          id: kind === 8 ? 2 : kind === 11 ? 3 : 0,
          responder: kind === 10,
          pivotUp: 0,
          phase: 'listen',
          age: -0.19,
          moving: 0,
          pace: 0,
          focus: 0,
          reveal: 0,
          unfold: 0,
          chorus,
        })
        s.emit(kind === 10 ? 'distress' : kind === 11 ? 'rasp' : kind === 8 ? 'mourn' : 'echoStep', s.fright)
      } else if (kind >= 6) {
        Object.assign(s.fright, {
          id: kind === 6 ? 0 : 2,
          age: -0.28,
          phase: 'still',
          moving: 0,
          pace: 0,
          pull: 0,
          reveal: 0,
          chorus,
          mask: kind === 7 ? 3 : undefined,
          y: kind === 6 ? 3.65 : 1.46,
        })
        s.emit(kind === 6 ? 'winch' : 'vigil', s.fright)
      } else if (kind === 5) {
        Object.assign(s.fright, {
          id: 2,
          age: -0.22,
          phase: 'waiting',
          reveal: 0,
          focus: 0,
          moving: 0,
          pace: 0,
        })
        s.emit('listen', s.fright)
      } else s.emit('foreboding', s.fright)
      return
    }
    s.narrowLane = kind === 7
    s.frightIn = 1.4
    return
  }
  const m = s.fright
  m.age += dt
  if (m.age < 0) return
  if (m.kind >= 10) return distress(s, m, dt, clear, beamVisible, stepLength(m))
  if (m.kind >= 8) return nightFright(s, m, dt)
  if (m.kind >= 6) return specialFright(s, m)
  if (m.kind === 5) return witness(s, m, dt)
  const t = m.age,
    u = m.kind === 4 ? clamp((t - 0.23) / 0.29, 0, 1) : clamp(t / 0.49, 0, 1),
    p = u * u * (3 - 2 * u)
  const across =
    m.kind === 1 ? m.side * (1.06 - 1.4 * p) : m.kind === 0 ? m.side * 0.21 * Math.sin(p * Math.PI) : 0
  const drift = m.kind === 4 ? 1.99 * p + 0.45 * Math.sin(Math.min(t / 0.23, 1) * Math.PI) : 1.99 * p
  m.x = m.fromX - drift * m.fx - m.fz * across
  m.z = m.fromZ - drift * m.fz + m.fx * across
  m.angle = Math.atan2(s.p.x - m.x, s.p.z - m.z)
  const range = dist(s.p, m)
  if (t > 1.09 || range < 1.02 || range > 5.6 || !clear(s, s.p, m, 0.05)) {
    s.fright = null
    s.frightIn = 4.2 + s.random() * 5.3
    return
  }
  if (!m.burst && t > 0.13) {
    m.burst = true
    s.emit('jolt', m)
    if (m.kind >= 3) s.emit(m.kind === 3 ? 'scrabble' : 'doubleTake', m)
  }
  m.lift = m.kind === 2 ? 2.85 * (1 - p) ** 2 : m.kind === 0 ? -1.48 * (1 - p) : 0
  m.stride = drift * 4.6
  m.attack = 1.65 - t
  m.fade = clamp((t - 0.77) / 0.32, 0, 1)
}
export function tick(s, dt) {
  if (s.mode !== 'playing') return
  s.time += dt
  for (let i = 0; i < s.coilTimers.length; i++) s.coilTimers[i] = Math.max(0, s.coilTimers[i] - dt)
  if (s.zaps.length) s.zaps = s.zaps.filter((z) => (z.age += dt) < 0.57)
  s.critical = Math.max(0, s.critical - dt)
  if (s.echoPulse && (s.echoPulse.delay -= dt) <= 0) {
    shockwave(s, s.echoPulse, 115)
    s.echoPulse = null
  }
  for (const effect of ['shards', 'drain', 'relicBurst'])
    if (s[effect] && (s[effect].left -= dt) <= 0) s[effect] = null
  loot(s, dt)
  delayedEffects(s, dt)
  for (const k of ['pulseFx', 'streakTime', 'pointsTime', 'arcTime']) s[k] = Math.max(0, s[k] - dt)
  if (!s.streakTime) s.chain = 0
  if (s.blastZone && (s.blastZone.left -= dt) <= 0) s.blastZone = null
  if (s.warning && (s.warning.left -= dt) <= 0) {
    const zone = s.warning
    s.warning = null
    s.blastZone = { ...zone, left: 0.48 }
    s.emit('impact', zone)
    if (dist(s.p, zone) < zone.radius && clear(s, s.p, zone, 0)) hurt(s, 35, zone)
    else {
      s.score += 150
      message(s, 'Dodged  +150', 1)
    }
    if (s.mode === 'lost') return
  }
  for (const k of ['fire', 'blast', 'dark', 'warp', 'shock', 'hit', 'hurt', 'timer'])
    s[k] = Math.max(0, s[k] - dt)
  tickBox(s, dt)
  tickDread(s, dt)
  tickFright(s, dt)
  if (
    !s.roomShock &&
    !s.visitor &&
    !s.train &&
    !s.fright &&
    !s.roll &&
    !s.rest &&
    !s.effects.freeze &&
    (s.scare -= dt) <= 0
  ) {
    s.scare = 15 + s.random() * 11
    startHaunt(s)
  }
  if (s.haunt) tickHaunt(s, dt)
  if (s.banish && s.time - s.banish.start > 0.83) s.banish = null
  if (s.reload) {
    s.reload = Math.max(0, s.reload - dt)
    if (!s.reload) {
      s.magazine = true
      s.ammo = s.capacity
    }
  }
  for (const m of s.dead) {
    advanceImpact(m, dt)
    fallHunter(m, dt)
    m.down += dt
    m.flash = Math.max(0, m.flash - dt)
  }
  s.dead = s.dead.filter((m) => m.down < 1.8)
  if (s.rest) {
    if (s.rest <= dt) redeem(s, 0)
    s.rest = Math.max(0, s.rest - dt)
    if (!s.rest) {
      s.pending = 4 + s.round * 2
      s.spawnIn = 0
      s.emit('round')
    }
  } else if (s.pending === 0 && !s.mobs.length) {
    s.round++
    s.rest = 10
    offer(s)
    s.shock = 0
    s.hp = Math.min(100, s.hp + 30)
    s.emit('clear')
    if (!s.enteredSouth && s.round === 2) message(s, 'South of spawn • Ticket Hall & fuse hunt', 3.2)
  } else if (s.pending && s.mobs.length < 12 && (s.spawnIn -= dt) <= 0) {
    spawn(s)
    s.spawnIn = Math.max(0.65, 2.23 - 0.2 * s.round)
  }
  if (s.effects.freeze) return
  if ((s.route -= dt) <= 0) {
    routes(s)
    s.route = 0.19
  }
  for (const m of s.mobs) {
    advanceImpact(m, dt)
    m.stun = Math.max(0, m.stun - dt)
    if (m.ice) m.ice = Math.max(0, m.ice - dt)
    m.flash = Math.max(0, m.flash - dt)
    if (m.hunt) {
      tickHunter(s, m, dt, clear, hurt, beamVisible)
      if (s.mode === 'lost') return
      continue
    }
    const ox = m.x,
      oz = m.z,
      previousAngle = m.angle,
      previousSpeed = m.pace || 0
    if (m.stun) {
      m.moving = 0
      m.pace = 0
      transferWeight(m, dt, previousAngle, previousSpeed, false)
      continue
    }
    const goal = m.next || s.p,
      range = dist(s.p, m),
      distance = dist(m, goal)
    // Path following and body orientation are independent so a corner
    // never snaps the entire pose through a right angle in one frame.
    const heading = Math.atan2(goal.x - m.x, goal.z - m.z)
    const turn = Math.atan2(Math.sin(heading - m.angle), Math.cos(heading - m.angle))
    m.turn = turn
    m.angle += clamp(turn * (1 - Math.exp(-dt * 11)), -dt * 6, dt * 6)
    // A masked walker stops short when it sees you. Backing away or breaking
    // line of sight cancels the rush. The normal attack wind-up still applies.
    const sight = Math.atan2(s.p.x - m.x, s.p.z - m.z) - m.angle
    const tracking = range < 5 && clear(s, m, s.p, 0.06) ? Math.atan2(Math.sin(sight), Math.cos(sight)) : turn
    const pivotSpeed = steer(m, dt, tracking)
    let pursuit = 1
    if (m.mask != null && s.jumps && !s.roll && !s.roomShock && !s.fright) {
      if (m.unmasked != null) {
        if (s.time - m.unmasked < 1.08) pursuit = 1.93
      } else if (range < 5.1 && range > 1.34 && clear(s, m, s.p, 0.12)) {
        if (!m.listen) s.emit('listenMask', m)
        m.listen = (m.listen || 0) + dt
        pursuit = 0.07
        if (m.listen >= 0.79) {
          m.unmasked = s.time
          s.emit('unmask', m)
        }
      } else m.listen = 0
    } else m.listen = 0
    if (m.boss && range < 10 && clear(s, m, s.p, 0) && (m.call -= dt) <= 0) {
      m.call = m.hp < m.maxHp / 2 ? 4.2 : 6.2
      s.warning = { ...s.p, radius: 2.15, left: 1.85 }
      s.emit('whistle', m)
    }
    m.attack = Math.max(0, m.attack - dt)
    if (range < 1.22 && clear(s, m, s.p, 0)) {
      if (!m.attack) {
        m.attack = 1.65
        m.swing = (m.swing ?? 0) + 1
        s.emit('snarl', m)
      }
      if (m.attack <= 1.08 && m.attack + dt > 1.08) {
        hurt(s, m.heavy ? 41 : 24, m)
        if (s.mode === 'lost') return
      }
    } else if (distance > 0.01 && m.attack <= 1.08) {
      const closing = (!s.pending && s.mobs.length === 1 && range > 7) || (m.boss && m.hp < m.maxHp / 2)
      const limp = m.heavy ? 0.105 : m.fast ? 0.06 : 0.16 + 0.04 * (m.id % 3)
      const transfer = 1 - limp * Math.sin(m.stride + m.id * 0.8) + 0.065 * Math.cos(2 * m.stride)
      const regain = 1 - 0.46 * (m.balance?.knee || 0) + 0.57 * (m.balance?.catchUp || 0)
      const step = Math.min(
        distance,
        m.speed * dt * (closing ? 1.65 : pursuit) * transfer * regain * pivotSpeed,
      )
      move(s, m, Math.sin(heading) * step, Math.cos(heading) * step, 0.3)
    }
    for (const n of [...s.mobs, s.p])
      if (n !== m && !n.hunt) {
        const r = dist(m, n),
          push = Math.min(dt * 2, (n === s.p ? 0.81 : 0.64) - r)
        if (push > 0 && r > 0) move(s, m, ((m.x - n.x) * push) / r, ((m.z - n.z) * push) / r, 0.3)
      }
    // Advance the gait by distance actually travelled, including contact
    // with other bodies. Feet stop cycling at walls and during a wind-up.
    const moved = Math.hypot(m.x - ox, m.z - oz)
    const pace = moved / Math.max(0.0001, dt)
    m.pace = (m.pace || 0) + (pace - (m.pace || 0)) * (1 - Math.exp(-dt * 14))
    m.moving = clamp(m.pace / 0.63, 0, 1)
    const cycle = stepLength(m)
    const previous = m.stride
    m.travel = (m.travel || 0) + moved
    m.stride += (moved * (2 * Math.PI)) / cycle
    const heel = Math.floor(previous / Math.PI) !== Math.floor(m.stride / Math.PI)
    transferWeight(m, dt, previousAngle, previousSpeed, heel)
    if (range < 6 && heel) s.emit('step', m)
  }
}
