import * as T from './assets/three.module.min.js'
import { V, group, Batch, lit, neon } from './geometry.js'
import { glove } from './gloves.js'
import { braceZ, cellX } from './arsenal.js'
import { seatCell } from './survival.js'

function energyCell(parent, alloy) {
  const root = group(parent),
    b = new Batch(),
    cap = lit(alloy[0]),
    metal = lit(alloy[1]),
    charge = neon()
  charge.color.setHex(0x56ffe8)
  b.cyl(charge, 0xafffff, 0, 0, 0, 0.019, 0.088, 0, 0, 18)
  for (const side of [-1, 1]) {
    b.cyl(cap, 0xffffff, 0, 0.044 * side, 0, 0.023, 0.023, 0, 0, 18)
    b.cyl(metal, 0xbbcedd, 0, 0.057 * side, 0, 0.018, 0.006, 0, 0, 18)
    b.cyl(charge, 0xffffff, 0, 0.048 * side, 0, 0.024, 0.003, 0, 0, 18)
    b.box(metal, 0x66747e, side * 0.019, 0, 0, 0.005, 0.078, 0.009)
  }
  for (let i = 0; i < 4; i++) b.cyl(cap, 0x808080, 0, (i - 1.5) * 0.015, 0, 0.0197, 0.003, 0, 0, 16)
  b.build(root)
  return { root, charge }
}
function buzz(hand, amount, time = 55) {
  hand?.source.gamepad?.hapticActuators?.[0]?.pulse(amount, time)
}
const tracked = (h) => (h?.grip?.visible ? h.grip : h?.hand)
const aimAxis = V(0, 0, -1)
export function handling(scene, device, alloy) {
  const xr = group(scene),
    left = glove(xr, alloy, true)
  const spare = energyCell(xr, alloy),
    flying = energyCell(xr, alloy)
  const socket = group(device.root)
  const installed = energyCell(socket, alloy)
  const ring = neon(),
    b = new Batch(),
    trim = lit(alloy[1])
  for (const a of [-1, 1]) {
    b.cyl(trim, 0x69717b, 0, a * 0.061, 0, 0.027, 0.009, 0, 0, 20)
    b.cyl(ring, 0xffffff, 0, a * 0.057, 0, 0.027, 0.003, 0, 0, 20)
  }
  b.box(trim, 0x283540, 0.023, 0, 0, 0.018, 0.126, 0.04)
  b.build(socket)
  socket.scale.setScalar(1 / 0.66)
  const holder = group(xr)
  const beltGlow = neon()
  b.add(beltGlow, 0x54ffea, new T.TorusGeometry(0.062, 0.002, 6, 36), 0, 0, 0)
  b.cyl(trim, 0x4e5d69, 0, -0.058, 0, 0.031, 0.019)
  b.build(holder)
  const lp = V(),
    rp = V(),
    anchor = V(),
    belt = V(),
    port = V(),
    delta = V(),
    flat = V(0, 0, -1)
  const basis = new T.Quaternion(),
    rotation = new T.Quaternion(),
    adjust = new T.Quaternion()
  const handQ = new T.Quaternion(),
    grabQ = new T.Quaternion(),
    snapQ = new T.Quaternion()
  const start = V(),
    pickup = V(),
    velocity = V(),
    offset = V(),
    world = V(),
    head = V()
  const braceTurn = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -0.62)
  const releaseQ = new T.Quaternion(),
    releasePos = V()
  let releasing = 0
  const free = left.root
  let mode = 'free',
    lastGun,
    prevAmmo = 0,
    blend = 0,
    locked = false,
    drop = 0,
    latch = 0,
    age = 0,
    available = false,
    canHold = false,
    atBelt = false,
    seenBrace = false,
    lastTime = 0
  function reset(s) {
    mode = 'free'
    lastGun = s.gun
    prevAmmo = s.ammo
    drop = latch = blend = age = lastTime = 0
    locked = seenBrace = false
    releasing = 0
    available = atBelt = canHold = false
    xr.visible = socket.visible = s.manualCells
    flying.root.visible = false
    installed.root.visible = true
    free.visible = false
    device.right.animate(1, 1, 0.45, 1)
  }
  function eject(position, quat, spent) {
    flying.root.position.copy(position)
    flying.root.quaternion.copy(quat)
    flying.charge.color.setHex(spent ? 0xff5924 : 0x50eedd)
    velocity.set(-0.56, 0.29, 0.04).applyQuaternion(quat)
    drop = 0.72
  }
  function cancel() {
    mode = 'free'
    locked = true
    latch = blend = releasing = 0
  }
  function aim(hands, origin, ray) {
    const r = hands.right?.hand
    if (!r?.visible) return
    r.getWorldQuaternion(basis)
    tracked(hands.right).getWorldPosition(rp)
    rotation.copy(basis)
    const l = tracked(hands.left)
    if (blend > 0) {
      // On release, ease out from the last held direction. A hand reaching
      // for a cell should no longer pull the prop along with it.
      if (mode === 'braced' && hands.left?.squeeze && l?.visible) {
        l.getWorldPosition(lp)
        delta.subVectors(lp, rp)
        if (delta.lengthSq() >= 0.064 ** 2 && delta.lengthSq() <= 0.47 ** 2) {
          adjust.setFromUnitVectors(ray, delta.normalize()).multiply(basis)
        }
      }
      rotation.slerp(adjust, blend)
      ray.copy(aimAxis).applyQuaternion(rotation)
    }
    // The group origin is the sight reference. The glove itself tracks gripSpace.
    origin
      .set(0, 0.119 * 0.66 + 0.063, -0.061 * 0.66)
      .applyQuaternion(rotation)
      .add(rp)
  }
  function measure(s, hands, eye, forward) {
    const l = tracked(hands.left),
      r = tracked(hands.right)
    available = !!(l?.visible && r?.visible && hands.right?.hand.visible)
    if (!available) return
    l.getWorldPosition(lp)
    r.getWorldPosition(rp)
    head.copy(eye)
    // Anchor the spare below and to the left of the viewer, including seated play.
    if (Math.hypot(forward.x, forward.z) > 0.25) flat.set(forward.x, 0, forward.z).normalize()
    belt.copy(eye).addScaledVector(flat, 0.255)
    belt.x += flat.z * 0.235
    belt.z -= flat.x * 0.235
    belt.y = Math.max(0.16, eye.y - 0.425)
    anchor
      .set(0, 0.005 * 0.66, 0.66 * (braceZ(s.gun) - 0.061))
      .applyQuaternion(rotation)
      .add(rp)
    port
      .set(0.66 * cellX(s.gun), 0.12 * 0.66, -0.045 * 0.66)
      .applyQuaternion(rotation)
      .add(rp)
    atBelt =
      lp.distanceTo(belt) < 0.235 &&
      lp.y < eye.y - 0.205 &&
      s.ammo < s.capacity &&
      !s.reload &&
      !s.effects.surge
    const ahead = delta.subVectors(lp, rp).dot(world.copy(aimAxis).applyQuaternion(basis))
    canHold = lp.distanceTo(anchor) < 0.18 && ahead > 0.085 && rp.distanceTo(lp) > 0.115
  }
  function update(s, hands, eye, forward, dt) {
    if (!s.manualCells) return
    const playing = s.mode === 'playing'
    const down = !!hands.left?.squeeze
    measure(s, hands, eye, forward)
    if (!playing || !available || lastGun !== s.gun) {
      cancel()
      prevAmmo = s.ammo
      lastGun = s.gun
      return
    }
    if (!down) locked = false
    if (prevAmmo > 0 && s.ammo === 0) {
      eject(port, rotation, true)
      s.emit('eject')
      buzz(hands.right, 0.31)
    }
    if (s.reload || s.ammo === s.capacity || s.effects.surge) {
      if (mode === 'carrying' || mode === 'seating') cancel()
    }
    if (mode === 'free' && down && !locked) {
      if (atBelt && (!canHold || lp.distanceTo(belt) < lp.distanceTo(anchor))) {
        mode = 'carrying'
        age = 0
        pickup.copy(lp)
        s.emit('cell')
        buzz(hands.left, 0.35)
      } else if (canHold) {
        mode = 'braced'
        seenBrace = true
        adjust.copy(basis)
        s.emit('grasp')
        buzz(hands.left, 0.22)
      }
    }
    if (mode === 'braced' && (!down || lp.distanceTo(rp) > 0.47 || lp.distanceTo(rp) < 0.064)) {
      releaseQ.copy(free.quaternion)
      releasePos.copy(free.position)
      releasing = 0.115
      mode = 'free'
      locked = down
    }
    if (mode !== 'free') releasing = 0
    if (mode === 'carrying') {
      age += dt
      if (lp.distanceTo(port) < 0.135 && age > 0.09 && lp.distanceTo(pickup) > 0.085) {
        mode = 'seating'
        latch = 0
        start.copy(lp)
        snapQ.copy(free.quaternion)
        if (s.ammo > 0) eject(port, rotation, true)
        buzz(hands.left, 0.24)
      } else if (!down) {
        eject(lp, free.quaternion, false)
        mode = 'free'
      }
    }
    if (mode === 'seating') {
      latch += dt
      if (latch >= 0.16) {
        if (seatCell(s)) {
          buzz(hands.left, 0.44, 72)
          buzz(hands.right, 0.36, 80)
        }
        mode = 'free'
        locked = down
      }
    }
    blend = T.MathUtils.damp(blend, mode === 'braced' ? 1 : 0, 26, dt)
    if (blend < 0.001) blend = 0
    if (drop > 0) {
      drop = Math.max(0, drop - dt)
      velocity.y -= dt * 5.8
      flying.root.position.addScaledVector(velocity, dt)
      flying.root.rotateZ(dt * 8)
      flying.root.rotateX(dt * 3.9)
      flying.root.scale.setScalar(Math.min(1, drop * 6))
    }
    prevAmmo = s.ammo
  }
  function draw(s, hands, trigger) {
    const dt = Math.min(0.09, Math.max(0, s.time - lastTime))
    lastTime = s.time
    const press = hands.right?.source.gamepad?.buttons[0]?.value || 0
    device.right.animate(dt, 1, 0.48 + 0.52 * Math.max(press, trigger ? 1 : 0), 1)
    if (!s.manualCells) return
    const l = tracked(hands.left)
    const carrying = mode === 'carrying' || mode === 'seating'
    const show = s.mode === 'playing' && available
    free.visible = show
    flying.root.visible = drop > 0
    holder.visible = show && !carrying && s.ammo < s.capacity && !s.reload && !s.effects.surge
    spare.root.visible = holder.visible || carrying
    socket.position.set(cellX(s.gun), 0.001, 0.016)
    installed.root.visible = !!s.ammo && mode !== 'seating'
    installed.charge.color.setHex(s.ammo < 4 ? 0xff7232 : 0x52f6de)
    ring.color.setHex(carrying ? 0x64ff9f : s.ammo ? 0x48a79c : 0xff6524)
    if (!show) return
    holder.position.copy(belt)
    holder.lookAt(head)
    beltGlow.color.setScalar(atBelt ? 1 : 0.55 + 0.21 * Math.sin(s.time * 5))
    l.getWorldPosition(lp)
    l.getWorldQuaternion(handQ)
    free.position.copy(lp)
    free.quaternion.copy(handQ)
    // Keep the palm planted on the model as the weight of the pose blends in.
    offset.set(0, -0.114, braceZ(s.gun))
    device.root.localToWorld(offset)
    free.position.lerp(offset, blend)
    device.root.getWorldQuaternion(grabQ)
    free.quaternion.slerp(grabQ.multiply(braceTurn), blend)
    if (releasing > 0) {
      releasing = Math.max(0, releasing - dt)
      const u = T.MathUtils.smoothstep(releasing, 0, 0.115)
      free.position.lerpVectors(lp, releasePos, u)
      free.quaternion.slerpQuaternions(handQ, releaseQ, u)
    }
    const grip = hands.left.source.gamepad?.buttons[1]?.value || 0
    const pull = hands.left.source.gamepad?.buttons[0]?.value || 0
    const curl = carrying ? 0.96 : Math.max(blend, grip * 0.88)
    left.animate(dt, curl, Math.max(curl, pull), hands.left.source.gamepad?.buttons[4]?.touched ? 1 : 0)
    spare.root.position.copy(carrying ? lp : belt)
    spare.root.quaternion.copy(carrying ? handQ : holder.quaternion)
    if (mode === 'seating') {
      const u = T.MathUtils.smoothstep(latch, 0, 0.16)
      socket.getWorldPosition(port)
      socket.getWorldQuaternion(grabQ)
      spare.root.position.lerpVectors(start, port, u)
      spare.root.quaternion.slerpQuaternions(snapQ, grabQ, u)
    }
  }
  function hint(s) {
    if (s.reload || s.effects.surge) return ''
    if (!available) return s.ammo ? '' : 'A • Assisted recharge'
    if (mode === 'carrying') return 'Bring the cell to the glowing side socket'
    if (mode === 'seating') return 'Cell connected'
    if (!s.ammo) return 'Left grip at left hip • Bring cell to gun  /  A for assist'
    if (atBelt && mode === 'free') return 'Left grip • Take fresh cell'
    if (!seenBrace && mode === 'free' && (canHold || s.time < 5))
      return 'Hold left grip near the front • B to pause'
    return ''
  }
  return {
    reset,
    cancel,
    aim,
    rotation,
    update,
    draw,
    hint,
    get mode() {
      return mode
    },
    get blend() {
      return blend
    },
    status: () => ({
      mode,
      blend,
      available,
      atBelt,
      canHold,
      belt,
      port,
      anchor,
      left: lp,
      right: rp,
      leftCurl: left.curls[0],
      rightCurl: device.right.curls[0],
    }),
  }
}
