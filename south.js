import { entryWalls } from './clinic-plan.js'
import * as T from './assets/three.module.min.js'
import { Batch, lit, neon, mesh, group, V } from './geometry.js'
import { emitter } from './arsenal.js'
import { southWalls, boilers, fuses, guns, stations } from './survival.js'

export function south(scene, maps, alloy, velvet, annex, { halo, sign, dark }) {
  const b = new Batch(),
    box = b.box.bind(b),
    cyl = b.cyl.bind(b)
  const [tile, iron, stone, cement] = maps.map((t) => lit(t))
  const [ticket, brick, gauge, ice] = annex.map((t) => lit(t))
  const wood = lit(velvet[2]),
    paper = lit(maps[3]),
    carpet = lit(velvet[3])
  const solid = lit(),
    light = neon(),
    gold = 0xe9ba66,
    W = 0xffffff,
    black = 0x171e21,
    H = Math.PI / 2
  ice.emissiveMap = annex[3]
  ice.emissive.setHex(0x5387a2)
  ticket.emissiveMap = annex[0]
  ticket.emissive.setHex(0x98734c)
  const shade = (x, z, w, d) => b.add(dark, 0, new T.PlaneGeometry(w, d), x, 0.026, z, -H)
  const resources = []
  const door = (x, z, angle, title, reverse) => {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    box(iron, W, x, 4.1, z, 3.1, 1.8, 0.4, angle, 0.83)
    for (const a of [-1, 1]) {
      box(iron, W, x + 1.5 * a * c, 1.61, z - 1.5 * a * s, 0.18, 3.22, 0.56, angle, 0.52)
      box(light, 0xffb55c, x + 1.5 * a * c, 2.72, z - 1.5 * a * s, 0.11, 0.34, 0.59, angle)
    }
    if (title) sign(title, x + 0.27 * s, 3.65, z + 0.27 * c, 3.04, 0.54, angle)
    sign(reverse, x - 0.27 * s, 3.65, z - 0.27 * c, 3.04, 0.54, angle + Math.PI)
  }
  for (const [x, z, w, d, h] of southWalls) {
    box(x < 2 ? paper : brick, W, x, h / 2, z, w, h, d, 0, 2.6)
    for (const y of [0.22, 3.16, 4.53]) box(iron, W, x, y, z, w + 0.045, 0.13, d + 0.045, 0, 0.7)
  }
  door(0, 10, Math.PI, null, 'PLATFORM  04')
  door(16, 10, Math.PI, 'COLD STORAGE', 'GRAND CINEMA')
  door(2, 13, -H, 'BOILER ROOM', 'TICKET HALL')
  door(11, 18, -H, 'COLD STORAGE', 'BOILER ROOM')
  for (const [x, z, w, d, h] of entryWalls) box(iron, W, x, h / 2, z, w, h, d, 0, 2.25)
  door(-0.25, 21.16, Math.PI, 'MEDICAL RECORDS', 'TICKET HALL')
  door(18.33, 21.16, Math.PI, 'HYDROTHERAPY', 'COLD STORAGE')
  for (const [x, w, floor] of [
    [-2.5, 9, carpet, paper],
    [6.5, 9, stone, brick],
    [15.5, 9, tile, tile],
  ]) {
    box(floor, W, x, -0.1, 15.5, w, 0.2, 11, 0, 2.6)
    box(cement, 0x757778, x, 5.09, 15.5, w, 0.18, 11, 0, 2.3)

    for (const z of [11.6, 15.5, 19.4]) {
      box(iron, W, x, 4.77, z, 9, 0.38, 0.26, 0, 0.94)
      if (x < 0) continue
      box(iron, W, x, 4.4, z, 2.52, 0.22, 0.5, 0, 1)
      for (const a of [-1, 1])
        cyl(light, x > 11 ? 0xb9ffff : 0xff6824, x, 4.26, z + a * 0.15, 0.043, 2.3, 0, H)
      halo(x, 4.13, z, 3.2, x > 11 ? 0x8cefff : 0xff5022, 0.46)
    }
  }
  box(tile, W, 20.15, 2.5, 15.5, 0.3, 5, 11, 0, 2.4)
  for (const [z, d] of [
    [13.25, 6.5],
    [20.25, 1.5],
  ])
    box(paper, W, -7.15, 2.5, z, 0.3, 5, d, 0, 2.4)
  // Ticket windows, marble counter, stacks of tickets and brass cage pendants.
  for (const x of [-5.55, -3]) {
    box(wood, W, x, 1.88, 20.83, 2.5, 3.6, 0.26, 0, 1.8)
    box(ticket, W, x, 2.05, 20.64, 2.32, 2.48, 0.12, Math.PI)
    box(wood, W, x, 1.13, 20.42, 2.52, 0.17, 0.69, 0, 1)
    for (let j = 0; j < 7; j++) b.ball(light, gold, x + j * 0.32 - 0.96, 3.45, 20.6, 0.045, 0.045, 0.045, 6)
    cyl(solid, gold, x, 4.04, 17.78, 0.021, 1.76)
    b.add(iron, W, new T.CylinderGeometry(0.13, 0.43, 0.26, 18), x, 3.29, 17.78)
    b.ball(light, 0xffd189, x, 3.14, 17.78, 0.21, 0.135, 0.21)
    halo(x, 2.98, 17.78, 3.6, 0xffb249, 0.55)
  }
  sign('ASHFORD   •   TICKETS', -4.275, 4.05, 20.49, 4.6, 0.69, Math.PI)
  box(wood, W, -3, 0.49, 15.75, 3.55, 0.98, 0.97, 0, 1.4)
  box(stone, 0xc6b997, -3, 1.031, 15.75, 3.7, 0.119, 1.05, 0, 1.3)
  shade(-3, 15.75, 6, 3)
  for (let j = 0; j < 24; j++) {
    box(
      cement,
      0xffe5a6,
      -3 + Math.sin(j * 8.8) * 1.39,
      1.097 + j * 0.0009,
      15.75 + 0.29 * Math.cos(j * 4),
      0.21,
      0.005,
      0.106,
      j * 0.7,
    )
  }
  for (let i = 0; i < 5; i++) box(solid, gold, -4.56 + i * 0.78, 0.54, 15.75, 0.043, 0.85, 1)
  for (const a of [-1, 1]) box(wood, W, -3, 0.88, 15.75 + a * 0.489, 3.6, 0.13, 0.073, 0, 0.64)
  sign('FUSES  /  TICKETS + COLD STORAGE', -3, 0.57, 15.19, 3.28, 0.47, Math.PI)
  // Steam plant. Recessed dial faces, valve wheels and overhead pipe runs.
  for (const [x, z] of boilers) {
    shade(x, z, 4.4, 4.4)
    cyl(iron, W, x, 2.18, z, 1.02, 4.32, 0, 0, 28)
    for (const y of [0.15, 0.34, 1.21, 2.65, 3.8, 4.19]) {
      cyl(iron, 0xbc805d, x, y, z, 1.075, 0.094, 0, 0, 28)
      for (let i = 0; i < 12; i++)
        b.add(
          solid,
          black,
          new T.SphereGeometry(0.041, 5, 3),
          x + 1.079 * Math.sin(i * 0.524),
          y,
          z + 1.079 * Math.cos(i * 0.524),
        )
    }
    cyl(iron, W, x, 4.56, z, 0.34, 0.94)
    for (const a of [-1, 1]) {
      box(gauge, W, x, 2.12, z + a * 1.03, 0.75, 0.75, 0.097, a > 0 ? 0 : Math.PI)
      cyl(iron, W, x, 1.22, z + a * 1.12, 0.09, 0.48, H)
      b.add(solid, 0xc51f0a, new T.TorusGeometry(0.298, 0.036, 6, 24), x, 1.22, z + a * 1.34)
      for (let j = 0; j < 3; j++)
        box(solid, 0xc51f0a, x, 1.22, z + a * 1.34, 0.58, 0.049, 0.043, 0, 0, (j * Math.PI) / 3)
      for (let j = 0; j < 6; j++) box(light, 0xff6415, x, 3.02 + j * 0.091, z + a * 1.022, 0.35, 0.028, 0.031)
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = 3.12 + i * 1.35
    cyl(iron, i % 2 ? 0xb18564 : W, x, 4.24, 15.5, 0.129, 11, H)
    for (const z of [11.2, 14, 18, 20.7]) cyl(iron, W, x, 4.24, z, 0.164, 0.092, H)
  }
  // Ice lockers and a shadow trapped behind frosted glazing.
  const hatch = group(scene, 15.47, 0, 20.44)
  const front = new Batch()
  front.box(ice, W, 0, 2.03, 0, 2.45, 2.96, 0.2, Math.PI)
  front.cyl(solid, 0x92adbd, 0.95, 1.51, -0.3, 0.035, 0.79)
  front.build(hatch)
  for (const x of [12.62, 15.47]) {
    box(iron, W, x, 2.08, 20.76, 2.74, 4.16, 0.46, 0, 1)
    if (x !== 15.47) box(tile, 0x8ac9de, x, 2.03, 20.44, 2.45, 2.96, 0.2, Math.PI)
    else box(solid, 0x040506, x, 2.02, 20.52, 2.49, 2.93, 0.088)
    for (const y of [0.56, 3.5]) box(iron, W, x, y, 20.29, 2.55, 0.146, 0.22, 0, 0.53)
    box(light, 0x9aefff, x, 3.81, 20.43, 2.01, 0.078, 0.12)
    if (x !== 15.47) cyl(solid, 0x92adbd, x + 0.95, 1.51, 20.14, 0.035, 0.79)
  }
  sign('MORTUARY   /   KEEP SEALED', 14, 4.37, 20.48, 4.7, 0.57, Math.PI, '#acecf4')
  box(iron, W, 15, 1.3, 15.7, 1.7, 2.6, 3, 0, 1.4)
  shade(15, 15.7, 3.5, 5.2)
  for (const a of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const y = 0.24 + i * 0.432
      box(iron, 0xa0c3cd, 15 + a * 0.86, y, 15.7, 0.08, 0.39, 2.88, 0, 0.89)
      box(solid, black, 15 + a * 0.94, y, 15.7, 0.12, 0.094, 0.5)
      box(cement, 0xe1d0a4, 15 + a * 0.904, y, 15.04, 0.024, 0.18, 0.48)
    }
  for (const [key, id, angle, title] of [
    ['voltRack', 'volt', H, 'VOLT  /  250'],
    ['rimeRack', 'rime', -H, 'RIME  /  350'],
    ['foundry', 'siphon', Math.PI, 'SIPHON  /  2 FUSES'],
  ]) {
    const [x, z] = stations[key],
      col = guns[id].color
    box(iron, W, x, 1.55, z, 2.83, 2.97, 0.23, angle, 0.97)
    const mount = group(scene, x, 1.51, z)
    mount.rotation.y = angle
    const prop = emitter(mount, maps, alloy, false)
    prop.configure(id)
    prop.root.position.z = 0.31
    prop.root.rotation.y = H
    prop.root.scale.setScalar(2.65)
    sign(
      title,
      x + 0.17 * Math.sin(angle),
      2.52,
      z + 0.17 * Math.cos(angle),
      2.63,
      0.51,
      angle,
      '#' + col.toString(16).padStart(6, '0'),
    )
    const aura = halo(x + 0.49 * Math.sin(angle), 1.54, z + 0.49 * Math.cos(angle), 3, col, 0.41)
    resources.push({ id, aura })
  }
  const cells = fuses.map(({ x, z }) => {
    const root = group(scene, x, 1.26, z),
      d = new Batch()
    d.cyl(light, 0xffcc37, 0, 0, 0, 0.083, 0.39)
    for (const a of [-1, 1]) {
      d.cyl(iron, W, 0, a * 0.196, 0, 0.113, 0.12)
      d.cyl(solid, gold, 0, a * 0.266, 0, 0.061, 0.052)
    }
    d.add(light, 0xffdb44, new T.TorusGeometry(0.39, 0.009, 6, 32), 0, 0, 0)
    d.build(root)
    const aura = halo(x, 1.22, z, 2.95, 0xffb212, 0.75)
    sign('FUSE', x, 2.08, z, 0.94, 0.34, Math.PI)
    return { root, aura }
  })
  const steam = []
  for (let j = 0; j < 9; j++) {
    const cloud = halo(0, 0, 0, 3, j < 5 ? 0xffb291 : 0xabffff, 0.19)
    steam.push(cloud)
  }
  // Long, thin room batches have oversized bounding spheres. Check the
  // tighter world bounds too, leaving a margin for the stereo cameras.
  const architecture = group(scene),
    frustum = new T.Frustum(),
    projection = new T.Matrix4()
  b.build(architecture)
  for (const part of architecture.children) {
    part.geometry.computeBoundingBox()
    part.geometry.boundingBox.expandByScalar(0.42)
  }
  return (s, camera) => {
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (const part of architecture.children) part.visible = frustum.intersectsBox(part.geometry.boundingBox)
    const t = s.locker ?? 0
    const opening = T.MathUtils.smoothstep(t, 0.89, 1.24)
    const knock = [0, 0.18, 0.67].reduce((d, k) => d + (t > k ? 0.071 * Math.exp(-(t - k) * 20) : 0), 0)
    hatch.position.set(15.47 - opening * 2.62, 0, 20.44 - knock - opening * 0.47)
    light.color.setScalar(s.dark ? 0.08 : 0.9)
    cells.forEach(({ root, aura }, i) => {
      root.visible = aura.visible = !s.fuses.includes(i)
      root.position.y = 1.28 + Math.sin(s.time * 3) * 0.09
      root.rotation.set(0.24 * Math.cos(s.time * 2), s.time * 2, 0.34)
    })
    for (const { id, aura } of resources) {
      const locked = id === 'siphon' && s.fuses.length < 2

      aura.material.opacity = locked ? 0.08 : 0.38 + 0.11 * Math.sin(s.time * 4)
    }
    steam.forEach((cloud, i) => {
      const t = (s.time * 0.46 + i * 0.67) % 1
      cloud.position.set(
        i < 5 ? 4.8 + Math.sin(i + t) * 0.42 : 13 + t * 4,
        i < 5 ? 1.1 + t * 2.9 : 0.32,
        i < 5 ? 14.63 : 18.4 + Math.cos(i * 6.4 + t),
      )
      cloud.material.opacity = 0.21 * Math.sin(t * Math.PI)
      cloud.scale.set(i < 5 ? 2.7 * t : 5, i < 5 ? 3 * t : 1.18, 1)
    })
  }
}
